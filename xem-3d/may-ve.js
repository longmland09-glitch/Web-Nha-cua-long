/* Phần vẽ 3D của trang xem mô hình (WebGL2), viết riêng, không dùng thư viện ngoài.
   Trục: x sang phải, y đi vào trong nhà, z lên trên. Đơn vị mét. Mặt sân trước là z = 0. */
"use strict";

/* ---------- Giải nén và đọc file mô hình ---------- */
function bungThuCong(s) {
  let o = new Uint8Array(s.length * 6), n = 0, i = 0, b = 0, c = 0;
  const bit = k => { while (c < k) { b |= s[i++] << c; c += 8; } const v = b & ((1 << k) - 1); b >>>= k; c -= k; return v; };
  const rong = k => { if (n + k > o.length) { const m = new Uint8Array(Math.max(o.length * 2, n + k)); m.set(o); o = m; } };
  const cay = L => {
    const d = new Uint16Array(16), h = new Uint16Array(16), k = new Uint16Array(L.length);
    for (const l of L) d[l]++;
    d[0] = 0;
    for (let l = 1; l < 16; l++) h[l] = h[l - 1] + d[l - 1];
    L.forEach((l, x) => { if (l) k[h[l]++] = x; });
    return { d, k };
  };
  const giai = h => {
    let ma = 0, dau = 0, vt = 0;
    for (let l = 1; l < 16; l++) {
      ma |= bit(1);
      const d = h.d[l];
      if (ma - d < dau) return h.k[vt + ma - dau];
      vt += d; dau = (dau + d) << 1; ma <<= 1;
    }
    throw Error("Dữ liệu hỏng");
  };
  const DG = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258], DT = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  const KG = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577], KT = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  for (let cuoi = 0; !cuoi;) {
    cuoi = bit(1);
    const kieu = bit(2);
    if (!kieu) {
      b = c = 0;
      const k = s[i] | s[i + 1] << 8; i += 4;
      rong(k); o.set(s.subarray(i, i + k), n); n += k; i += k;
      continue;
    }
    let hl, hd;
    if (kieu === 1) {
      hl = cay(Array.from({ length: 288 }, (_, x) => x < 144 ? 8 : x < 256 ? 9 : x < 280 ? 7 : 8)); hd = cay(Array(30).fill(5));
    } else {
      const a = bit(5) + 257, d = bit(5) + 1, e = bit(4) + 4, t = Array(19).fill(0), L = [];
      for (let x = 0; x < e; x++) t[[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15][x]] = bit(3);
      const hc = cay(t);
      while (L.length < a + d) {
        const y = giai(hc);
        if (y < 16) L.push(y);
        else { const v = y === 16 ? L[L.length - 1] : 0; for (let k = y === 16 ? 3 + bit(2) : y === 17 ? 3 + bit(3) : 11 + bit(7); k--;) L.push(v); }
      }
      hl = cay(L.slice(0, a)); hd = cay(L.slice(a));
    }
    for (;;) {
      let y = giai(hl);
      if (y < 256) { rong(1); o[n++] = y; continue; }
      if (y === 256) break;
      y -= 257;
      const dai = DG[y] + bit(DT[y]), z = giai(hd), xa = KG[z] + bit(KT[z]);
      rong(dai);
      for (let k = 0; k < dai; k++, n++) o[n] = o[n - xa];
    }
  }
  return o.subarray(0, n);
}

async function bung(chu) {
  let u;
  if (Uint8Array.fromBase64) u = Uint8Array.fromBase64(chu);
  else { const t = atob(chu); u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); }
  if (self.DecompressionStream) {
    try { return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer()); } catch { /* máy cũ: dùng cách dưới */ }
  }
  return bungThuCong(u);
}

function docMoHinh(b) {
  const n = new DataView(b.buffer, b.byteOffset).getUint32(0, true);
  const d = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n)));
  let o = 4 + n;
  const nv = d.nv, lay = k => { const r = b.subarray(o, o + k); o += k; return r; };
  const dem = new ArrayBuffer(nv * 12), p = new Uint16Array(dem), q = new Uint8Array(dem);
  const vl = lay(nv), nx = lay(nv), ny = lay(nv);
  for (let k = 0; k < 3; k++) {
    const a = lay(nv), e = lay(nv), f = lay(nv);
    for (let i = 0, t = 0; i < nv; i++) { const z = a[i] | e[i] << 8 | f[i] << 16; t += (z >>> 1) ^ -(z & 1); p[i * 6 + k] = t; }
  }
  for (let i = 0; i < nv; i++) { q[i * 12 + 8] = nx[i]; q[i * 12 + 9] = ny[i]; q[i * 12 + 10] = vl[i]; }
  const so = d.ni.map(m => { const a = lay(m), e = lay(m), f = lay(m), r = new Int32Array(m); for (let i = 0; i < m; i++) { const z = a[i] | e[i] << 8 | f[i] << 16; r[i] = (z >>> 1) ^ -(z & 1); } return r; });
  const chi = d.ni.map(m => new Uint32Array(m));
  let v = 0; const vt = [0, 0];
  const mon = d.mon.map((m, i) => {
    const r = { i, ten: m[0], nhom: d.nhom[m[1]], tt: m[6] || {}, hop: m[5].map(x => x / 1000), mo: [vt[0], m[3]], kinh: [vt[1], m[4]], canh: [0, 0] };
    for (let k = 0; k < 2; k++) {
      let cao = 0; const s = so[k], c = chi[k];
      for (let x = vt[k], het = x + m[3 + k]; x < het; x++) { const j = cao - s[x]; if (j >= cao) cao = j + 1; c[x] = v + j; }
      vt[k] += m[3 + k];
    }
    for (let x = v; x < v + m[2]; x++) p[x * 6 + 3] = i;
    v += m[2];
    return r;
  });
  return { lo: d.lo, buoc: d.buoc, nhom: d.nhom, vl: d.vl, mon, p, q, dem, chi };
}

