/* =========================================================
   TANQ v5 — page load de palavras com luz, hero com mãos 3D (Three.js),
   parallax hero → sobre, carrossel em disco
   ========================================================= */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const P = window.TANQ_PROJECTS;
  const IMG = window.img;
  const FEAT = P.filter(p => p.featured);
  const isTouch = matchMedia('(hover: none), (pointer: coarse)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const AST = '<svg><use href="#ast"/></svg>';
  const pad2 = n => String(n).padStart(2, '0');
  const code = i => `(Nº ${pad2(i + 1)}${P[i].year ? '—' + P[i].year : ''})`;
  const mouse = { nx: 0, ny: 0 };
  addEventListener('mousemove', e => { mouse.nx = e.clientX / innerWidth - .5; mouse.ny = e.clientY / innerHeight - .5; }, { passive: true });

  build();

  // busto 3D do hero: começa a carregar já durante o page load
  const handsP = import('./statue.js?v=40')
    .then(m => m.initStatue(document.getElementById('heroGL')))
    .catch(err => {
      console.warn('Busto 3D indisponível:', err);
      if (location.protocol === 'file:') {
        const n = document.createElement('p'); n.className = 'hero__note';
        n.textContent = 'O 3D só aparece com o servidor local: abra pelo arquivo "Abrir site.bat".';
        document.getElementById('heroCard').appendChild(n);
      }
      return null;
    });

  if (typeof window.gsap === 'undefined') {
    document.body.classList.remove('is-loading');
    $('#loader').remove();
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add('js-bg');

  /* ================= BUILD ================= */
  function build() {
    $('#discRow').innerHTML = P.map((p, i) => `
      <div class="dc" data-i="${i}">
        <div class="dc__head"><b>${p.title}</b><span>${code(i)}</span><i></i></div>
        <div class="dc__slot"><button class="dc__face" data-cursor="Ver case" aria-label="${p.title}"><img src="${IMG(p.slug, 1)}" alt="" decoding="async"><i class="dc__shade"></i></button></div>
      </div>`).join('');
    $('#discTotal').textContent = pad2(P.length);

    const C = window.TANQ_CLIENTS;
    $('#aboutLogos').innerHTML = C.slice(0, 12).map(n => `<span>${n}</span>`).join('');
    const row = list => { const s = list.map(n => `<a href="#contato">${n}</a>${AST}`).join(''); return `<div class="marquee__track">${s}${s}</div>`; };
    $('#clientRow1').innerHTML = row(C);
    $('#clientRow2').innerHTML = row([...C].reverse());
  }

  /* ================= PAGE LOAD: palavras atravessadas por luz ================= */
  const WORDS = ['Tesão', 'Timing', 'Trabalho', 'Transparência', 'Talento'];
  const lw = $('#lw');
  lw.innerHTML = WORDS.map(w => `<div class="lw__word"><span class="lw__base">${w}</span><span class="lw__lit" aria-hidden="true">${w}</span><i class="lw__beam" aria-hidden="true"></i></div>`).join('');
  const words = $$('.lw__word', lw);
  // palavra longa não pode passar de 86% da largura
  const fit = () => words.forEach(w => { w.style.fontSize = ''; const k = innerWidth * .86 / w.scrollWidth; if (k < 1) w.style.fontSize = parseFloat(getComputedStyle(w).fontSize) * k + 'px'; });
  fit();

  const num = $('#loaderNum');
  const srcs = P.map(p => IMG(p.slug, 1)).concat(['assets/img/logo-tanq.svg']);
  let done = 0;
  srcs.forEach(s => { const im = new Image(); im.onload = im.onerror = () => { done++; num.textContent = Math.round(done / srcs.length * 100); }; im.src = s; });
  const loaded = new Promise(r => { const c = () => (done >= srcs.length ? r() : setTimeout(c, 80)); c(); });

  const setMask = (els, v) => els.forEach(e => { e.style.webkitMaskPosition = v + '% 0'; e.style.maskPosition = v + '% 0'; });
  const intro = gsap.timeline({ paused: true });
  const S = reduced ? .2 : (+new URLSearchParams(location.search).get('slow') || 1); // ?slow=4 só para inspecionar
  words.forEach((w, i) => {
    const light = $$('.lw__lit', w), beam = $('.lw__beam', w), m = { p: 100 };
    const at = i * 1.0 * S;
    intro.fromTo(w, { autoAlpha: 0, x: 40, filter: 'blur(14px)' }, { autoAlpha: 1, x: 0, filter: 'blur(0px)', duration: .42 * S, ease: 'power3.out' }, at)
      .set(w, { filter: 'none' }, at + .43 * S)
      .fromTo(m, { p: 100 }, { p: 0, duration: 1.05 * S, ease: 'power1.inOut', onUpdate: () => setMask(light, m.p) }, at)
      .fromTo(beam, { xPercent: -121 }, { xPercent: 164, duration: 1.05 * S, ease: 'power1.inOut' }, at)
      .to(w, { autoAlpha: 0, x: -30, filter: 'blur(12px)', duration: .32 * S, ease: 'power2.in' }, at + .78 * S);
  });
  // logo surge e uma faixa de luz vermelha atravessa (desloca o gradiente do SVG)
  const sweep = { x: -1050 }, lg = $('#llGrad');
  intro.fromTo('#lsent', { opacity: 0, scale: .94 }, { opacity: 1, scale: 1, duration: .7 * S, ease: 'power3.out' }, WORDS.length * S + .05)
    .to(sweep, { x: 60, duration: 1.5 * S, ease: 'power1.inOut', onUpdate: () => lg.setAttribute('gradientTransform', `translate(${sweep.x.toFixed(1)} 0)`) }, '<')
    // junto com a logo: o asterisco nasce no centro num zoom, girando 90° no sentido anti-horário, e envolve a logo
    .fromTo('#larc', { scale: .05, rotation: 90, autoAlpha: 0 }, { scale: 1, rotation: 0, autoAlpha: 1, duration: 1.8 * S, ease: 'expo.out' }, '<');
  intro.play();

  const introDone = new Promise(r => intro.eventCallback('onComplete', r));
  const maxT = new Promise(r => setTimeout(r, 14000));
  Promise.race([Promise.all([introDone, loaded, handsP, document.fonts ? document.fonts.ready : 1]), maxT]).then(() => {
    if (new URLSearchParams(location.search).has('hold')) return;   // ?hold: congela o loader (só para inspecionar)
    gsap.timeline({ onComplete: () => { intro.kill(); $('#loader').remove(); } })
      .to('#lsent, #loaderNum', { opacity: 0, duration: .35 })
      // saída: o asterisco continua o giro anti-horário (mais 180°) e dá um zoom até as linhas saírem da tela
      .to('#larc', { rotation: -180, duration: 1.7, ease: 'power2.inOut' }, '<')
      .to('#larc', { scale: 16, duration: 1.7, ease: 'power3.in' }, '<')
      .to('#larc', { autoAlpha: 0, duration: .2 }, '-=.2')
      .add(() => { document.body.classList.remove('is-loading'); init(); }, '-=.4')
      .to('#loader', { opacity: 0, duration: .5, ease: 'power2.out' }, '-=.3');
  });

  /* ================= INIT ================= */
  let lenis;
  function init() {
    if (!reduced && window.Lenis) {
      lenis = new Lenis({ lerp: .085 });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
    scrollTo(0, 0);
    cursor(); magnetic(); menu(); anchors();
    hero(); about(); bubbles(); disc(); services(); clients(); contact(); caseView();
    masks(); backgrounds();
    ScrollTrigger.refresh();
  }
  const go = target => lenis ? lenis.scrollTo(target, { duration: 1.8, easing: t => 1 - Math.pow(1 - t, 4) }) : $(target)?.scrollIntoView({ behavior: 'smooth' });

  function cursor() {
    if (isTouch) return;
    const c = $('#cursor'), lab = $('#cursorLabel');
    const qx = gsap.quickTo(c, 'x', { duration: .3, ease: 'power3' }), qy = gsap.quickTo(c, 'y', { duration: .3, ease: 'power3' });
    addEventListener('mousemove', e => { qx(e.clientX); qy(e.clientY); document.body.classList.add('has-mouse'); });
    document.addEventListener('mouseover', e => {
      const l = e.target.closest('[data-cursor]'), a = e.target.closest('a,button');
      c.classList.toggle('is-label', !!l); c.classList.toggle('is-link', !l && !!a);
      if (l) lab.textContent = l.dataset.cursor;
    });
    document.addEventListener('mouseleave', () => document.body.classList.remove('has-mouse'));
  }

  function magnetic() {
    if (isTouch) return;
    $$('[data-magnetic], .btn').forEach(el => {
      const x = gsap.quickTo(el, 'x', { duration: .8, ease: 'elastic.out(1,.4)' }), y = gsap.quickTo(el, 'y', { duration: .8, ease: 'elastic.out(1,.4)' });
      el.addEventListener('mousemove', e => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * .25); y((e.clientY - r.top - r.height / 2) * .25); });
      el.addEventListener('mouseleave', () => { x(0); y(0); });
    });
  }

  function menu() {
    const btn = $('#menuBtn'), m = $('#menu'), links = $$('.menu__list a');
    let open = false;
    const tl = gsap.timeline({ paused: true })
      .set(m, { visibility: 'visible' })
      .to(m, { clipPath: 'inset(0 0 0% 0)', duration: 1, ease: 'expo.inOut' })
      .from(links, { yPercent: 100, duration: .9, stagger: .05, ease: 'expo.out' }, '-=.45');
    const set = v => {
      open = v; document.body.classList.toggle('menu-open', v);
      btn.setAttribute('aria-expanded', v); m.setAttribute('aria-hidden', !v);
      if (v) { tl.timeScale(1).play(); lenis && lenis.stop(); } else { tl.timeScale(1.5).reverse(); lenis && lenis.start(); }
    };
    btn.addEventListener('click', () => set(!open));
    links.forEach(a => a.addEventListener('click', e => { e.preventDefault(); set(false); setTimeout(() => goTo(a.getAttribute('href')), 450); }));
    addEventListener('keydown', e => { if (e.key === 'Escape' && open) set(false); });
  }

  const goTo = h => h === '#topo' ? go(0) : h === '#sobre' ? go($('#sobre').offsetTop + innerHeight * .2) : go(h);
  function anchors() {
    $$('a[href^="#"]').forEach(a => {
      if (a.closest('.menu__list')) return;
      a.addEventListener('click', e => { const h = a.getAttribute('href'); if (h.length < 2) return; e.preventDefault(); goTo(h); });
    });
  }

  function masks() {
    $$('.title-xl, .contact__title').forEach(t => {
      gsap.from($$('.mask > span', t), { yPercent: 110, duration: 1.4, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: t, start: 'top 85%' } });
    });
  }

  /* ---------- HERO ---------- */
  function hero() {
    const card = $('#heroCard'), word = $('#heroWord'), glow = $('#heroGlow');
    gsap.from('.hw--main', { yPercent: 40, opacity: 0, duration: 1.8, ease: 'expo.out', delay: .15 });
    gsap.from(glow, { opacity: 0, scale: .6, duration: 2.4, ease: 'expo.out' });
    gsap.from('#hbar > *', { opacity: 0, y: -10, duration: 1.1, stagger: .06, ease: 'power3.out', delay: .3 });
    gsap.from('[data-hi]', { opacity: 0, y: 16, duration: 1.3, stagger: .08, ease: 'power3.out', delay: .7 });
    $('#hbarMenu').addEventListener('click', () => $('#menuBtn').click());
    ScrollTrigger.create({ trigger: '#hero', start: 'top bottom', end: 'bottom 60%', onToggle: s => document.body.classList.toggle('in-hero', s.isActive) });
    document.body.classList.add('in-hero');

    let st3 = null;
    handsP.then(h => {
      if (!h) return;
      st3 = h; h.start();
      gsap.set('#heroGL', { opacity: 1 });
      if (!isTouch) addEventListener('mousemove', () => h.setMouse(mouse.nx * 2, mouse.ny * 2), { passive: true });
      ScrollTrigger.create({ trigger: '#hero', start: 'top bottom', end: 'bottom top', onToggle: s => h.setVisible(s.isActive) });
    });

    const st = { b: 0 };
    const clip = () => card.style.clipPath = `inset(0 0 ${st.b}% 0 round 18px)`;
    clip();
    gsap.timeline({ scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom bottom', scrub: true,
      onUpdate: s => st3 && st3.setProgress(s.progress) } })
      .to(st, { b: 100, ease: 'none', onUpdate: clip }, 0)
      .fromTo(card, { scale: 1, transformOrigin: '50% 0%' }, { scale: .8, ease: 'none' }, 0)   // zoom out enquanto a seção 2 sobe
      .to(word, { yPercent: -40, ease: 'none' }, 0)
      .to(glow, { yPercent: -30, ease: 'none' }, 0);

    if (!isTouch) {
      const wx = gsap.quickTo(word, 'x', { duration: 1.6, ease: 'power3' }), gx = gsap.quickTo(glow, 'x', { duration: 2, ease: 'power3' });
      card.addEventListener('mousemove', () => { wx(mouse.nx * -30); gx(mouse.nx * 60); });
    }
  }

  /* ---------- SOBRE: esfera de vidro que distorce a tipografia ---------- */
  let glassDirty = true;
  function bubbles() {
    const sec = $('#sobre'), cv = $('#bubbles');
    if (!cv) return;
    const gl = cv.getContext('webgl', { premultipliedAlpha: false, antialias: true, alpha: true });
    if (!gl) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.6);
    const src = document.createElement('canvas'), sx = src.getContext('2d');

    // ---- shader: refração esférica + aberração cromática + reflexos ----
    const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}';
    const FS = `precision highp float;
      varying vec2 v; uniform sampler2D T; uniform vec2 S; uniform vec2 M; uniform vec2 M2; uniform float R; uniform float R2; uniform float t; uniform vec2 V; uniform vec2 V2; uniform float WB; uniform float WB2;
      vec3 tex(vec2 p){ return texture2D(T, clamp(p/S, 0., 1.)).rgb; }
      // uma bolha de vidro: refrata o texto atrás dela; devolve cor + cobertura
      // def = deformaÃ§Ã£o (mola que segue a velocidade); wob = quanto o "lÃ­quido" ainda balanÃ§a
      vec2 shape(vec2 d, vec2 def, float wob) {
        float amt = clamp(length(def)*.0045, 0., .3);
        vec2 dir = length(def) > .001 ? normalize(def) : vec2(1., 0.), perp = vec2(-dir.y, dir.x);
        float a = dot(d, dir), b = dot(d, perp);
        a /= a > 0. ? 1. + amt*.5 : 1. + amt*1.3;   // gota: a traseira estica mais que a frente
        b *= 1. + amt*.5;                            // e afina na lateral
        d = dir*a + perp*b;
        float ang = atan(d.y, d.x);
        float wv = wob*(sin(ang*3. + t*5.2)*.04 + sin(ang*5. - t*3.7)*.022 + sin(ang*2. + t*2.1)*.03) + .01*sin(ang*4. + t*1.3);
        return d / (1. + wv);
      }
      vec4 bubble(vec2 p, vec2 C, float Rad, vec2 def, float wob, float dot_) {
        vec2 d = shape((p-C)/Rad, def, wob);
        float r = length(d);
        if (r >= 1.) return vec4(0.);
        float z = sqrt(max(0., 1.-r*r));
        vec3 n = normalize(vec3(d, z));
        // centro ampliado, borda comprimida e invertida (vidro maciço)
        float k = mix(-.38, 1.75, pow(r, 2.4));
        vec2 base = C + d*Rad*k + Rad*(.02 + wob*.05)*vec2(sin(d.y*5.+t*2.6), cos(d.x*4.6-t*2.2));  // o "miolo" ondula como lÃ­quido
        vec2 ca = d*Rad*.035*r*r;
        vec3 c = vec3(tex(base+ca).r, tex(base).g, tex(base-ca).b) * .82;
        c *= mix(1., .55, smoothstep(-.2, .9, d.y));
        vec3 rf = reflect(vec3(0.,0.,-1.), n);
        float win = smoothstep(.55,.6, rf.y*-.9+.5) * smoothstep(.98,.9, rf.y*-.9+.5) * smoothstep(-.7,-.3, rf.x) * smoothstep(.2,-.1, rf.x);
        float strip = smoothstep(.04,0., abs(rf.x+.55+rf.y*.2)) * smoothstep(-.9,.2,-rf.y);
        float fres = pow(1.-z, 2.6);
        vec3 env = mix(vec3(.85,.16,.28), vec3(1.,.78,.86), .5+.5*rf.y);
        c += env * fres * .75;
        c += vec3(1.) * (win*.55 + strip*.6) * (.4+.6*fres);
        vec3 L = normalize(vec3(-.55,-.7,.65));
        c += vec3(1.) * pow(max(dot(reflect(-L,n), vec3(0.,0.,1.)), 0.), 90.) * 1.4;
        c = mix(c, vec3(1.,.9,.93), smoothstep(.93, .99, r)*.35);
        c = mix(c, vec3(1.), smoothstep(.022, .012, r) * dot_);
        float edge = smoothstep(1., 1. - 1.6/Rad, r);
        return vec4(c, edge);
      }
      // sombra projetada no texto (para baixo/direita) + oclusão logo em volta da borda
      float shadow(vec2 p, vec2 C, float Rad, vec2 def, float wob) {
        float cs_ = 1. - smoothstep(.3, 1.6, length(shape((p - C - vec2(.26, .5)*Rad) / Rad, def, wob) / vec2(1.1, 1.)));
        float ao = 1. - smoothstep(.96, 1.4, length(shape((p - C)/Rad, def, wob)));
        return clamp(cs_*1.05 + ao*.65, 0., .96);
      }
      void main(){
        vec2 p = v*S;
        float sh = max(shadow(p, M, R, V, WB), shadow(p, M2, R2, V2, WB2));
        vec4 outc = vec4(0., 0., 0., sh);
        vec4 b2 = bubble(p, M2, R2, V2, WB2, 0.);
        outc = vec4(mix(outc.rgb, b2.rgb, b2.a), max(outc.a, b2.a));
        vec4 b1 = bubble(p, M, R, V, WB, .9);
        outc = vec4(mix(outc.rgb, b1.rgb, b1.a), max(outc.a, b1.a));
        gl_FragColor = outc;
      }`;
    const sh = (type, s) => { const o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(pr, n);
    const uS = U('S'), uM = U('M'), uM2 = U('M2'), uR = U('R'), uR2 = U('R2'), uT = U('t'), uV = U('V'), uV2 = U('V2'), uWB = U('WB'), uWB2 = U('WB2');
    const tx = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    let W = 0, Hh = 0;
    const size = () => {
      W = sec.offsetWidth; Hh = sec.offsetHeight;
      cv.width = src.width = Math.round(W * dpr); cv.height = src.height = Math.round(Hh * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
      glassDirty = true;
    };
    size(); addEventListener('resize', size);
    document.fonts && document.fonts.ready.then(() => glassDirty = true);

    // a "foto" da tipografia que a esfera refrata: cada palavra redesenhada na posição exata do DOM
    const items = () => $$('#manifesto .w, #aboutLogos span');
    const paint = () => {
      const sr = sec.getBoundingClientRect();
      sx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sx.fillStyle = '#000'; sx.fillRect(0, 0, W, Hh);
      sx.textBaseline = 'alphabetic';
      items().forEach(el => {
        const cs = getComputedStyle(el), r = el.getBoundingClientRect();
        const fs = parseFloat(cs.fontSize);
        sx.font = `${cs.fontStyle} ${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
        sx.letterSpacing = cs.letterSpacing;
        sx.globalAlpha = +cs.opacity;
        sx.fillStyle = cs.color;
        const m = sx.measureText('H');
        // baseline: centro da caixa da linha + metade da altura das maiúsculas
        const base = r.top - sr.top + r.height / 2 + m.actualBoundingBoxAscent / 2;
        const txt = cs.textTransform === 'uppercase' ? el.textContent.toUpperCase() : el.textContent;
        sx.fillText(txt, r.left - sr.left, base);
      });
      sx.globalAlpha = 1;
      gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    };

    // movimento: a esfera segue o cursor com inércia; a bolinha segue a esfera
    const big = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, dx: 0, dy: 0, dvx: 0, dvy: 0, wob: 0 },
      small = { x: 0, y: 0, vx: 0, vy: 0, dx: 0, dy: 0, dvx: 0, dvy: 0, wob: 0 };
    // deformaÃ§Ã£o de gota: mola amortecida puxada pela velocidade -> estica no movimento e "treme" como gelatina ao parar
    const jelly = (o, s) => {
      o.dvx = o.dvx * .84 + (o.vx * 4.2 * s - o.dx) * .11; o.dvy = o.dvy * .84 + (o.vy * 4.2 * s - o.dy) * .11;
      o.dx += o.dvx; o.dy += o.dvy;
      const target = Math.min(1.3, Math.hypot(o.dvx, o.dvy) * .09 + Math.hypot(o.vx, o.vy) * .03);
      o.wob += (target - o.wob) * (target > o.wob ? .25 : .035);   // sobe rÃ¡pido, acalma devagar
    };
    let on = false, inside = false, frame = 0, t0 = performance.now();
    const home = () => { big.tx = W * .72; big.ty = Hh * .42; };
    home(); big.x = big.tx; big.y = big.ty; small.x = big.x + 120; small.y = big.y + 120;
    const set = (cx, cy) => { const r = sec.getBoundingClientRect(); big.tx = cx - r.left; big.ty = cy - r.top; inside = true; };
    sec.addEventListener('pointermove', e => set(e.clientX, e.clientY), { passive: true });
    sec.addEventListener('pointerdown', e => set(e.clientX, e.clientY));
    sec.addEventListener('pointerleave', () => { inside = false; });
    ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onToggle: s => { on = s.isActive; glassDirty = true; } });

    gsap.ticker.add(() => {
      if (!on) return;
      frame++;
      if (glassDirty || frame % 12 === 0) { paint(); glassDirty = false; }
      const t = (performance.now() - t0) / 1000;
      if (!inside) { home(); big.tx += Math.sin(t * .6) * W * .05; big.ty += Math.cos(t * .5) * Hh * .04; }
      // segue o cursor com mola (passa um pouco do ponto e volta, como um lÃ­quido com peso)
      big.vx = big.vx * .8 + (big.tx - big.x) * .028; big.vy = big.vy * .8 + (big.ty - big.y) * .028;
      big.x += big.vx; big.y += big.vy;
      jelly(big, 1);
      const R = Math.min(Math.max(W * .11, 90), 190);
      // bolinha: orbita atrás da esfera, à direita e abaixo
      const ox = big.x + R * 1.05 + Math.sin(t * 1.3) * R * .12, oy = big.y + R * .95 + Math.cos(t * 1.1) * R * .1;
      small.vx = small.vx * .84 + (ox - small.x) * .018; small.vy = small.vy * .84 + (oy - small.y) * .018;
      small.x += small.vx; small.y += small.vy;
      jelly(small, 2.2);
      gl.uniform2f(uS, W, Hh);
      gl.uniform2f(uM, big.x, big.y);
      gl.uniform2f(uM2, small.x, small.y);
      gl.uniform1f(uR, R);
      gl.uniform1f(uR2, R * .3);
      gl.uniform1f(uT, t);
      gl.uniform2f(uV, big.dx, big.dy); gl.uniform2f(uV2, small.dx, small.dy); gl.uniform1f(uWB, big.wob); gl.uniform1f(uWB2, small.wob);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  }

  /* ---------- SOBRE: palavras acendem com o scroll ---------- */
  function about() {
    const el = $('#manifesto');
    el.innerHTML = el.textContent.split(/(\s+)/).map(p => /^\s+$/.test(p) ? p : `<span class="w">${p}</span>`).join('');
    const ws = $$('.w', el); let lit = -1;
    ScrollTrigger.create({
      trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true,
      onUpdate: s => { const n = Math.round(s.progress * ws.length); if (n !== lit) { lit = n; glassDirty = true; } ws.forEach((w, i) => w.style.color = i < n ? 'var(--ivory)' : ''); }
    });
    gsap.from('#aboutLogos span', { opacity: 0, y: 14, duration: 1, stagger: .04, ease: 'power3.out', scrollTrigger: { trigger: '#aboutLogos', start: 'top 92%' } });
  }

  /* ---------- PROJETOS: carrossel em disco ---------- */
  function disc() {
    const row = $('#discRow'), cards = $$('.dc', row), faces = $$('.dc__face', row), N = cards.length;
    const st = { f: 0, t: 0, hover: false, playing: true, active: -1 };
    const vinyl = $('#vinyl');

    const setActive = i => {
      if (i === st.active) return;
      st.active = i;
      cards.forEach((c, k) => c.classList.toggle('is-active', k === i));
      const p = P[i];
      $('#discIdx').textContent = pad2(i + 1);
      // letras animadas, mas agrupadas por palavra para a quebra de linha nunca cortar uma palavra no meio
      $('#discTitle').innerHTML = p.title.split(' — ')[0].split(' ').map(w => `<span class="wd">${[...w].map(ch => `<span class="ch">${ch}</span>`).join('')}</span>`).join(' ');
      gsap.from('#discTitle .ch', { yPercent: 80, opacity: 0, duration: .7, stagger: .015, ease: 'expo.out' });
      $('#discCat').textContent = p.cat + (p.year ? ' · ' + p.year : '');
      $('#vinylLabel').style.backgroundImage = `url(${IMG(p.slug, 1)})`;
    };
    setActive(0);

    // layout 3D de verdade: cada capa Ã© um plano girado em Y dentro de uma cena com perspectiva Ãºnica.
    // O ponto de fuga acompanha o projeto ativo; as larguras em "olho de peixe" definem quanto cada capa gira
    // (a projeÃ§Ã£o em perspectiva de cada capa cabe exatamente na sua faixa).
    const slots = $$('.dc__slot', row), shades = $$('.dc__shade', row);
    st.intro = 0;
    const proj = (x, z, P) => x * P / (P - z), degS = [];
    let dirty = 40; addEventListener("resize", () => dirty = 40);
    const layout = () => {
      const desk = innerWidth > 1000;
      const gap = desk ? 5 : 3, W = row.clientWidth - gap * (N - 1);
      const sig = desk ? 1.15 : .85, minW = 1, maxW = desk ? 12 : 16;
      const ws = [], wt = [];
      let sum = 0;
      for (let i = 0; i < N; i++) {
        const d = i - st.f, g = Math.exp(-(d * d) / (2 * sig * sig));
        wt[i] = g; ws[i] = minW + (maxW - minW) * g; sum += ws[i];
      }
      // centro de cada faixa (px, relativo Ã  fileira)
      const cx = []; let acc = 0;
      for (let i = 0; i < N; i++) { ws[i] = ws[i] / sum * W; cx[i] = acc + ws[i] / 2; acc += ws[i] + gap; }
      // ponto de fuga = centro "contÃ­nuo" do ativo
      const fi = Math.max(0, Math.min(N - 1, st.f)), i0 = Math.floor(fi), fr = fi - i0;
      const vx = i0 < N - 1 ? cx[i0] * (1 - fr) + cx[i0 + 1] * fr : cx[i0];
      const h = slots[0].clientHeight, P = Math.max(700, h * (desk ? 1.45 : 1.6));
      row.style.perspective = P.toFixed(0) + 'px';
      row.style.perspectiveOrigin = `${vx.toFixed(1)}px calc(50% + ${desk ? 29 : 0}px)`;
      const Wf = Math.max(...ws), a = Wf / 2;
      for (let i = 0; i < N; i++) {
        const c = cx[i] - vx, half = ws[i] / 2, sgn = c < 0 ? 1 : -1;  // cÃ´ncavo: a borda voltada para o ativo afunda
        // acha o Ã¢ngulo cuja largura projetada = largura da faixa (bisseÃ§Ã£o)
        const width = t => { const ct = Math.cos(t), s = Math.sin(t) * sgn;
          return proj(c + a * ct, -a * s, P) - proj(c - a * ct, a * s, P); };
        let lo = 0, hi = 1.53, th = 0;
        if (width(0) > ws[i] * 1.004 + .5) { for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (width(m) > ws[i]) lo = m; else hi = m; } th = (lo + hi) / 2; }
        const ct = Math.cos(th), s = Math.sin(th) * sgn;
        const mid = (proj(c + a * ct, -a * s, P) + proj(c - a * ct, a * s, P)) / 2;
        const dx = c - mid;  // corrige o deslocamento da perspectiva para a capa ficar centrada na faixa
        const deg0 = th * sgn * 180 / Math.PI;
        const deg = degS[i] = degS[i] === undefined ? deg0 : degS[i] + (deg0 - degS[i]) * .35;  // suaviza: nunca salta de ângulo
        const up = (1 - st.intro) * (60 + Math.abs(i - st.f) * 14);
        faces[i].style.width = Wf + 'px';
        faces[i].style.transform = `translate3d(${(half - a + dx).toFixed(2)}px,${up.toFixed(1)}%,0) rotateY(${deg.toFixed(2)}deg)`;
        faces[i].style.opacity = Math.max(0, Math.min(1, st.intro * 1.6 - Math.abs(i - st.f) * .02 * (1 - st.intro))).toFixed(3);
        // luz: quanto mais girada, mais escura (sombra mais forte na borda que afunda)
        const turn = th / 1.53;
        shades[i].style.opacity = Math.min(1, .08 + 1.5 * turn).toFixed(3);
        shades[i].style.background = `linear-gradient(${sgn > 0 ? 90 : 270}deg, rgba(0,0,0,${(.3 + .45 * turn).toFixed(2)}), rgba(0,0,0,${(.6 + .38 * turn).toFixed(2)}))`;
        cards[i].style.width = ws[i] + 'px';
        cards[i].firstElementChild.style.opacity = (.25 + .75 * wt[i]).toFixed(3);
      }
    };
    gsap.ticker.add(() => {
      const r = row.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) return;
      // parado (mouse sem mexer, intro pronta): não recalcula -> nada treme
      if (Math.abs(st.t - st.f) > .0004 || st.intro < 1) dirty = 40;
      if (!dirty) return;
      dirty--;
      st.f += (st.t - st.f) * .085;
      if (Math.abs(st.t - st.f) < .0004) st.f = st.t;
      layout();
      setActive(Math.max(0, Math.min(N - 1, Math.round(st.f))));
    });

    if (!isTouch) {
      row.addEventListener('mouseenter', () => st.hover = true);
      row.addEventListener('mouseleave', () => { st.hover = false; st.t = Math.round(st.f); });
      row.addEventListener('mousemove', e => {
        const r = row.getBoundingClientRect();
        st.t = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (N - 1);
      });
    } else {
      let x0 = 0, f0 = 0;
      row.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; f0 = st.t; st.hover = true; }, { passive: true });
      row.addEventListener('touchmove', e => { st.t = Math.max(0, Math.min(N - 1, f0 - (e.touches[0].clientX - x0) / 50)); }, { passive: true });
      row.addEventListener('touchend', () => { st.t = Math.round(st.t); st.hover = false; });
    }

    const step = d => { st.t = (Math.round(st.t) + d + N) % N; };
    setInterval(() => { if (st.playing && !st.hover && !document.hidden) step(1); }, 2800);
    $('#discPrev').addEventListener('click', () => step(-1));
    $('#discNext').addEventListener('click', () => step(1));
    $('#discPlay').addEventListener('click', () => {
      st.playing = !st.playing;
      vinyl.classList.toggle('is-paused', !st.playing);
      $('#discPlay').setAttribute('aria-label', st.playing ? 'Pausar' : 'Tocar');
      $('#discPlayIco').innerHTML = st.playing ? '<path d="M7 5h3v14H7zM14 5h3v14h-3z" fill="currentColor"/>' : '<path d="M7 5l12 7-12 7z" fill="currentColor"/>';
    });
    faces.forEach((f, i) => f.addEventListener('click', () => zoomOpen(f, i)));
    vinyl.addEventListener('click', () => zoomOpen(faces[st.active], st.active));

    gsap.to(st, { intro: 1, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: '#projetos', start: 'top 70%' } });
  }

  function zoomOpen(el, i) {
    const r = el.getBoundingClientRect();
    const z = document.createElement('img');
    z.className = 'zoomer'; z.src = IMG(P[i].slug, 1); z.alt = '';
    Object.assign(z.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    document.body.appendChild(z);
    lenis && lenis.stop();
    gsap.to(z, {
      left: 0, top: 0, width: innerWidth, height: innerHeight, borderRadius: 0, duration: 1.1, ease: 'expo.inOut',
      onComplete: () => { openCase(P[i].slug); gsap.to(z, { opacity: 0, duration: .5, delay: .15, onComplete: () => z.remove() }); }
    });
  }

  function services() {
    const fl = $('#srvFloat'), im = $('img', fl), items = $$('.srv__item');
    const qx = gsap.quickTo(fl, 'x', { duration: .7, ease: 'power3' }), qy = gsap.quickTo(fl, 'y', { duration: .7, ease: 'power3' });
    // preview que segue o mouse: overwrite garante que o "some" nunca perde para um "aparece" ainda rodando
    let shown = null, mx = -1, my = -1;
    const show = it => {
      if (shown === it) return;
      if (!shown) { qx(mx + 40, mx + 40); qy(my - 90, my - 90); }  // aparece já no cursor (sem deslizar do canto)
      shown = it;
      im.src = it.dataset.img;
      gsap.to(fl, { opacity: 1, scale: 1, duration: .6, ease: 'expo.out', overwrite: true });
      gsap.fromTo(im, { scale: 1.3 }, { scale: 1, duration: 1, ease: 'expo.out', overwrite: true });
    };
    const hide = () => { if (!shown) return; shown = null; gsap.to(fl, { opacity: 0, scale: .8, duration: .35, ease: 'power2.out', overwrite: true }); };
    // confere o que estÃ¡ de fato sob o cursor (tambÃ©m ao rolar, quando o mouse fica parado e a lista passa)
    const check = () => {
      if (mx < 0) return;
      const el = document.elementFromPoint(mx, my), it = el && el.closest('.srv__item');
      if (it) show(it); else hide();
    };
    if (!isTouch) {
      addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; if (shown || e.target.closest('.srv__item')) { qx(mx + 40); qy(my - 90); check(); } }, { passive: true });
      addEventListener('scroll', check, { passive: true });
      document.addEventListener('mouseleave', hide);
      addEventListener('blur', hide);
    }
    items.forEach(it => {
      $('.srv__row', it).addEventListener('click', () => {
        const open = !it.classList.contains('is-open');
        items.forEach(o => { o.classList.remove('is-open'); $('.srv__row', o).setAttribute('aria-expanded', false); });
        if (open) { it.classList.add('is-open'); $('.srv__row', it).setAttribute('aria-expanded', true); }
        setTimeout(() => ScrollTrigger.refresh(), 850);
      });
    });
    gsap.from(items, { y: 40, opacity: 0, duration: 1.2, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: '#srvList', start: 'top 85%' } });
  }

  function clients() {
    const rows = $$('.marquee__track').map((el, i) => ({ el, x: 0, dir: i % 2 ? 1 : -1, speed: i ? .35 : .55, paused: false }));
    let vel = 0, sdir = 1;
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => { vel = s.getVelocity(); sdir = s.direction; } });
    rows.forEach(r => {
      r.half = r.el.scrollWidth / 2;
      r.el.parentElement.addEventListener('mouseenter', () => r.paused = true);
      r.el.parentElement.addEventListener('mouseleave', () => r.paused = false);
    });
    addEventListener('resize', () => rows.forEach(r => r.half = r.el.scrollWidth / 2));
    // só anima as faixas enquanto estão na tela
    const io = new IntersectionObserver(es => es.forEach(e => { const r = rows.find(r => r.el.parentElement === e.target); if (r) r.vis = e.isIntersecting; }));
    rows.forEach(r => io.observe(r.el.parentElement));
    gsap.ticker.add((t, dt) => {
      const boost = 1 + Math.min(Math.abs(vel) / 400, 5); vel *= .93;
      rows.forEach(r => {
        if (r.paused || r.vis === false) return;
        r.x += r.speed * r.dir * sdir * boost * (dt / 16);
        if (r.x <= -r.half) r.x += r.half;
        if (r.x > 0) r.x -= r.half;
        r.el.style.transform = `translate3d(${r.x}px,0,0)`;
      });
    });
  }

  function contact() {
    gsap.from('.contact__row > *, .contact__list li', { y: 40, opacity: 0, duration: 1.2, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: '.contact__row', start: 'top 90%' } });
  }

  function backgrounds() {
    $$('main > section').forEach(sec => {
      ScrollTrigger.create({
        trigger: sec, start: 'top 50%', end: 'bottom 50%',
        onToggle: s => {
          if (!s.isActive) return;
          document.body.style.backgroundColor = sec.dataset.bg || '#000';
          document.body.dataset.theme = sec.dataset.theme || 'dark';
        }
      });
    });
  }

  /* ---------- CASE ---------- */
  let openCase = () => {};
  function caseView() {
    const el = $('#case'), panel = $('#casePanel');
    let cur = 0, isOpen = false;
    const fill = i => {
      const p = P[i]; cur = i;
      $('#caseCode').textContent = code(i) + ' · ' + p.cat;
      $('#caseTitle').innerHTML = p.title.split(' ').map(w => `<span class="mask" style="display:inline-block"><span>${w}</span></span>`).join(' ');
      $('#caseCover').src = IMG(p.slug, 1); $('#caseCover').alt = p.title;
      $('#caseLead').textContent = p.lead; $('#caseText').textContent = p.text;
      $('#caseClient').textContent = p.title.split(' — ')[0];
      $('#caseYear').textContent = p.year || '—';
      $('#caseCat').textContent = p.cat;
      let g = ''; for (let k = 2; k <= p.n; k++) g += `<figure><img src="${IMG(p.slug, k)}" alt="${p.title} — ${k}" loading="lazy"></figure>`;
      $('#caseGallery').innerHTML = g;
      $('#caseNextTitle').textContent = P[(i + 1) % P.length].title;
      panel.scrollTop = 0;
    };
    const intro = () => {
      gsap.fromTo('#caseTitle .mask > span', { yPercent: 110 }, { yPercent: 0, duration: 1.2, stagger: .06, delay: .2, ease: 'expo.out' });
      gsap.fromTo('#caseCode, #caseClose', { opacity: 0 }, { opacity: 1, duration: .8, delay: .4 });
      gsap.fromTo('#caseCover', { scale: 1.08 }, { scale: 1, duration: 2.2, ease: 'expo.out' });
    };
    openCase = slug => {
      const i = P.findIndex(p => p.slug === slug); if (i < 0) return;
      fill(i); isOpen = true;
      el.classList.add('is-open'); el.setAttribute('aria-hidden', 'false');
      lenis && lenis.stop(); document.body.style.overflow = 'hidden';
      gsap.set(panel, { opacity: 1, clipPath: 'inset(0% 0 0 0)' });
      intro();
    };
    const close = () => {
      if (!isOpen) return; isOpen = false;
      gsap.to(panel, {
        clipPath: 'inset(0 0 100% 0)', duration: .9, ease: 'expo.inOut', onComplete: () => {
          el.classList.remove('is-open'); el.setAttribute('aria-hidden', 'true');
          document.body.style.overflow = ''; lenis && lenis.start();
        }
      });
    };
    $('#caseClose').addEventListener('click', close);
    addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    $('#caseNext').addEventListener('click', () => {
      gsap.to(panel, { opacity: 0, duration: .4, onComplete: () => { fill((cur + 1) % P.length); gsap.to(panel, { opacity: 1, duration: .6 }); intro(); } });
    });
  }
})();
