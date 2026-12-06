using System; using System.IO; using System.Collections.Generic;
// Lê STL binário, une vértices, simplifica por agrupamento em grade (média dos vértices da célula)
// e grava formato compacto: "TQM1", nV, nT, min xyz, max xyz (float), posições Uint16 quantizadas, índices em delta-zigzag-varint (TQM2).
public static class MeshTool {
  public static string Bounds(string p){ var b=File.ReadAllBytes(p); uint n=BitConverter.ToUInt32(b,80);
    float[] mn={1e9f,1e9f,1e9f}, mx={-1e9f,-1e9f,-1e9f};
    for(uint i=0;i<n;i++){ int o=84+(int)i*50+12; for(int v=0;v<3;v++) for(int a=0;a<3;a++){ float f=BitConverter.ToSingle(b,o+v*12+a*4); if(f<mn[a])mn[a]=f; if(f>mx[a])mx[a]=f; } }
    return string.Format("min {0} {1} {2} | max {3} {4} {5}",mn[0],mn[1],mn[2],mx[0],mx[1],mx[2]); }

  public static string Build(string p, string outp, int gridMax){
    var b=File.ReadAllBytes(p); uint n=BitConverter.ToUInt32(b,80);
    float[] mn={1e9f,1e9f,1e9f}, mx={-1e9f,-1e9f,-1e9f};
    for(uint i=0;i<n;i++){ int o=84+(int)i*50+12; for(int v=0;v<3;v++) for(int a=0;a<3;a++){ float f=BitConverter.ToSingle(b,o+v*12+a*4); if(f<mn[a])mn[a]=f; if(f>mx[a])mx[a]=f; } }
    float ext=Math.Max(mx[0]-mn[0],Math.Max(mx[1]-mn[1],mx[2]-mn[2])); float cell=ext/gridMax;
    var map=new Dictionary<long,int>(); var sx=new List<double>(); var sy=new List<double>(); var sz=new List<double>(); var cnt=new List<int>();
    var tris=new List<int>(); var seen=new HashSet<long>();
    for(uint i=0;i<n;i++){ int o=84+(int)i*50+12; int[] id=new int[3];
      for(int v=0;v<3;v++){ float x=BitConverter.ToSingle(b,o+v*12), y=BitConverter.ToSingle(b,o+v*12+4), z=BitConverter.ToSingle(b,o+v*12+8);
        long cx=(long)((x-mn[0])/cell), cy=(long)((y-mn[1])/cell), cz=(long)((z-mn[2])/cell); long k=(cx*65536+cy)*65536+cz;
        int idx; if(!map.TryGetValue(k,out idx)){ idx=cnt.Count; map[k]=idx; sx.Add(0); sy.Add(0); sz.Add(0); cnt.Add(0); }
        sx[idx]+=x; sy[idx]+=y; sz[idx]+=z; cnt[idx]++; id[v]=idx; }
      if(id[0]==id[1]||id[1]==id[2]||id[0]==id[2]) continue;
      // descarta triângulo repetido (mesmos 3 vértices)
      int a0=Math.Min(id[0],Math.Min(id[1],id[2])), a2=Math.Max(id[0],Math.Max(id[1],id[2])), a1=id[0]+id[1]+id[2]-a0-a2;
      long tk=((long)a0*2000003+a1)*2000003+a2; if(!seen.Add(tk)) continue;
      tris.Add(id[0]); tris.Add(id[1]); tris.Add(id[2]); }
    int nv=cnt.Count, nt=tris.Count/3;
    using(var w=new BinaryWriter(File.Create(outp))){
      w.Write(new byte[]{(byte)'T',(byte)'Q',(byte)'M',(byte)'2'}); w.Write(nv); w.Write(nt);
      for(int a=0;a<3;a++) w.Write(mn[a]); for(int a=0;a<3;a++) w.Write(mx[a]);
      for(int i=0;i<nv;i++){ double[] q={sx[i]/cnt[i],sy[i]/cnt[i],sz[i]/cnt[i]};
        for(int a=0;a<3;a++){ double t=(q[a]-mn[a])/Math.Max(1e-9,mx[a]-mn[a]); w.Write((ushort)Math.Round(Math.Min(1,Math.Max(0,t))*65535)); } }
      // índices: diferença para o anterior em zigzag + varint (os vizinhos têm números próximos → ~1,5 byte cada)
      int prev=0; foreach(int t in tris){ int d=t-prev; prev=t; uint z=(uint)((d<<1)^(d>>31));
        while(z>=0x80){ w.Write((byte)(z|0x80)); z>>=7; } w.Write((byte)z); } }
    return string.Format("orig {0} tris -> {1} verts, {2} tris, {3:F1} MB", n, nv, nt, new FileInfo(outp).Length/1e6);
  }
}