/* Nét cạnh của khối (góc gập trên 35 độ), để hình rõ như bản vẽ */
function tinhCanh(d, chon) {
  const ra = [], p = d.p, c = d.chi[0];
  for (const m of d.mon) {
    m.canh = [ra.length, 0];
    if (!chon(m) || !m.mo[1]) continue;
    const id = new Map(), canh = new Map(), nt = [];
    const ma = i => { const k = p[i * 6] * 4294967296 + p[i * 6 + 1] * 65536 + p[i * 6 + 2]; let r = id.get(k); if (r === undefined) id.set(k, r = id.size); return r; };
    for (let t = m.mo[0]; t < m.mo[0] + m.mo[1]; t += 3) {
      const I = [c[t], c[t + 1], c[t + 2]], P = I.map(i => [p[i * 6], p[i * 6 + 1], p[i * 6 + 2]]);
      const a = tru(P[1], P[0]), b = tru(P[2], P[0]), n = chuan(tichCo(a, b)), h = nt.push(n) - 1;
      for (let k = 0; k < 3; k++) {
        const i = I[k], j = I[(k + 1) % 3], x = ma(i), y = ma(j), kh = x < y ? x * 2097152 + y : y * 2097152 + x, cu = canh.get(kh);
        if (cu === undefined) canh.set(kh, [i, j, h, 0]);
        else if (cu[3] === 0) cu[3] = tichVo(nt[cu[2]], n) < .82 ? 2 : 1;
        else if (cu[3] === 1 && tichVo(nt[cu[2]], n) < .82) cu[3] = 2;
      }
    }
    const le = [], P = i => [p[i * 6], p[i * 6 + 1], p[i * 6 + 2]];
    for (const e of canh.values()) if (e[3] === 2) ra.push(e[0], e[1]); else if (e[3] === 0) le.push(e);
    if (le.length < 1500) for (const e of le) {
      // cạnh lẻ: bỏ nếu chỉ là chỗ chia lưới trên cùng một mặt phẳng
      const A = P(e[0]), B = P(e[1]), u = tru(B, A), L = Math.hypot(...u) || 1, w = u.map(x => x / L);
      const trung = le.some(f => {
        if (f === e || Math.abs(tichVo(nt[f[2]], nt[e[2]])) < .97) return false;
        const s = [P(f[0]), P(f[1])].map(Q => { const g = tru(Q, A), t = tichVo(g, w); return [t, Math.hypot(g[0] - w[0] * t, g[1] - w[1] * t, g[2] - w[2] * t)]; });
        return s[0][1] < 3 && s[1][1] < 3 && Math.min(L, Math.max(s[0][0], s[1][0])) - Math.max(0, Math.min(s[0][0], s[1][0])) > L * .3;
      });
      if (!trung) ra.push(e[0], e[1]);
    }
    m.canh[1] = ra.length - m.canh[0];
  }
  return new Uint32Array(ra);
}

/* ---------- Toán ---------- */
const tru = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cong = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const tichVo = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], tichCo = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const chuan = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const kep = (x, a, b) => Math.min(b, Math.max(a, x)), RAD = Math.PI / 180;
function nhan(a, b) {
  const r = new Float32Array(16);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) r[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3];
  return r;
}
const nhinTu = (mat, phai, len, sau) => [phai[0], len[0], sau[0], 0, phai[1], len[1], sau[1], 0, phai[2], len[2], sau[2], 0, -tichVo(phai, mat), -tichVo(len, mat), -tichVo(sau, mat), 1];
const hop8 = h => [0, 1, 2, 3, 4, 5, 6, 7].map(i => [h[i & 1 ? 3 : 0], h[i & 2 ? 4 : 1], h[i & 4 ? 5 : 2]]);
const gopHop = ds => ds.reduce((r, h) => r ? [0, 1, 2].map(k => Math.min(r[k], h[k])).concat([3, 4, 5].map(k => Math.max(r[k], h[k]))) : h.slice(), null);

/* ---------- Mã chạy trên card hình ---------- */
const DAU = "#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n";
const DINH = DAU + `layout(location=0) in uvec4 aP;layout(location=1) in uvec4 aN;
uniform mat4 uVP;uniform vec3 uLo,uLech,uMatD;uniform float uBuoc,uPx;uniform sampler2D uVL,uMon;
out vec3 vP,vW,vN;flat out vec4 vMau,vTc;flat out float vChon,vTat;
void main(){
  vec2 e=vec2(aN.xy);e=(e-step(128.,e)*256.)/127.;
  vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));
  if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);
  vN=normalize(n);vP=vec3(aP.xyz)*uBuoc+uLo;vW=vP+uLech;
  int m=int(aN.z),o=int(aP.w);
  vMau=texelFetch(uVL,ivec2(m,0),0);vTc=texelFetch(uVL,ivec2(m,1),0);
  vec4 g=texelFetch(uMon,ivec2(o,0),0);if(g.a>.5)vMau.rgb=g.rgb;
  vMau.rgb=pow(vMau.rgb,vec3(2.2));vec4 h=texelFetch(uMon,ivec2(o,1),0);vChon=h.r;vTat=h.a;
  if(h.g>0.)vW+=vN*max(0.,h.b*3.*uPx*distance(vW,uMatD)-h.g*.255);
  gl_Position=uVP*vec4(vW,1.);
}`;
const CHUNG = `in vec3 vP,vW,vN;flat in vec4 vMau,vTc;flat in float vChon,vTat;uniform vec3 uHop0,uHop1,uBo0,uBo1,uMat;uniform vec4 uP0,uP1;out vec4 ra;
void cat(){if(any(lessThan(vP,uHop0))||any(greaterThan(vP,uHop1))||dot(vP,uP0.xyz)>uP0.w||dot(vP,uP1.xyz)>uP1.w||all(greaterThan(vP,uBo0))&&all(lessThan(vP,uBo1)))discard;}
`;
const SANG = `uniform vec3 uNang,uTroi;uniform mat4 uBN,uBT;uniform sampler2DShadow uKN,uKT;uniform float uTich,uSang,uDem;uniform highp sampler3D uKhoi;uniform vec3 uK0,uK1;
const vec3 cNang=vec3(1.12,1.05,.93),cTroi=vec3(.60,.645,.68),cDat=vec3(.33,.31,.28);
float bong(sampler2DShadow k,mat4 m,vec3 p,float r){
  vec3 q=(m*vec4(p,1.)).xyz*.5+.5;
  if(q.z<0.||q.x<=0.||q.y<=0.||q.x>=1.||q.y>=1.)return 1.;
  q.z=min(q.z,.9999);
  if(r<=0.)return texture(k,q);
  float s=0.;for(int i=0;i<9;i++)s+=texture(k,vec3(q.xy+vec2(i%3-1,i/3-1)*r,q.z));
  return s/9.;
}
vec3 anhSang(vec3 n,out float nang){
  vec3 p=vW+n*.012;
  float a=max(dot(n,uNang),0.);
  nang=a>0.?a*bong(uKN,uBN,p,uTich>.5?0.:.0007):0.;
  float t=uTich>.5?2.*max(dot(n,uTroi),0.):.5+.5*n.z;
  if(uTich>.5&&t>0.)t*=bong(uKT,uBT,p+n*.02,0.);
  if(uTich<.5)t*=.88;
  vec3 L=(cNang*nang+cTroi*t+cDat*(.62-.38*n.z))*uSang;
  if(uDem>0.){vec4 k=texture(uKhoi,(vW+n*.15-uK0)/(uK1-uK0));L=L*mix(vec3(1.),vec3(.55,.75,1.25),uDem)+k.rgb*mix(1.,.42+.75*max(n.z,0.),clamp(k.a/(dot(k.rgb,vec3(.333))+1e-4),0.,1.))*uDem;}
  nang*=uSang;return L;
}
`;
const CHINH = DAU + CHUNG + SANG + `uniform float uCat;
float bam(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gon(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bam(i),bam(i+vec2(1,0)),f.x),mix(bam(i+vec2(0,1)),bam(i+vec2(1,1)),f.x),f.y);}
float mach(vec2 u,vec2 s,float w){vec2 f=fwidth(u),g=abs(fract(u/s-.5)-.5)*s,l=1.-smoothstep(vec2(w*.5),vec2(w*.5)+f*1.2,g);l*=1.-smoothstep(s*.18,s*.5,f);return max(l.x,l.y);}
vec3 hoa(vec3 c,vec3 n){
  int k=int(vTc.a*255.+.5);if(k==0)return c;
  vec3 a=abs(n);vec2 u=a.z>.7?vP.xy:a.x>a.y?vP.yz:vP.xz;
  if(k==1){float h=floor(u.y/.065);vec2 v=vec2(u.x+mod(h,2.)*.11,u.y);float id=bam(vec2(floor(v.x/.22),h));return mix(c*(.82+.36*id),vec3(.36,.34,.30),mach(v,vec2(.22,.065),.011));}
  if(k==2)return c*(1.-.42*mach(u-vec2(.22,.12),vec2(.6,1.2),.003))*(.95+.1*gon(u*3.));
  if(k==3)return c*(1.-.42*mach(u,vec2(.6),.003));
  if(k==4)return c*(1.-.40*mach(u,vec2(.6,.3),.003))*(.86+.28*gon(u*vec2(5.,9.)));
  if(k==5)return c*(1.+.9*mach(u,vec2(.05),.003));
  if(k==6)return c*(.91+.10*gon(u*2.3)+.08*gon(u*19.));
  if(k==7)return c*(.70+.30*gon(u*7.)+.30*gon(u*41.));
  if(k==8)return c*(.80+.24*gon(u*vec2(38.,2.6))+.16*gon(u*vec2(5.,.8)));
  return c;
}
void main(){
  cat();
  vec3 V=normalize(uMat-vW);
  if(uCat>.5&&!gl_FrontFacing){ra=vec4(vec3(.055,.048,.042)+vChon*vec3(.5,.12,.0),1.);return;}
  vec3 n=normalize(vN);if(dot(n,V)<0.)n=-n;
  vec3 c=hoa(vMau.rgb,n);
  if(vTat>.3&&vTat<.8){float s=gon(vP.xy*2.7+vP.z*3.1);ra=vec4(mix(vec3(.05,.16,.36),vec3(.55,.74,.92),s)*(.55+.5*uDem),1.);return;}
  if(vTc.b>.5&&vTat>.8)c=vec3(.42,.41,.39)*(.6+.4*dot(c,vec3(.33)));
  else if(vTc.b>.5){ra=vec4(mix(mix(c*1.5+.12,c*2.4,uDem),vec3(1.,.35,.05),vChon*.6),1.);return;}
  float nang;vec3 L=anhSang(n,nang);
  float r=max(vTc.r,.09),kl=vTc.g,nv=max(dot(n,V),.001);
  vec3 F0=mix(vec3(.04),c,kl),F=F0+(1.-F0)*pow(1.-nv,5.)*(1.-r)*.9;
  vec3 H=normalize(V+uNang),R=reflect(-V,n);float nh=max(dot(n,H),0.),a2=r*r*r*r,d=nh*nh*(a2-1.)+1.;
  vec3 mt=mix(cDat*1.1,cTroi*1.55,smoothstep(-.3,.45,R.z))*(.72+.5*smoothstep(-.2,.9,sin(atan(R.y,R.x)*2.+.6)))*uSang;
  float che=clamp(dot(L,vec3(.36)),0.,1.);
  vec3 bongLoang=mt*F*(1.-.75*r)*(.35+.65*che)+F0*min(a2/(3.14*d*d),12.)*.25*nang*cNang;
  vec3 o=c*(1.-kl*.92)*L+bongLoang;
  o=mix(o,vec3(1.,.36,.05)*(.30+.75*dot(L,vec3(.4))),vChon*.82);
  float al=vMau.a<.95?clamp(vMau.a*.75+dot(F,vec3(.33))*.9+vChon*.4,0.,1.):1.;
  ra=vec4(o*al,al);
}`;
const MO_NHAT = DAU + CHUNG + `uniform vec4 uTo;void main(){cat();float f=1.-abs(dot(normalize(vN),normalize(uMat-vW)));float a=uTo.a*(.45+1.9*f*f*f);
  vec3 c=mix(uTo.rgb,vec3(1.,.36,.05),vChon);a=mix(a,.4,vChon);ra=vec4(c*a,a);}`;
