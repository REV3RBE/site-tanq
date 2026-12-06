// TANQ — busto de mármore 3D do hero (Three.js).
// Modelo: "Bust of Venus", scan 3D do SMK (Statens Museum for Kunst, KAS531, domínio público) — assets/3d/venus-busto/
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/+esm';  // ESM direto do CDN: funciona sem importmap (Safari antigo incluso)
const VENUS_FACE = 0;  // giro do modelo para o rosto olhar a câmera
import { RoomEnvironment } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/environments/RoomEnvironment.js/+esm';

export async function initStatue(canvas) {
  const isMobile = matchMedia('(max-width: 1000px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .12;              // ambiente bem baixo: o busto vive da luz colorida

  const cam = new THREE.PerspectiveCamera(24, 1, .01, 20);

  // luz de cinema: rim vermelho-alaranjado forte + "brilho" quente no rosto + contorno frio fraquinho
  scene.add(new THREE.HemisphereLight(0x8a8f99, 0x0a0505, .22));
  const key = new THREE.SpotLight(0xea0a32, 5, 3, .32, .85, 1.4);   // vermelho da marca (#EA0A32) vindo da frente-direita
  key.position.set(.55, .35, .9); scene.add(key); scene.add(key.target);
  key.castShadow = true; key.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .004; key.shadow.camera.near = .2; key.shadow.camera.far = 3;
  const rim = new THREE.DirectionalLight(0xea0a32, 5.5); rim.position.set(1.2, .6, -1); scene.add(rim);
  const rimL = new THREE.DirectionalLight(0xff3a55, 2.2); rimL.position.set(-1.3, .8, -.6); scene.add(rimL);
  const top = new THREE.DirectionalLight(0xffffff, .3); top.position.set(-.3, 1.4, .6); scene.add(top);
  const glow = new THREE.PointLight(0xea0a32, 1.4, .9, 1.6); scene.add(glow);    // "visor" — luz que pulsa perto do rosto

  // "Bust of Venus" (SMK KAS531, domínio público). Scan de 950 mil triângulos simplificado para o formato
  // compacto .tqm (posições Uint16 quantizadas + índices Uint32) — ver assets/3d/venus-busto/
  const res = await fetch(new URL('../assets/3d/venus-busto/venus.tqm?v=2', import.meta.url));
  if (!res.ok) throw new Error('modelo 3D: HTTP ' + res.status);
  const buf = await res.arrayBuffer();
  const dv = new DataView(buf), nv = dv.getInt32(4, true), nt = dv.getInt32(8, true);
  const mn = [0, 1, 2].map(i => dv.getFloat32(12 + i * 4, true)), mx = [0, 1, 2].map(i => dv.getFloat32(24 + i * 4, true));
  const q = new Uint16Array(buf, 36, nv * 3), pos = new Float32Array(nv * 3);
  for (let i = 0; i < nv * 3; i++) { const a = i % 3; pos[i] = mn[a] + q[i] / 65535 * (mx[a] - mn[a]); }
  // índices em delta + zigzag + varint
  const bytes = new Uint8Array(buf, 36 + nv * 6), idx = new Uint32Array(nt * 3);
  for (let i = 0, p = 0, prev = 0; i < idx.length; i++) {
    let z = 0, s = 0, b;
    do { b = bytes[p++]; z |= (b & 127) << s; s += 7; } while (b & 128);
    prev += (z >>> 1) ^ -(z & 1); idx[i] = prev;
  }
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.rotateX(-Math.PI / 2);                    // Z-up → Y-up
  geo.computeBoundingBox(); { const s = .6 / (geo.boundingBox.max.y - geo.boundingBox.min.y); geo.scale(s, s, s); }  // ~0,6 de altura (luzes calibradas p/ isso)
  geo.computeVertexNormals();
  const marble = new THREE.MeshPhysicalMaterial({ color: 0x423e3a, roughness: .6, metalness: 0, envMapIntensity: .35,
    clearcoat: .15, clearcoatRoughness: .5, sheen: .18, sheenRoughness: .8, sheenColor: new THREE.Color(0xea0a32) });  // sheen = brilho aveludado do mármore
  const bust = new THREE.Mesh(geo, marble);
  bust.castShadow = bust.receiveShadow = true;  // sombra própria: dá profundidade aos cachos e aos olhos
  bust.rotation.y = VENUS_FACE;
  // centraliza: base no zero, centro em x/z
  const box = new THREE.Box3().setFromObject(bust), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  bust.position.sub(c);
  const pivot = new THREE.Group(); pivot.add(bust); scene.add(pivot);
  const H = size.y;
  key.target.position.set(0, H * .15, 0);
  glow.position.set(.06, H * .22, .2);

  const state = { mx: 0, my: 0, tmx: 0, tmy: 0, p: 0, visible: false, started: false, t: 0 };
  let t0 = 0;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    // o busto ocupa ~78% da altura no desktop
    const fill = cam.aspect < 1 ? .5 : .74;
    cam.position.set(0, 0, (H / fill) / (2 * Math.tan(cam.fov * Math.PI / 360)));
    cam.updateProjectionMatrix();
  }
  resize(); addEventListener('resize', resize);

  const ease = x => 1 - Math.pow(1 - x, 4);
  const clock = new THREE.Clock();
  (function frame() {
    requestAnimationFrame(frame);
    if (!state.visible || !state.started) return;
    const dt = Math.min(clock.getDelta(), .05); state.t += dt; const t = state.t;
    state.mx += (state.tmx - state.mx) * .045; state.my += (state.tmy - state.my) * .045;
    const e = ease(Math.min(1, (performance.now() - t0) / 2400));
    const p = state.p;
    // entra subindo e girando; depois flutua; o mouse gira o busto (3D de verdade)
    pivot.position.y = (1 - e) * -H * .35 + Math.sin(t * .7) * H * .012 + p * H * .25 + (cam.aspect < 1 ? H * .16 : 0);
    pivot.rotation.y = -.42 + (1 - e) * -.9 + state.mx * .55 + Math.sin(t * .35) * .06 + p * .8;
    pivot.rotation.x = .06 + state.my * .18 + Math.sin(t * .5) * .015;
    pivot.rotation.z = -.05 + Math.sin(t * .4) * .012;
    renderer.domElement.style.opacity = e;
    glow.intensity = (1.1 + Math.sin(t * 2.1) * .35) * e;
    key.intensity = 5 * (.85 + state.mx * .3);
    cam.position.x = state.mx * -.04; cam.lookAt(0, 0, 0);
    renderer.render(scene, cam);
  })();

  return {
    start() { if (state.started) return; state.started = state.visible = true; t0 = performance.now(); clock.getDelta(); },
    setMouse(nx, ny) { state.tmx = nx; state.tmy = ny; },
    setProgress(p) { state.p = p; },
    setVisible(v) { state.visible = v; if (v) clock.getDelta(); },
    debug: { scene, cam, pivot, key, rim, rimL, glow, renderer }
  };
}