const NET = DAU + CHUNG + `uniform vec4 uTo;void main(){cat();ra=vec4(uTo.rgb*uTo.a,uTo.a);}`;
const BONG = DAU + CHUNG + `void main(){cat();ra=vec4(1.);}`;
const DAT_D = DAU + `uniform mat4 uVP;uniform vec4 uDat;out vec3 vW;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vW=vec3(uDat.xy+p*uDat.w,uDat.z);gl_Position=uVP*vec4(vW,1.);}`;
const DAT = DAU + `in vec3 vW;out vec4 ra;uniform vec4 uDat;uniform vec3 uNen;` + SANG + `void main(){
  float s;vec3 n=vec3(0.,0.,1.),L=anhSang(n,s),day=(cNang*uNang.z+cTroi*(uTich>.5?2.*max(uTroi.z,0.):.88)+cDat*.24)*uSang*mix(vec3(1.),vec3(.55,.75,1.25),uDem);
  vec3 tb=(cNang*uNang.z+cTroi*(uTich>.5?1.:.88)+cDat*.24)*uSang;
  float f=1.-smoothstep(.30,.96,length(vW.xy-uDat.xy)/uDat.w);
  ra=vec4(max((day-L)/tb,-9.)*f,1.);}`;
const PHU_D = DAU + `out vec2 vU;void main(){vec2 p=vec2(gl_VertexID<<1&2,gl_VertexID&2);vU=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const TRON = DAU + `in vec2 vU;out vec4 ra;uniform sampler2D uA;uniform float uK;void main(){ra=vec4(texture(uA,vU).rgb,uK);}`;
const HIEN = DAU + `in vec2 vU;out vec4 ra;uniform sampler2D uA,uB;uniform float uK,uTiLe;
vec3 diu(vec3 x){vec3 y=.62+.38*(1.-exp(-(x-.62)/.38));return mix(x,y,step(.62,x));}
void main(){vec3 c=mix(texture(uA,vU*uTiLe).rgb,texture(uB,vU).rgb,uK);
  c=pow(max(diu(c),0.),vec3(1./2.2));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;ra=vec4(c,1.);}`;

const KHONG_CAT = [0, 0, 0, 1], KHONG_BO = [[1e4, 1e4, 1e4], [-1e4, -1e4, -1e4]];

/* ---------- Máy vẽ ---------- */
class MayVe {
  constructor(bang) {
    this.bang = bang;
    this.phan = {};
    this.nen = [.62, .59, .535];           // màu nền (tuyến tính)
    this.datTam = null;                    // mặt sân giả: null = không vẽ
    this.sang = 1; this.dem = 0;           // độ sáng trời; dem = 1 thì đèn trong nhà chiếu theo khối sáng
    this.phu = null; this.luonVe = false;  // lớp phủ chuyển động (dòng điện, dòng nước)
    this.cam = { tam: [4, 7, 1.5], quay: .6, nghieng: .5, xa: 28, goc: 30 * RAD };
    this.vung = [0, 0, 0, 0];              // phần màn hình bị bảng che: trái, trên, phải, dưới (px)
    this.nang = chuan([.62, -.58, .92]);
    this.mau = 0; this.toiDa = 56; this.doi = true; this.tiLe = 1; this.cham = 0;
    this.truocVe = null; this.sauVe = null; this.khiBam = null; this.matNhin = [0, 0, 0];
    const gl = this.gl = bang.getContext("webgl2", { antialias: false, alpha: false, depth: false, powerPreference: "high-performance" });
    if (!gl) throw Error("khong-webgl2");
    this._dung();
    bang.addEventListener("webglcontextlost", e => { e.preventDefault(); this.mat = true; });
    bang.addEventListener("webglcontextrestored", () => { this.mat = false; this._dung(); for (const p of Object.values(this.phan)) this._dayLen(p); this._co(); this.can(); });
    new ResizeObserver(() => { this._co(); this.can(); }).observe(bang);
    this._co();
    this._dieuKhien();
  }

  _dung() {
    const gl = this.gl;
    this.nua = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
    gl.getExtension("OES_texture_float_linear");
    this.dang = this.nua ? gl.RGBA16F : gl.RGBA8;
    const sm = gl.getInternalformatParameter(gl.RENDERBUFFER, this.dang, gl.SAMPLES);
    this.soMau = sm && sm.length ? Math.min(4, sm[0]) : 0;
    const lam = (d, m) => {
      const c = gl.createProgram();
      for (const [k, s] of [[gl.VERTEX_SHADER, d], [gl.FRAGMENT_SHADER, m]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(c, x); c["l" + k] = x; }
      gl.linkProgram(c);
      if (!gl.getProgramParameter(c, gl.LINK_STATUS)) throw Error("shader: " + gl.getProgramInfoLog(c) + gl.getShaderInfoLog(c["l" + gl.VERTEX_SHADER]) + gl.getShaderInfoLog(c["l" + gl.FRAGMENT_SHADER]));
      const u = {};
      for (let i = gl.getProgramParameter(c, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(c, i).name; u[n] = gl.getUniformLocation(c, n); }
      return { c, u };
    };
    this.ct = { chinh: lam(DINH, CHINH), mo: lam(DINH, MO_NHAT), net: lam(DINH, NET), bong: lam(DINH, BONG), dat: lam(DAT_D, DAT), tron: lam(PHU_D, TRON), hien: lam(PHU_D, HIEN) };
    this.vaoRong = gl.createVertexArray();
    this.coBong = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    this.kb = [0, 1].map(() => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.coBong, this.coBong);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
      gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      return { t, f, m: new Float32Array(16) };
    });
    this.bo = null;
    this.khoi = null; this.khoiTrong = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, this.khoiTrong); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, 1, 1, 1); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.saoSau = this._thuSao();
    if (this.khiDung) this.khiDung();
  }

  /* Máy này có chép được độ sâu từ khung nhiều mẫu ra ảnh không. Không được thì vẽ lại độ sâu riêng */
  _thuSao() {
    const gl = this.gl, sau = this._anhSau(4, 4), f = gl.createFramebuffer(), b = [[gl.COLOR_ATTACHMENT0, this.dang], [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24]].map(([c, d]) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.soMau, d, 4, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, c, gl.RENDERBUFFER, r); return r; });
    while (gl.getError());
    gl.viewport(0, 0, 4, 4); gl.depthMask(true); gl.clearDepth(.25); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.clearDepth(1);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, sau.f); gl.blitFramebuffer(0, 0, 4, 4, 0, 0, 4, 4, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    let duoc = !gl.getError();
    if (duoc) {
      const t = gl.createTexture(), g = gl.createFramebuffer(), p = new Uint8Array(4), c = this.ct.tron;
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1, 1); gl.bindFramebuffer(gl.FRAMEBUFFER, g); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.viewport(0, 0, 1, 1); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(c.c); gl.uniform1f(c.u.uK, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sau.t); gl.uniform1i(c.u.uA, 0);
      gl.bindVertexArray(this.vaoRong); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); duoc = !gl.getError() && Math.abs(p[0] - 64) < 6;
      gl.deleteTexture(t); gl.deleteFramebuffer(g);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); b.forEach(r => gl.deleteRenderbuffer(r)); gl.deleteTexture(sau.t); gl.deleteFramebuffer(sau.f);
    return duoc;
  }
  _anhSau(w, h) {
    const gl = this.gl, t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    return { t, f };
  }

  _co() {
    const r = this.bang.getBoundingClientRect(), dt = r.width * r.height;
    if (!dt) return;
    const k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / dt)), w = Math.max(1, Math.round(r.width * k)), h = Math.max(1, Math.round(r.height * k));
    this.rong = r.width; this.cao = r.height;
    if (this.bo && this.bo.w === w && this.bo.h === h) return;
    const gl = this.gl;
    if (this.bo) { this.bo.xoa.forEach(([a, b]) => gl[a](b)); }
    this.bang.width = w; this.bang.height = h;
    const xoa = [], anh = () => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, this.dang, w, h);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      xoa.push(["deleteTexture", t], ["deleteFramebuffer", f]);
      return { t, f };
    };
    const f = gl.createFramebuffer(), kho = [[gl.COLOR_ATTACHMENT0, this.dang], [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24]].map(([cho, dang]) => {
      const b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.soMau, dang, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, cho, gl.RENDERBUFFER, b); return b;
    });
    xoa.push(["deleteFramebuffer", f], ...kho.map(b => ["deleteRenderbuffer", b]));
    this.bo = { w, h, f, nhanh: anh(), tung: anh(), don: anh(), sau: this._anhSau(w, h), xoa };
    xoa.push(["deleteTexture", this.bo.sau.t], ["deleteFramebuffer", this.bo.sau.f]);
  }

  /* d: kết quả docMoHinh; canh: hàm chọn món được kẻ nét */
  them(ma, d, canh) {
    d.ma = ma; d.net = tinhCanh(d, canh || (() => false));
    d.trang = new Uint8Array(d.mon.length); d.lech = [0, 0, 0]; d.hop0 = [-1e3, -1e3, -1e3]; d.hop1 = [1e3, 1e3, 1e3]; d.matCat = false;
    d.anhMon = new Uint8Array(1024 * 2 * 4);
    this.phan[ma] = d;
    this._dayLen(d);
    return d;
  }

  _dayLen(d) {
    const gl = this.gl, vb = gl.createBuffer();
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, d.dem, gl.STATIC_DRAW);
    d.vao = [d.chi[0], d.chi[1], d.net].map(c => {
      const v = gl.createVertexArray(); gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.enableVertexAttribArray(0); gl.vertexAttribIPointer(0, 4, gl.UNSIGNED_SHORT, 12, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribIPointer(1, 4, gl.UNSIGNED_BYTE, 12, 8);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, c, gl.STATIC_DRAW);
      return v;
    });
    gl.bindVertexArray(null);
    const o = new Uint8Array(256 * 2 * 4), s = x => Math.round(255 * Math.pow(kep(x, 0, 1), 1 / 2.2));
    d.vl.forEach((v, i) => { o.set([s(v[1]), s(v[2]), s(v[3]), Math.round(v[6] * 255)], i * 4); o.set([Math.round(kep(v[4], 0, 1) * 255), Math.round(kep(v[5], 0, 1) * 255), v[7] ? 255 : 0, MayVe.hoaVan(v[0])], 1024 + i * 4); });
    const tao = (w, du) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, du); for (const a of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, a, gl.NEAREST); return t; };
    d.tVL = tao(256, o); d.tMon = tao(1024, d.anhMon);
    this.gomDoan(d);
  }

  static hoaVan(t) {
    return /^Gạch xây/.test(t) ? 1 : /600x1200/.test(t) ? 2 : /600x600/.test(t) ? 3 : /300x600/.test(t) ? 4 : /50x50/.test(t) ? 5 : /^(BT |Nền bê tông|Vi xi măng|Trần xám)/.test(t) ? 6 : /[Cc]ỏ|Đất/.test(t) ? 7 : /[Gg]ỗ|Sồi|[Óó]c chó/.test(t) ? 8 : 0;
  }

  /* Gộp các món cùng trạng thái đứng cạnh nhau thành từng đoạn để vẽ nhanh. Trạng thái: 0 ẩn, 1 mờ, 2 rõ */
  gomDoan(d) {
    const gom = (khoa, dung) => { const r = []; for (const m of d.mon) { const [a, n] = m[khoa]; if (!n || !dung(d.trang[m.i], m)) continue; const c = r[r.length - 1]; if (c && c[0] + c[1] === a) c[1] += n; else r.push([a, n]); } return r; };
    d.doan = {
      ro: gom("mo", t => t === 2), kinh: gom("kinh", t => t === 2), mo: gom("mo", t => t === 1), moKinh: gom("kinh", t => t === 1),
      netRo: gom("canh", t => t === 2), netMo: gom("canh", t => t === 1),
      chon: gom("mo", (t, m) => t && d.anhMon[4096 + m.i * 4]), chonKinh: gom("kinh", (t, m) => t && d.anhMon[4096 + m.i * 4]),
    };
    d.bao = gopHop(d.mon.filter(m => d.trang[m.i] === 2).map(m => m.hop));
  }
  datTrang(ma, ham) { const d = this.phan[ma]; if (!d) return; let k = false; for (const m of d.mon) { const t = ham(m); if (d.trang[m.i] !== t) { d.trang[m.i] = t; k = true; } } if (k) { this.gomDoan(d); this.can(true); } }
  datMau(ma, ham) { const d = this.phan[ma]; if (!d) return; for (const m of d.mon) { const c = ham(m); d.anhMon.set(c ? [c >> 16, c >> 8 & 255, c & 255, 255] : [0, 0, 0, 0], m.i * 4); } this._dayMon(d); }
  /* day: ham tra ve [ban kinh that (m), do day toi thieu (px)] cho ong, day, cot thep */
  datDay(ma, ham) { const d = this.phan[ma]; if (!d) return; for (const m of d.mon) { const r = ham(m); d.anhMon[4096 + m.i * 4 + 1] = r ? Math.max(1, Math.round(r[0] * 1000)) : 0; d.anhMon[4096 + m.i * 4 + 2] = r ? Math.round(r[1] / 3 * 255) : 0; } this._dayMon(d); }
  /* đèn: 0 sáng như vật liệu, 255 tắt, 128 màn hình đang chạy */
  datTat(ma, ham) { const d = this.phan[ma]; if (!d) return; let k = false; for (const m of d.mon) { const v = ham(m), o = 4096 + m.i * 4 + 3; if (d.anhMon[o] !== v) { d.anhMon[o] = v; k = true; } } if (k) this._dayMon(d); }
  datChon(ds) { for (const d of Object.values(this.phan)) { let k = false; for (const m of d.mon) { const v = ds.includes(m) ? 255 : 0; if (d.anhMon[4096 + m.i * 4] !== v) { d.anhMon[4096 + m.i * 4] = v; k = true; } } if (k) { this._dayMon(d); this.gomDoan(d); } } }
  _dayMon(d) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, d.tMon); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, 2, gl.RGBA, gl.UNSIGNED_BYTE, d.anhMon); this.can(); }

  /* ---------- Camera ---------- */
  truc(c = this.cam) {
    const sq = Math.sin(c.quay), cq = Math.cos(c.quay), sn = Math.sin(c.nghieng), cn = Math.cos(c.nghieng);
    const sau = [sq * cn, -cq * cn, sn];
    return { sau, phai: [cq, sq, 0], len: [-sq * sn, cq * sn, cn], mat: cong(c.tam, sau, c.xa) };
  }
  _maTran(rx = 0, ry = 0) {
    const c = this.cam, t = this.truc(), f = 1 / Math.tan(c.goc / 2), a = this.rong / this.cao, n = Math.max(.04, c.xa - 45, c.xa * .01), x = c.xa + 90;
    const [T, L, P, D] = this.vung, sx = (T - P) / this.rong, sy = (D - L) / this.cao;
    return { t, n, x, vp: nhan([f / a, 0, 0, 0, 0, f, 0, 0, -(sx + rx), -(sy + ry), (x + n) / (n - x), -1, 0, 0, 2 * x * n / (n - x), 0], nhinTu(t.mat, t.phai, t.len, t.sau)) };
  }
  chieu(p) { const m = this.vpHien || this._maTran().vp, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 + .5) * this.rong, (.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5) * this.cao, w > 0]; }
  tia(x, y) {
    const c = this.cam, t = this.truc(), [T, L, P, D] = this.vung, k = Math.tan(c.goc / 2);
    const u = ((x / this.rong * 2 - 1) - (T - P) / this.rong) * k * this.rong / this.cao, v = ((1 - y / this.cao * 2) - (D - L) / this.cao) * k;
    return { goc: t.mat, huong: chuan(cong(cong([-t.sau[0], -t.sau[1], -t.sau[2]], t.phai, u), t.len, v)) };
  }
  /* Tìm vị trí camera để hộp h nằm gọn trong phần màn hình còn trống */
  khung(h, quay, nghieng, goc = 30 * RAD, day = .9) {
    const ds = Array.isArray(h[0]) ? h : [h], b0 = gopHop(ds), g = ds.flatMap(hop8);
    const [T, L, P, D] = this.vung, c = { quay, nghieng, goc, tam: [0, 1, 2].map(k => (b0[k] + b0[k + 3]) / 2), xa: 1 }, t = this.truc(c), max = f => g.reduce((r, p) => Math.max(r, f(p)), -1e9);
    const ky = Math.tan(goc / 2), kx = ky * this.rong / this.cao, fx = Math.max(.2, 1 - (T + P) / this.rong) * day, fy = Math.max(.2, 1 - (L + D) / this.cao) * day;
    for (let i = 0; i < 10; i++) {
      c.xa = Math.max(max(p => { const q = tru(p, c.tam), z = tichVo(q, t.sau); return z + Math.max(Math.abs(tichVo(q, t.phai)) / (kx * fx), Math.abs(tichVo(q, t.len)) / (ky * fy)); }), .6);
      if (i === 9) break;
      const ch = (p, v) => { const q = tru(p, c.tam); return tichVo(q, v) / (c.xa - tichVo(q, t.sau)); };
      const dx = (max(p => ch(p, t.phai)) - max(p => -ch(p, t.phai))) / 2, dy = (max(p => ch(p, t.len)) - max(p => -ch(p, t.len))) / 2;
      c.tam = cong(cong(c.tam, t.phai, dx * c.xa), t.len, dy * c.xa);
    }
    return c;
  }
  bay(toi, ms = 700, lech) {
    const a = { ...this.cam, tam: this.cam.tam.slice() }, b = { ...a, ...toi };
    b.quay = a.quay + Math.atan2(Math.sin(b.quay - a.quay), Math.cos(b.quay - a.quay));
    const la = {}; if (lech) for (const m in this.phan) la[m] = [this.phan[m].lech[2], lech[m] || 0];
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) ms = 0;
    this.chay = { a, b, la, t0: 0, ms, ka: Math.log(a.xa * Math.tan(a.goc / 2)), kb: Math.log(b.xa * Math.tan(b.goc / 2)) };
    this.can();
  }
  _chayTiep(t) {
    const c = this.chay; if (!c) return;
    if (!c.t0) c.t0 = t;
    let k = c.ms ? kep((t - c.t0) / c.ms, 0, 1) : 1; const het = k >= 1;
    k = k < .5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2;
    const tr = (x, y) => x + (y - x) * k, m = this.cam;
    m.tam = [0, 1, 2].map(i => tr(c.a.tam[i], c.b.tam[i])); m.quay = tr(c.a.quay, c.b.quay); m.nghieng = tr(c.a.nghieng, c.b.nghieng); m.goc = tr(c.a.goc, c.b.goc);
    m.xa = Math.exp(tr(c.ka, c.kb)) / Math.tan(m.goc / 2);
    for (const i in c.la) if (this.phan[i]) this.phan[i].lech[2] = tr(...c.la[i]);
    if (Object.keys(c.la).length) this.doiBong = true;
    if (het) this.chay = null;
    this.doi = true;
  }

  /* ---------- Vẽ ---------- */
  can(bong) { this.doi = true; if (bong) this.doiBong = true; if (!this.hen) this.hen = requestAnimationFrame(t => this._khung(t)); }
  _khung(t) {
    this.hen = 0;
    if (this.mat || !this.bo || document.hidden && !this.epVe) return;
    const cach = t - (this.lanTruoc || t); this.lanTruoc = t;
    this._chayTiep(t);
    if (this.doi) {
      this.doi = false; this.mau = 0;
      if (this.keoDang && cach > 0 && cach < 400) { this.cham = this.cham * .8 + cach * .2; if (this.cham > 42 && this.tiLe > .5) { this.tiLe = Math.max(.5, this.tiLe - .17); this.cham = 24; } }
      if (this.truocVe) this.truocVe(this);
      this._veNhanh();
      if (this.sauVe) this.sauVe(this);
      this.hen = requestAnimationFrame(u => this._khung(u));
      return;
    }
    if (this.keoDang) { this.lanTruoc = 0; if (this.luonVe) this._phuTiep(t); return; }
    if (this.nua && this.mau < this.toiDa && !(this.luonVe && this.mau > 1 && t - (this.lanTich || 0) < 22)) {
      this.lanTich = t;
      if (cach > 140 && this.mau > 2 && cach < 3000) this.toiDa = Math.min(this.toiDa, 16);
      this._veTich(this.mau++);
      this._hien(kep((this.mau - 3) / 9, 0, 1));
      this.hen = requestAnimationFrame(u => this._khung(u));
    } else if (this.luonVe) this._phuTiep(t);
  }
  /* Hình nhà đứng yên thì giữ nguyên, chỉ vẽ lại lớp chuyển động, khoảng 30 lần mỗi giây */
  _phuTiep(t) { if (this.phuYen) return; if (t - (this.lanPhu || 0) > 28) { this.lanPhu = t; this._hien(this.kHien || 0); } this.hen = requestAnimationFrame(u => this._khung(u)); }

  _bong(k, huong) {
    const gl = this.gl, b = this.kb[k], gh = [];
    for (const d of Object.values(this.phan)) if (d.bao && (d.doan.ro.length)) {
      const h = d.bao.map((x, i) => (i < 3 ? Math.max(x, d.hop0[i]) : Math.min(x, d.hop1[i - 3])) + d.lech[i % 3]);
      gh.push(...hop8(h));
    }
    if (!gh.length) gh.push([0, 0, 0], [1, 1, 1]);
    const len0 = Math.abs(huong[2]) > .95 ? [0, 1, 0] : [0, 0, 1], phai = chuan(tichCo(len0, huong)), len = tichCo(huong, phai);
    const lay = v => { let a = 1e9, z = -1e9; for (const p of gh) { const x = tichVo(p, v); a = Math.min(a, x); z = Math.max(z, x); } return [a - .05, z + .05]; };
    const [x0, x1] = lay(phai), [y0, y1] = lay(len), [z0, z1] = lay(huong);
    const P = [2 / (x1 - x0), 0, 0, 0, 0, 2 / (y1 - y0), 0, 0, 0, 0, -2 / (z1 - z0), 0, -(x1 + x0) / (x1 - x0), -(y1 + y0) / (y1 - y0), (z1 + z0) / (z1 - z0), 1];
    b.m = nhan(P, nhinTu([0, 0, 0], phai, len, huong));
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, this.coBong, this.coBong);
    gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    this._ve(this.ct.bong, b.m, "ro", 0, gl.TRIANGLES);
    gl.disable(gl.POLYGON_OFFSET_FILL);
  }

  _ve(ct, vp, doan, vao, kieu, dat) {
    const gl = this.gl, u = ct.u;
    gl.useProgram(ct.c); gl.uniformMatrix4fv(u.uVP, false, vp);
    gl.uniform3fv(u.uMatD, this.matNhin); gl.uniform1f(u.uPx, ct === this.ct.bong ? 0 : 2 * Math.tan(this.cam.goc / 2) / this.cao);
    if (dat) dat(u);
    for (const d of Object.values(this.phan)) {
      const ds = d.doan[doan]; if (!ds.length) continue;
      gl.uniform3fv(u.uLo, d.lo); gl.uniform3fv(u.uLech, d.lech); gl.uniform1f(u.uBuoc, d.buoc);
      gl.uniform3fv(u.uHop0, d.hop0); gl.uniform3fv(u.uHop1, d.hop1);
      gl.uniform4fv(u.uP0, d.phang && d.phang[0] || KHONG_CAT); gl.uniform4fv(u.uP1, d.phang && d.phang[1] || KHONG_CAT);
      const bo = d.bo || KHONG_BO; gl.uniform3fv(u.uBo0, bo[0]); gl.uniform3fv(u.uBo1, bo[1]);
      if (u.uCat) gl.uniform1f(u.uCat, d.matCat ? 1 : 0);
      if (u.uVL) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, d.tVL); gl.uniform1i(u.uVL, 0); }
      if (u.uMon) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, d.tMon); gl.uniform1i(u.uMon, 1); }
      gl.bindVertexArray(d.vao[vao]);
      for (const [a, n] of ds) gl.drawElements(kieu, n, gl.UNSIGNED_INT, a * 4);
    }
    gl.bindVertexArray(null);
  }

  _canh(mt, tich, nang, troi, tiLe = 1) {
    const gl = this.gl, b = this.bo, w = Math.round(b.w * tiLe), h = Math.round(b.h * tiLe), { vp, t } = mt;
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, w, h);
    gl.depthMask(true); gl.clearColor(...this.nen, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    const sang = u => {
      gl.uniform3fv(u.uMat, t.mat); gl.uniform3fv(u.uNang, nang); gl.uniform3fv(u.uTroi, troi); gl.uniform1f(u.uTich, tich ? 1 : 0);
      gl.uniformMatrix4fv(u.uBN, false, this.kb[0].m); gl.uniformMatrix4fv(u.uBT, false, this.kb[1].m);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.kb[0].t); gl.uniform1i(u.uKN, 2);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.kb[1].t); gl.uniform1i(u.uKT, 3);
      const k = this.dem ? this.khoi : null; gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_3D, k ? k.t : this.khoiTrong); gl.uniform1i(u.uKhoi, 4);
      gl.uniform1f(u.uSang, this.sang); gl.uniform1f(u.uDem, k ? this.dem : 0); gl.uniform3fv(u.uK0, k ? k.lo : [0, 0, 0]); gl.uniform3fv(u.uK1, k ? k.hi : [1, 1, 1]);
    };
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    this._ve(this.ct.chinh, vp, "ro", 0, gl.TRIANGLES, sang);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.enable(gl.BLEND); gl.depthMask(false);
    if (this.datTam && t.mat[2] > this.datTam[2]) {
      // mặt sân giả chỉ làm tối nền đi ở chỗ có bóng
      const c = this.ct.dat, u = c.u; gl.useProgram(c.c); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform4fv(u.uDat, this.datTam); sang(u);
      gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT); gl.blendColor(...this.nen, 1); gl.blendFuncSeparate(gl.CONSTANT_COLOR, gl.ONE, gl.ZERO, gl.ONE);
      gl.bindVertexArray(this.vaoRong); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendEquation(gl.FUNC_ADD);
    }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const toi = this.nen[1] < .2, to = (c, a) => u => { gl.uniform4f(u.uTo, ...c, a); gl.uniform3fv(u.uMat, t.mat); };
    this._ve(this.ct.net, vp, "netRo", 2, gl.LINES, to([.03, .027, .024], this.dem ? .25 : .5));
    this._ve(this.ct.mo, vp, "mo", 0, gl.TRIANGLES, to(...(toi ? [[.5, .53, .56], .05] : [[.16, .15, .135], .055])));
    this._ve(this.ct.mo, vp, "moKinh", 1, gl.TRIANGLES, to(...(toi ? [[.4, .6, .66], .05] : [[.2, .3, .33], .05])));
    this._ve(this.ct.net, vp, "netMo", 2, gl.LINES, to(...(toi ? [[.62, .65, .68], .2] : [[.07, .064, .056], .27])));
    this._ve(this.ct.chinh, vp, "kinh", 1, gl.TRIANGLES, sang);
    gl.depthFunc(gl.GREATER);
    this._ve(this.ct.net, vp, "chon", 0, gl.TRIANGLES, to([1, .36, .05], .38));
    this._ve(this.ct.net, vp, "chonKinh", 1, gl.TRIANGLES, to([1, .36, .05], .2));
    gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
    return [w, h];
  }

  _chep(dich, w, h, sau) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.bo.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dich.f);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    if (sau && this.saoSau) { gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.bo.sau.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); }
  }

  _veNhanh() {
    if (this.doiBong !== false) { this._bong(0, this.nang); this.doiBong = false; }
    const mt = this._maTran(); this.vpHien = mt.vp; this.matNhin = mt.t.mat;
    const tl = this.keoDang || this.chay ? this.tiLe : 1;
    this._chep(this.bo.nhanh, ...this._canh(mt, false, this.nang, [0, 0, 1], tl), this.luonVe);
    this.tlNhanh = tl; this.gx = [mt.n, mt.x];
    if (this.luonVe && !this.saoSau) { const g = this.gl, b = this.bo; g.bindFramebuffer(g.FRAMEBUFFER, b.sau.f); g.viewport(0, 0, Math.round(b.w * tl), Math.round(b.h * tl)); g.depthMask(true); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND); g.clear(g.DEPTH_BUFFER_BIT); this._ve(this.ct.bong, mt.vp, "ro", 0, g.TRIANGLES); }
    this._hien(0);
  }

  /* Đứng yên thì cộng dồn nhiều lượt, mỗi lượt đổi hướng nắng và trời một chút, cho bóng mềm và nét mịn */
  _veTich(i) {
    const gl = this.gl, r = (k, a) => (.5 + a * (k + 1)) % 1, a = r(i, .7548776662), b = r(i, .5698402910), z = .06 + .94 * a, s = Math.sqrt(1 - z * z);
    const troi = [s * Math.cos(6.2832 * b), s * Math.sin(6.2832 * b), z], e = r(i, .8191725134), f = r(i, .6710436067), k = .028 * Math.sqrt(e);
    const nang = chuan(cong(cong(this.nang, chuan([this.nang[1], -this.nang[0], 0]), k * Math.cos(6.2832 * f)), [0, 0, 1], k * Math.sin(6.2832 * f)));
    this._bong(0, nang); this._bong(1, troi); this.doiBong = true;
    const mt = this._maTran((r(i, .6180339887) - .5) * 2 / this.bo.w, (r(i, .7320508075) - .5) * 2 / this.bo.h);
    this._chep(this.bo.tung, ...this._canh(mt, true, nang, troi));
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bo.don.f); gl.viewport(0, 0, this.bo.w, this.bo.h);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const c = this.ct.tron; gl.useProgram(c.c); gl.uniform1f(c.u.uK, 1 / (i + 1)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.bo.tung.t); gl.uniform1i(c.u.uA, 0);
    gl.bindVertexArray(this.vaoRong); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
  }

  _hien(k) {
    const gl = this.gl, c = this.ct.hien; this.kHien = k;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.bo.w, this.bo.h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.useProgram(c.c); gl.uniform1f(c.u.uK, k); gl.uniform1f(c.u.uTiLe, this.tlNhanh || 1);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.bo.nhanh.t); gl.uniform1i(c.u.uA, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, (k ? this.bo.don : this.bo.nhanh).t); gl.uniform1i(c.u.uB, 1);
    gl.bindVertexArray(this.vaoRong); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (this.luonVe && this.phu) this.phu(this);
  }

  /* ---------- Dò món dưới ngón tay ---------- */
  do(x, y, uuTien) {
    const thu = (dx, dy, loc) => this._doTia(this.tia(x + dx, y + dy), loc), giua = thu(0, 0);
    if (giua && (!uuTien || uuTien.includes(giua.d.ma))) return giua;
    for (const r of [5, 10]) for (let i = 0; i < 8; i++) { const g = thu(r * Math.cos(i * .7854), r * Math.sin(i * .7854), uuTien); if (g) return g; }
    return giua;
  }
  _doTia({ goc, huong }, loc) {
    let tot = null;
    for (const d of Object.values(this.phan)) {
      if (loc && !loc.includes(d.ma)) continue;
      const O = tru(goc, d.lech), o = [0, 1, 2].map(k => (O[k] - d.lo[k]) / d.buoc), v = huong.map(x => x / d.buoc), p = d.p;
      for (const m of d.mon) {
        if (d.trang[m.i] !== 2) continue;
        let a = 0, b = tot ? tot.t : 1e9;
        for (let k = 0; k < 3 && a <= b; k++) { const n = 1 / (huong[k] || 1e-12); let t0 = (Math.max(m.hop[k], d.hop0[k]) - .001 - O[k]) * n, t1 = (Math.min(m.hop[k + 3], d.hop1[k]) + .001 - O[k]) * n; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); }
        if (a > b) continue;
        for (let l = 0; l < 2; l++) {
          const c = d.chi[l], [s, n] = l ? m.kinh : m.mo;
          for (let i = s; i < s + n; i += 3) {
            const A = c[i] * 6, B = c[i + 1] * 6, C = c[i + 2] * 6, ax = p[A], ay = p[A + 1], az = p[A + 2];
            const e1x = p[B] - ax, e1y = p[B + 1] - ay, e1z = p[B + 2] - az, e2x = p[C] - ax, e2y = p[C + 1] - ay, e2z = p[C + 2] - az;
            const px = v[1] * e2z - v[2] * e2y, py = v[2] * e2x - v[0] * e2z, pz = v[0] * e2y - v[1] * e2x, det = e1x * px + e1y * py + e1z * pz;
            if (det > -1e-9 && det < 1e-9) continue;
            const f = 1 / det, tx = o[0] - ax, ty = o[1] - ay, tz = o[2] - az, u = (tx * px + ty * py + tz * pz) * f;
            if (u < 0 || u > 1) continue;
            const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, w = (v[0] * qx + v[1] * qy + v[2] * qz) * f;
            if (w < 0 || u + w > 1) continue;
            const t = (e2x * qx + e2y * qy + e2z * qz) * f;
            if (t <= .02 || tot && t >= tot.t) continue;
            const q = cong(O, huong, t);
            if (q.some((x, k) => x < d.hop0[k] || x > d.hop1[k]) || d.phang && d.phang.some(h => h && tichVo(h, q) > h[3]) || d.bo && q.every((x, k) => x > d.bo[0][k] && x < d.bo[1][k])) continue;
            tot = { t, d, m, diem: cong(goc, huong, t), tam: [c[i], c[i + 1], c[i + 2]] };
          }
        }
      }
    }
    return tot;
  }
  /* Bắt vào góc gần nhất trong 14 px, để đo cho chuẩn */
  batGoc(g) {
    const d = g.d, s = this.chieu(g.diem); let tot = null, gan = 14;
    for (const i of g.tam) { const q = [0, 1, 2].map(k => d.p[i * 6 + k] * d.buoc + d.lo[k] + d.lech[k]), c = this.chieu(q), r = Math.hypot(c[0] - s[0], c[1] - s[1]); if (r < gan) { gan = r; tot = q; } }
    return tot || g.diem;
  }

  /* ---------- Kéo, chụm, lăn ---------- */
  _dieuKhien() {
    const b = this.bang, tay = new Map(); let cu = null, di = 0;
    const cho = e => { const r = b.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const keoNgang = (dx, dy) => { const c = this.cam, t = this.truc(), k = 2 * c.xa * Math.tan(c.goc / 2) / this.cao; c.tam = cong(cong(c.tam, t.phai, -dx * k), t.len, dy * k); this._giu(); };
    const phong = (k, x, y) => {
      const c = this.cam, moi = kep(c.xa * k, .5 * .27 / Math.tan(c.goc / 2), 75 * .27 / Math.tan(c.goc / 2)), h = 1 - moi / c.xa, t = this.truc();
      const [T, L, P, D] = this.vung, u = ((x / this.rong * 2 - 1) - (T - P) / this.rong) * this.rong / this.cao, v = (1 - y / this.cao * 2) - (D - L) / this.cao, s = c.xa * Math.tan(c.goc / 2) * h;
      c.tam = cong(cong(c.tam, t.phai, u * s), t.len, v * s); c.xa = moi; this._giu();
    };
    b.addEventListener("contextmenu", e => e.preventDefault());
    b.addEventListener("pointerdown", e => {
      b.setPointerCapture(e.pointerId); tay.set(e.pointerId, cho(e)); this.chay = null; this.keoDang = true; cu = null;
      if (tay.size === 1) { di = 0; this.nutKeo = e.button; } else di = 99;
    });
    b.addEventListener("pointermove", e => {
      if (!tay.has(e.pointerId)) return;
      const p = cho(e), q = tay.get(e.pointerId), dx = p[0] - q[0], dy = p[1] - q[1];
      if (tay.size === 1) {
        di += Math.hypot(dx, dy); tay.set(e.pointerId, p);
        if (di < (e.pointerType === "mouse" ? 3 : 8)) return;
        if (this.nutKeo === 2 || this.nutKeo === 1 || e.shiftKey) keoNgang(dx, dy);
        else { const c = this.cam; if (c.goc < 25 * RAD) { const k = c.xa * Math.tan(c.goc / 2); c.goc = 30 * RAD; c.xa = k / Math.tan(c.goc / 2); } c.quay -= dx * .0065; c.nghieng = kep(c.nghieng + dy * .0065, -1.45, 1.5706); }
      } else {
        tay.set(e.pointerId, p);
        const [a, z] = [...tay.values()], t = [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2, Math.hypot(a[0] - z[0], a[1] - z[1])];
        if (cu) { keoNgang(t[0] - cu[0], t[1] - cu[1]); if (t[2] > 10 && cu[2] > 10) phong(cu[2] / t[2], t[0], t[1]); }
        cu = t;
      }
      this.can();
    });
    const nha = e => {
      if (!tay.has(e.pointerId)) return;
      const p = tay.get(e.pointerId); tay.delete(e.pointerId); cu = null;
      if (tay.size) return;
      this.keoDang = false; this.can();
      if (e.type === "pointerup" && di < (e.pointerType === "mouse" ? 3 : 8) && this.nutKeo === 0 && this.khiBam) this.khiBam(p[0], p[1]);
    };
    b.addEventListener("pointerup", nha); b.addEventListener("pointercancel", nha);
    b.addEventListener("wheel", e => { e.preventDefault(); this.chay = null; const p = cho(e); phong(Math.exp(kep(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * (e.ctrlKey ? .006 : .0013)), p[0], p[1]); this.can(); }, { passive: false });
    b.addEventListener("keydown", e => {
      const c = this.cam, k = { ArrowLeft: () => c.quay -= .12, ArrowRight: () => c.quay += .12, ArrowUp: () => c.nghieng = Math.min(1.5706, c.nghieng + .1), ArrowDown: () => c.nghieng = Math.max(-1.45, c.nghieng - .1), "+": () => phong(.87, this.rong / 2, this.cao / 2), "=": () => phong(.87, this.rong / 2, this.cao / 2), "-": () => phong(1.15, this.rong / 2, this.cao / 2) }[e.key];
      if (k) { e.preventDefault(); this.chay = null; k(); this.can(); }
    });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) this.can(); });
  }
  _giu() { const t = this.cam.tam; t[0] = kep(t[0], -14, 22); t[1] = kep(t[1], -14, 30); t[2] = kep(t[2], -14, 18); }
}
