/* Chạy thử điện nước: dòng chảy, đèn sáng thật, bảng công tắc. Con số lấy từ mo-phong.js, cách vẽ theo van_hanh.py trong "00 Tổng hợp.blend" */
"use strict";
const VH = (() => {
  /* ---------- Hằng số lấy từ bản Blender ---------- */
  const LOP = ["dien", "lanh", "nong", "thai", "roi"];
  const MAU = { dien: [1, .74, .08], lanh: [.10, .45, 1], nong: [1, .20, .10], thai: [.56, .37, .15], roi: [.42, .78, 1] };
  const CO = { dien: [.024, .24, 1.25], lanh: [.026, .16, 1.35], nong: [.024, .16, 1.35], thai: [.046, .24, 1.7], roi: [.010, .07, .9] };   // bán kính (m), khoảng cách (m), bán kính nhỏ nhất trên màn hình (px)
  const CANH = {
    "Buổi tối": { tb: ["kt", "ks", "hi", "dt", "vd", "dtd", "rt", "be", "th", "tu", "hl", "n1", "n3", "dg3", "pc", "r2", "vu", "mx", "tv", "lo", "dk", "bt", "hm", "hc", "ln"], voi: { bep: 1 }, loi: "Đèn phòng khách, bếp, tivi, điều hòa, bếp từ đang chạy, vòi rửa bát đang mở." },
    "Sáng sớm": { tb: ["be", "hl", "dt", "rt", "w1", "w1g", "w1q", "w2", "w2g", "w2q", "am", "bn1", "bn2", "mg", "hc"], voi: { lv1: 1, se2: 2, gi: 1 }, loi: "Hai bình nóng lạnh, ấm điện và máy giặt chạy cùng lúc, có người đang tắm nước ấm." },
    "Đêm sạc xe": { tb: ["d1", "d2", "d3", "ev", "hc", "ln", "vu"], voi: {}, loi: "Ba điều hòa chạy trong lúc sạc VF 7. Bộ sạc tự giảm dòng khi nhà dùng nhiều điện." },
    "Bật tất cả": { tb: "*", voi: "*", loi: "Mọi thứ cùng bật, để xem cầu dao nào nhảy trước." },
  };
  const LUON_BAT = ["mo", "bo", "tl"];
  const PHONG_VH = { "Phòng khách": "phong-khach", "Bếp, bàn ăn": "bep", "Phòng làm việc": "lam-viec", "Ngủ 1": "ngu-1", "Ngủ 2": "ngu-2", "WC chung": "wc-chung", "WC khép kín": "wc-ngu-1", "Hành lang, sân giặt": "hanh-lang", "Hiên, sân": null };
  const HOP_SAN = [0, 0, 0, 8, 6.4, 2.6];
  const tenVN = s => s.replace(/WC khép kín/g, "WC ngủ 1");
  const tongDai = (a, b) => MP.kc(a, b);

  /* Món phát sáng trong mô hình thuộc đèn nào */
  const DEN_MON = [
    [/^LED trần khách|^LED dưới kệ tivi/, "ks"], [/^LED (tủ bếp trên|kệ tủ bếp)|^Đèn LED thanh dưới tủ bếp/, "tu"], [/^Gương LED ngủ 1/, "b1"], [/^Gương LED ngủ 2/, "b2"],
    [/^LED.* (Ngủ|ngủ) 1( |$)|^Tủ đầu giường ngủ 1 - chụp đèn/, "n1"], [/^LED.* (Ngủ|ngủ) 2( |$)/, "n2"], [/^Gương - viền LED|^Đèn gương/, "w2g"], [/^Gương - (vành sáng|nút cảm ứng)|^LED (hộc|gầm|chân tủ|khoang|kệ rửa tay)/, "rt"],
    [/^LED (ban thờ|kệ trang trí)|^Tranh trúc chỉ/, "dt"], [/^Đèn dầu thờ/, "dtd"], [/^LED vách để đồ/, "vd"], [/^LED_mep/, "n3"], [/^(Logo_rong|Den_tuong_chup)/, "dg3"], [/^(Ban_LED|MH_|Mixer_|PC_)/, "pc"],
    [/^Đèn thả/, "th"], [/^Đèn tường sân giặt/, "sg"], [/^Đèn tường mái xe/, "mx"], [/^Đèn (hộp rào|trụ cổng|mái cổng)/i, "vu"], [/^Đèn cây/, "dc"], [/^Mặt sáng /, "-"],
  ];
  const MAN_HINH = [[/^TV - màn hình/, "tv"], [/^(TV|Tivi).*ngủ 1.*màn/i, "p5"], [/^(TV|Tivi).*ngủ 2.*màn/i, "q5"]];

  let n, gl0 = null, G = null, dong = { E: [], n: 0 }, dom = [], nuoc = null, t0 = 0, tHat = 0, nhip = 0, truoc = 0, cho = 0, vet = "", vetDen = "", dangO = false, dungBang = false;
  const S1 = { chay: true, nhanh: 1, xuyen: true, canh: null, mach: 10, moTa: "", the: null, moPhong: "" };
  const kieu = () => (K().ma || "nha");

  function viTriDen(t) {
    const p = t.pts, dai = (k, f) => Array.from({ length: k }, (_, i) => f(i));
    switch (t.id) {
      case "th": return [[2.35, 7.65, 2.07]];
      case "dc": return [[2.56, 2.94, 1.9]];
      case "dt": return [[.30, 3.56, 2.12], [.75, 3.56, 3.15], ...dai(5, k => [.27, 4.35, 1.38 + .4 * k])];
      case "dtd": return [[.41, 3.32, 1.84], [.41, 3.79, 1.84]];
      case "rt": return [[2.86, 9.97, 1.95], [2.26, 9.95, 2.25], [1.92, 10.67, 2.23]];
      case "vd": return [...dai(3, k => [.47, 6.55, 1.65 + .43 * k]), ...dai(2, k => [.96, 6.55, 1.73 + .6 * k])];
      case "tu": return [...dai(3, k => [.506, 6.8 + .2 * k, 1.944]), ...dai(7, k => [.506, 8.2 + .2 * k, 1.944]), ...dai(6, k => [.7 + .3 * k, 9.521, 1.944])];
      case "w2g": return dai(7, k => [7.395 + .07 * (k - 3), 11.756, 2.375]);
      case "sg": return [[4.445, 14.31, 2.45]];
      case "mx": return [[7.40, 6.45, 2.60]];
      case "dg3": return [p[0]];
      case "vu": return p.map(q => [q[0], q[1], .32]);
      default: return p.map(q => [q[0], q[1], q[2] < 3.5 ? 3.4195 : q[2] < 3.59 ? 3.541 : 3.551]);
    }
  }

  /* ---------- Dòng chảy: danh sách [đầu, cuối, quãng đường từ gốc, vận tốc, lớp] ---------- */
  function nuocThai() {
    const f = n.xaNuoc(), r = n.R, vao = {}, E = []; for (const x in r) vao[x] = [];
    const choNoi = (x, p) => { const P = r[x].pts; let s = 0, b = [9, 0]; for (let i = 1; i < P.length; i++) { const u = P[i - 1], v = P[i], [t, d] = MP.tren([p[0], p[1], 0], [u[0], u[1], 0], [v[0], v[1], 0]), L = tongDai(u, v), c = [+d.toFixed(3), s + t * L]; if (c[0] < b[0] || c[0] === b[0] && c[1] < b[1]) b = c; s += L; } return b[1]; };
    for (const i in n.V) { const v = n.V[i]; if (v.t && (v.ket ? n.xa[i] > 0 : n.q[i] > .003)) vao[v.t].push(0); }
    if (n.tran > 0) vao["Ống tràn bồn"].push(0);
    if (n.mua) { vao.R1.push(0); vao.R2.push(0); }
    for (const x of ["D1", "D2", "X7 chậu WC khép kín", "X4b chậu rửa tay", "X8 máy giặt", "X9 chậu giặt", "Ống xả cặn bồn", "Ống tràn bồn", "X2 sân giặt", "X4 thoát sàn WC chung", "X5", "X6", "R1", "X1", "X1b", "D0 thông tắc", "D3", "D4", "D5", "T1", "R2", "T2 ra cống"]) {
      if (!vao[x].length) continue;
      const P = r[x].pts.map(([a, b, c]) => [a, b, c + r[x].dn / 2000]), s0 = Math.min(...vao[x]); let s = 0;
      for (let i = 1; i < P.length; i++) {
        const u = P[i - 1], v = P[i], L = tongDai(u, v), Lh = Math.hypot(u[0] - v[0], u[1] - v[1]), sp = Lh > .02 ? Math.max(.35, MP.Nha.vanToc(Math.max(f[x], .02), MP.DT[r[x].dn], (u[2] - v[2]) / Lh)) : 2;
        if (s + L > s0) { const k = Math.max(0, (s0 - s) / L); E.push([[0, 1, 2].map(q => u[q] + (v[q] - u[q]) * k), v, Math.max(s, s0), Math.min(sp, 2.5), 3]); }
        s += L;
      }
      const y = n.xuoi[x];
      if (y === "BE") vao.T1.push(0); else if (y in vao) vao[y].push(y === "T2 ra cống" ? 0 : choNoi(y, r[x].pts.at(-1)));
    }
    return E;
  }
  function dongChay() {
    const E = [], cap = n.D.CAP, vt = (q, nh) => Math.max(.12, q / 1000 / (Math.PI / 4 * (MP.DI[cap[nh].dn + "," + (cap[nh].hot ? 1 : 0)] / 1000) ** 2));
    if (kieu() !== "dem") {
      if (n.tong && n.I > .02) { let s = 0; n.D.NG.slice(1).forEach((b, i) => { const a = n.D.NG[i]; E.push([a, b, s, 1.2, 0]); s += tongDai(a, b); }); }
      for (const c in n.C) {
        const g = n.G[c], f = new Map();
        for (const i in n.on) if (n.T[i].m === +c) for (const [k] of n.dt[i]) for (const [u, v] of g.duong(k)) f.set(u + "," + v, [u, v]);
        for (const [u, v] of f.values()) E.push([g.N[u], g.N[v], g.d[u], .7 + Math.min(1.8, n.Im[c] / 8), 0]);
      }
      for (const c of n.fW) if (c.q > .002) { const g = n.Wht, nh = g.E[c.e][2]; E.push([g.N[c.u], g.N[c.v], g.d[c.u], nh === "bom" ? .8 : vt(c.q, nh), 1]); }
      for (const c of n.fP) if (c.q > .002) E.push([n.P.N[c.u], n.P.N[c.v], n.P.d[c.u], vt(c.q, n.P.E[c.e][2]), 1]);
      for (const k in n.H) {
        const g = n.H[k][0], f = new Map();
        for (const i in n.V) if (n.qn[i] > .002 && n.noi[i][1] !== null && n.binh(n.V[i]) === k) for (const [u, v, e] of g.duong(n.noi[i][1])) { const o = f.get(e); if (o) o[3] += n.qn[i]; else f.set(e, [u, v, e, n.qn[i]]); }
        for (const [u, v, e, q] of f.values()) E.push([g.N[u], g.N[v], g.d[u], vt(q, g.E[e][2]), 2]);
      }
      E.push(...nuocThai());
    }
    for (const i in n.V) {
      const v = n.V[i];
      if (n.q[i] > .003 && v.roi) {
        const [x, y, z1, z0] = v.roi;
        if (i.startsWith("se")) [[0, 0], ...Array.from({ length: 6 }, (_, q) => [1.5, q * 1.047]), ...Array.from({ length: 10 }, (_, q) => [3, q * .628])].forEach(([a, b], k) => E.push([[x + .035 * a * Math.cos(b), y + .035 * a * Math.sin(b), z1], [x + .042 * a * Math.cos(b), y + .042 * a * Math.sin(b), z0], .013 * k, 2.2, 4]));
        else [-.004, .004, 0].forEach((dx, k) => E.push([[x + dx, y, z1], [x + dx, y, z0], .03 * k, 1.6, 4]));
      }
      if (v.ket && n.xa[i] > 0) { const x = i === "bc1" ? 1.49 : 6.51; for (let k = 0; k < 12; k++) { const a = 6.1 * k / 11; E.push([[x + .11 * Math.cos(a), 10.41 + .13 * Math.sin(a), .80], [x, 10.37, .52], .02 * k, 1, 4]); } }
    }
    if (n.tran > 0) for (const k of [-1, 0, 1]) E.push([[3.46 + .012 * k, 14.33, .44], [3.46 + .012 * k, 14.33, .405], .02 * k, 1.4, 4]);
    if (n.doTran > 0) for (let k = 0; k < 10; k++) for (const y of [9.81, 10.79]) E.push([[3.7 + .1 * k, y, 4.6], [3.7 + .1 * k, y, 3.56], .02 * k, 1.8, 4]);
    return E;
  }

  /* ---------- Vẽ lớp phủ ---------- */
  const DAU_VH = "#version 300 es\nprecision highp float;precision highp int;\n";
  const CHE = `uniform highp sampler2D uSau;uniform vec4 uKhung;uniform vec2 uGX;uniform float uXuyen,uPx;
float che(float w,float them){float z=texture(uSau,gl_FragCoord.xy*uKhung.zw).r*2.-1.;float d=2.*uGX.x*uGX.y/(uGX.y+uGX.x-z*(uGX.y-uGX.x));return mix(1.,uXuyen,smoothstep(.02,.09,w-d-them-uPx*w*4.));}
`;
  const HAT_D = DAU_VH + `layout(location=0) in vec3 aA;layout(location=1) in vec3 aB;layout(location=2) in vec4 aT;
uniform mat4 uVP;uniform vec4 uKhung,uCo[5];uniform vec3 uMau[5];uniform float uT,uTo,uPx;out vec2 vU;out float vW;flat out vec3 vC;flat out float vR;
void main(){
  int l=int(aT.z);vec3 u=aB-aA;float d=length(u);u/=max(d,1e-5);
  float w0=max((uVP*vec4(aA+u*d*.5,1.)).w,.1),k=1.;for(int i=0;i<3;i++)if(uCo[l].y*k<w0*uPx*uCo[l].w)k*=2.;
  float s=uCo[l].y*k,x=mod(aT.y*uT-aT.x,s)+aT.w*s;vec4 p=uVP*vec4(aA+u*x,1.);
  if(x>d||p.w<.06){gl_Position=vec4(2.,2.,2.,1.);return;}
  float r=max(uCo[l].x*(l==4?1.:uTo)/(p.w*uPx),uCo[l].z);
  vec2 g=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vU=g*(r+1.)/r;vR=r;vW=p.w;vC=uMau[l];
  gl_Position=vec4(p.xy+g*(r+1.)*2.*uKhung.xy*p.w,0.,p.w);
}`;
  const HAT_M = DAU_VH + CHE + `in vec2 vU;in float vW;flat in vec3 vC;flat in float vR;out vec4 ra;uniform float uToi;
void main(){float d=length(vU),a=clamp((1.-d)*vR+.5,0.,1.);if(a<=0.)discard;a*=che(vW,.05);
  vec3 c=mix(vC*(uToi>.5?.95:.55),vC,smoothstep(1.,.7,d));c+=.22*smoothstep(.6,0.,length(vU-vec2(-.25,.28)));ra=vec4(min(c,1.)*a,a);}`;
  const NET_D = DAU_VH + `layout(location=0) in vec3 aA;layout(location=1) in vec3 aB;layout(location=2) in vec4 aT;
uniform mat4 uVP;uniform vec4 uKhung;uniform vec3 uMau[5];uniform float uDay;out float vW,vN;flat out vec3 vC;
void main(){vec4 a=uVP*vec4(aA,1.),b=uVP*vec4(aB,1.);int l=int(aT.z);
  if(aT.w>.5||l==4||a.w<.08&&b.w<.08){gl_Position=vec4(2.,2.,2.,1.);return;}
  if(a.w<.08)a=mix(b,a,(b.w-.08)/(b.w-a.w));if(b.w<.08)b=mix(a,b,(a.w-.08)/(a.w-b.w));
  vec2 t=(b.xy/b.w-a.xy/a.w)/uKhung.xy;t=dot(t,t)>1e-6?normalize(t):vec2(1.,0.);vec2 g=vec2(gl_VertexID&1,gl_VertexID>>1);vec4 p=g.x>.5?b:a;
  vN=(g.y*2.-1.)*(uDay+.8);vW=p.w;vC=uMau[l];gl_Position=vec4(p.xy+vec2(-t.y,t.x)*vN*2.*uKhung.xy*p.w,0.,p.w);}`;
  const NET_M = DAU_VH + CHE + `in float vW,vN;flat in vec3 vC;out vec4 ra;uniform float uDay,uToi;void main(){float a=clamp(uDay-abs(vN)+.5,0.,1.)*che(vW,.05)*(uToi>.5?.42:.34);ra=vec4(vC*(uToi>.5?1.:.72)*a,a);}`;
  /* chấm sáng: 0 đèn, 1 đang chạy, 2 bật mà không có điện, 3 vòi đang mở */
  const CHAM_D = DAU_VH + `layout(location=0) in vec3 aA;layout(location=1) in vec2 aK;uniform mat4 uVP;uniform vec4 uKhung;uniform float uPx,uT,uTiLe;out vec2 vU;out float vW;flat out float vR;flat out int vK;
void main(){vec4 p=uVP*vec4(aA,1.);if(p.w<.06){gl_Position=vec4(2.,2.,2.,1.);return;}int k=int(aK.x);
  float r=k==0?clamp(aK.y/(p.w*uPx),6.*uTiLe,90.*uTiLe):clamp(.05/(p.w*uPx),3.*uTiLe,7.*uTiLe)*(k==2?1.15+.25*sin(uT*7.):1.);
  vec2 g=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vU=g*(r+1.5)/r;vR=r;vW=p.w;vK=k;gl_Position=vec4(p.xy+g*(r+1.5)*2.*uKhung.xy*p.w,0.,p.w);}`;
  const CHAM_M = DAU_VH + CHE + `in vec2 vU;in float vW;flat in float vR;flat in int vK;out vec4 ra;uniform float uToi;
void main(){float d=length(vU),c=che(vW,.12);
  if(vK==0){float l=smoothstep(.20,.11,d),h=pow(max(1.-d,0.),2.6);vec3 m=vec3(1.,.80,.46);float a=max(l,h*(uToi>.5?.55:.80));a*=mix(c,1.,.0);ra=vec4(mix(m,vec3(1.,.97,.88),l)*a,a*(uToi>.5?.35+.65*l:1.));return;}
  float a=clamp((1.-d)*vR+.5,0.,1.);if(a<=0.)discard;vec3 m=vK==1?vec3(.18,.78,.36):vK==2?vec3(.96,.16,.12):vec3(.20,.60,1.);
  m=mix(vec3(1.),m,clamp((.72-d)*vR+.5,0.,1.));a*=max(c,.62);ra=vec4(m*a,a);}`;
  const NUOC_D = DAU_VH + `layout(location=0) in vec3 aA;layout(location=1) in vec3 aB;uniform mat4 uVP;out float vW;out vec3 vN;void main(){vN=aB;gl_Position=uVP*vec4(aA,1.);vW=gl_Position.w;}`;
  const NUOC_M = DAU_VH + CHE + `in float vW;in vec3 vN;out vec4 ra;void main(){float a=.78*che(vW,.5);ra=vec4(vec3(.10,.47,.93)*(.72+.34*max(normalize(vN).z,0.)+.10*vN.x)*a,a);}`;

  function dungGL() {
    const gl = V.gl; gl0 = gl;
    const lam = (d, m) => { const c = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, d], [gl.FRAGMENT_SHADER, m]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error("shader dòng chảy: " + gl.getShaderInfoLog(x)); gl.attachShader(c, x); } gl.linkProgram(c); const u = {}; for (let i = gl.getProgramParameter(c, gl.ACTIVE_UNIFORMS); i--;) { const t = gl.getActiveUniform(c, i).name; u[t.replace("[0]", "")] = gl.getUniformLocation(c, t); } return { c, u }; };
    const luoi = (co, lan) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); const buoc = co.reduce((a, c) => a + c, 0) * 4; let o = 0; co.forEach((c, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, gl.FLOAT, false, buoc, o); if (lan) gl.vertexAttribDivisor(i, 1); o += c * 4; }); gl.bindVertexArray(null); return { v, b, n: 0 }; };
    G = { hat: lam(HAT_D, HAT_M), net: lam(NET_D, NET_M), cham: lam(CHAM_D, CHAM_M), nuoc: lam(NUOC_D, NUOC_M), lHat: luoi([3, 3, 4], true), lCham: luoi([3, 2], true), lNuoc: luoi([3, 3], false) };
    if (khoiSang.t) khoiSang.t = null;
  }
  function dayDuLieu(l, a, co) { const gl = V.gl; gl.bindBuffer(gl.ARRAY_BUFFER, l.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.DYNAMIC_DRAW); l.n = a.length / co; }

  /* Dựng lại dòng chảy, chấm sáng, mực nước theo trạng thái hiện tại */
  function dungLai() {
    if (!G) dungGL();
    const a = [], c = []; dong.E = dongChay();
    for (const [p, q, d0, v, l] of dong.E) { const d = tongDai(p, q); if (d < 1e-3) continue; const k = Math.ceil(d / CO[LOP[l]][1]) + 1; for (let j = 0; j < k; j++) a.push(...p, ...q, d0, v, l, j); }
    dayDuLieu(G.lHat, a, 10);
    const dem = kieu() === "dem";
    for (const t of n.D.T) {
      if (t.loai === "den") { if (t.id in n.on) for (const p of viTriDen(t)) c.push(...p, 0, /^(tu|dt|vd|w2g|rt)$/.test(t.id) ? .13 : t.id === "dtd" ? .07 : t.id === "vu" ? .3 : dem ? .26 : .34); }
      else if (dem) continue;
      else if (n.dt[t.id] && t.id in n.on) c.push(...t.pts[0], 1, 0);
      else if (n.bat[t.id] && t.id !== "bo" && !(t.id.startsWith("bn") && n.coDien(t.m))) c.push(...t.pts[0], 2, 0);
    }
    for (const i in n.V) { const v = n.V[i]; if (v.roi && n.q[i] > .003) c.push(v.roi[0], v.roi[1], v.roi[2] + .06, 3, 0); }
    dayDuLieu(G.lCham, c, 5); dayDuLieu(G.lNuoc, dem ? [] : mucBon(), 6);
  }
  function mucBon() {
    const cy = 10.3, cz = 4.555, r = .452, k = n.vBon / 1000, X = [3.60, 4.81], ra = []; if (k < .01) return ra;
    let a = 0, b = 2 * Math.PI; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if ((m - Math.sin(m)) / (2 * Math.PI) < k) a = m; else b = m; }
    const t = a / 2, P = Array.from({ length: 25 }, (_, i) => { const x = -t + 2 * t * i / 24; return [cy + r * Math.sin(x), cz - r * Math.cos(x), Math.sin(x), -Math.cos(x)]; });
    const tg = (n0, ...d) => { for (const p of d) ra.push(...p, ...n0); };
    for (let i = 0; i < 24; i++) { const p = P[i], q = P[i + 1], m = [0, p[2], p[3]]; tg(m, [X[0], p[0], p[1]], [X[0], q[0], q[1]], [X[1], p[0], p[1]]); tg(m, [X[1], p[0], p[1]], [X[0], q[0], q[1]], [X[1], q[0], q[1]]); if (i) { tg([-1, 0, 0], [X[0], P[0][0], P[0][1]], [X[0], q[0], q[1]], [X[0], p[0], p[1]]); tg([1, 0, 0], [X[1], P[0][0], P[0][1]], [X[1], p[0], p[1]], [X[1], q[0], q[1]]); } }
    const A = P[0], B = P[24]; tg([0, 0, 1], [X[0], A[0], A[1]], [X[1], A[0], A[1]], [X[0], B[0], B[1]]); tg([0, 0, 1], [X[1], A[0], A[1]], [X[1], B[0], B[1]], [X[0], B[0], B[1]]);
    return ra;
  }

  function phu(v) {
    if (!G || !v.vpHien) return;
    const gl = v.gl, { w, h } = v.bo, px = 2 * Math.tan(v.cam.goc / 2) / h, tl = v.tlNhanh || 1, ti = h / v.cao, toi = v.nen[1] < .2 ? 1 : 0, t = performance.now() / 1000;
    if (t0 && S1.chay) tHat += Math.min(t - t0, .2); t0 = t;
    const to = kep(v.cam.xa * Math.tan(v.cam.goc / 2) / .268 / 6, 1, 1.65), chung = c => {
      const u = c.u; gl.useProgram(c.c); gl.uniformMatrix4fv(u.uVP, false, v.vpHien); gl.uniform4f(u.uKhung, 1 / w, 1 / h, tl / w, tl / h); gl.uniform2fv(u.uGX, v.gx); gl.uniform1f(u.uXuyen, S1.xuyen && kieu() !== "dem" ? (toi ? .75 : .55) : 0); gl.uniform1f(u.uPx, px); gl.uniform1f(u.uT, tHat); gl.uniform1f(u.uToi, toi); gl.uniform1i(u.uSau, 5);
      if (u.uMau) gl.uniform3fv(u.uMau, LOP.flatMap(l => MAU[l]));
      if (u.uCo) gl.uniform4fv(u.uCo, LOP.flatMap(l => { const c = CO[l]; return [c[0], c[1], c[2] * ti, c[2] * ti * 3.1]; }));
      gl.uniform1f(u.uTo, to); gl.uniform1f(u.uTiLe, ti); gl.uniform1f(u.uDay, .8 * ti);
    };
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, v.bo.sau.t); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    const lan = (c, l) => { if (!l.n) return; chung(c); gl.bindVertexArray(l.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, l.n); };
    if (G.lNuoc.n) { chung(G.nuoc); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.bindVertexArray(G.lNuoc.v); gl.drawArrays(gl.TRIANGLES, 0, G.lNuoc.n); gl.disable(gl.CULL_FACE); }
    lan(G.net, G.lHat); lan(G.hat, G.lHat); lan(G.cham, G.lCham);
    gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0);
  }

  /* ---------- Ban đêm: đèn nào sáng thì rọi đúng phòng đó. Tính sẵn từng đèn trên lưới ô 16 cm, tường chặn ánh sáng ---------- */
  const O = .16, GOC = [-.32, -.64, -.08], SO = [56, 108, 25], MIN = [112, 216, 50], khoiSang = { t: null, tho: null, tong: null, xong: false, lan: 0 };
  /* Phần tính nặng chạy ở luồng nền nên trang không khựng. Hàm này tự đủ, không dùng tên nào bên ngoài */
  function thoSang({ O, GOC, SO, MIN, DEN_SANG }, gui) {
    const kep = (x, a, b) => Math.min(b, Math.max(a, x)), kho = {}; let dac, dacLon, muon = null, dangLam = false;
    // ô nào nằm trong tường: đếm số lần xuyên qua mặt lưới theo chiều đứng, từng món một
    function dungTuong(luoi) {
      const [nx, ny, nz] = MIN, h = O / 2, o = dac = new Uint8Array(nx * ny * nz), cot = new Map();
      for (const d of luoi) {
        const P = i => [0, 1, 2].map(k => d.p[i * 6 + k] * d.buoc + d.lo[k]), c = d.c;
        for (const mo of d.mon) {
          cot.clear();
          for (let i = mo[0]; i < mo[0] + mo[1]; i += 3) {
            const A = P(c[i]), B = P(c[i + 1]), C = P(c[i + 2]), D = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (Math.abs(D) < 1e-9) continue;
            const lo = [0, 1].map(k => Math.max(0, Math.ceil((Math.min(A[k], B[k], C[k]) - GOC[k]) / h - .5))), hi = [0, 1].map(k => Math.min(MIN[k] - 1, Math.floor((Math.max(A[k], B[k], C[k]) - GOC[k]) / h - .5)));
            for (let y = lo[1]; y <= hi[1]; y++) for (let x = lo[0]; x <= hi[0]; x++) {
              const px = GOC[0] + (x + .5) * h + 1.3e-5, py = GOC[1] + (y + .5) * h + 1.7e-5, u = ((px - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (py - A[1])) / D, v = ((B[0] - A[0]) * (py - A[1]) - (px - A[0]) * (B[1] - A[1])) / D;
              if (u < 0 || v < 0 || u + v > 1) continue; const k = y * nx + x; if (!cot.has(k)) cot.set(k, []); cot.get(k).push(A[2] + u * (B[2] - A[2]) + v * (C[2] - A[2]));
            }
          }
          for (const [k, z] of cot) { z.sort((a, b) => a - b); for (let i = 0; i + 1 < z.length; i += 2) for (let q = Math.max(0, Math.ceil((z[i] - GOC[2]) / h - .5)); q < nz && GOC[2] + (q + .5) * h < z[i + 1]; q++) o[q * nx * ny + k] = 1; }
        }
      }
      // ô lớn: đặc khi quá nửa số ô nhỏ là tường
      const [X, Y, Z] = SO, l = dacLon = new Uint8Array(X * Y * Z);
      for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { let s = 0; for (let k = 0; k < 8; k++) s += dac[(z * 2 + (k >> 2)) * nx * ny + (y * 2 + (k >> 1 & 1)) * nx + x * 2 + (k & 1)]; l[(z * Y + y) * X + x] = s >= 4; }
    }
    function sangMotDen(id) {
      const [X, Y] = SO, [nx, ny, nz] = MIN, h = O / 2, ds = [];
      for (const [i, x, y, z, w, mau, hg, dai, tr] of DEN_SANG) {
        if (i !== id) continue; const m = Math.max(1, Math.ceil(dai / .6)); let hh = hg, P = [x, y, z], W = w;
        if (hg && hg[2] > .3) { hh = [hg[0], hg[1], -hg[2]]; W *= .62; P = [x + hg[0] * .3, y + hg[1] * .3, z + .05]; }   // dải hắt lên trần: coi như trần rọi lại xuống
        for (let k = 0; k < m; k++) { const q = P.slice(); q[tr] += dai * ((k + .5) / m - .5); ds.push([q, W / m, mau, hh]); }
      }
      if (!ds.length) return kho[id] = null;
      const R = 5.4, lo = [0, 1, 2].map(k => kep(Math.floor((Math.min(...ds.map(s => s[0][k])) - R - GOC[k]) / O), 0, SO[k] - 1)), hi = [0, 1, 2].map(k => kep(Math.ceil((Math.max(...ds.map(s => s[0][k])) + R - GOC[k]) / O), 1, SO[k])), sx = hi[0] - lo[0], sy = hi[1] - lo[1], sz = hi[2] - lo[2], a = new Float32Array(sx * sy * sz * 4);
      for (let z = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++) {
        const gx = lo[0] + x, gy = lo[1] + y, gz = lo[2] + z; if (dacLon[(gz * Y + gy) * X + gx]) continue;
        const cx = GOC[0] + (gx + .5) * O, cy = GOC[1] + (gy + .5) * O, cz = GOC[2] + (gz + .5) * O, o = ((z * sy + y) * sx + x) * 4;
        for (const [q, w, mau, hg] of ds) {
          const dx = cx - q[0], dy = cy - q[1], dz = cz - q[2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > R * R) continue;
          const d = Math.sqrt(d2) + 1e-4, co = hg ? (dx * hg[0] + dy * hg[1] + dz * hg[2]) / d : .25; if (co <= 0) continue;
          const e = w * co / (Math.PI * (d2 + .05)); if (e < .0012) continue;
          const b = Math.ceil(d / .085); let kin = false;
          for (let k = 1; k < b; k++) { const t = k / b, u = (q[0] + dx * t - GOC[0]) / h | 0, v = (q[1] + dy * t - GOC[1]) / h | 0, r = (q[2] + dz * t - GOC[2]) / h | 0; if (u >= 0 && v >= 0 && r >= 0 && u < nx && v < ny && r < nz && dac[(r * ny + v) * nx + u] && (b - k > 1) && k > 1) { kin = true; break; } }
          if (kin) continue;
          a[o] += e * mau[0]; a[o + 1] += e * mau[1]; a[o + 2] += e * mau[2]; a[o + 3] += e * Math.max(0, -dz / d);
        }
      }
      // ánh sáng dội: loang dần trong phòng, không qua được tường
      const kd = [1, sx, sx * sy], thong = new Uint8Array(sx * sy * sz), mo = [], k6 = [], mau = ds[0][2], sang = Math.max(...mau) || 1; let c = new Float32Array(thong.length), c2 = new Float32Array(thong.length);
      for (let i = 0, z = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++, i++) { thong[i] = dacLon[((lo[2] + z) * Y + lo[1] + y) * X + lo[0] + x] ? 0 : 1; c[i] = Math.min(Math.max(a[i * 4], a[i * 4 + 1], a[i * 4 + 2]), 2.5) / sang; }
      for (let i = 0, z = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++, i++) {
        if (!thong[i]) continue; mo.push(i);
        k6.push(x && thong[i - 1] ? i - 1 : -1, x < sx - 1 && thong[i + 1] ? i + 1 : -1, y && thong[i - kd[1]] ? i - kd[1] : -1, y < sy - 1 && thong[i + kd[1]] ? i + kd[1] : -1, z && thong[i - kd[2]] ? i - kd[2] : -1, z < sz - 1 && thong[i + kd[2]] ? i + kd[2] : -1);
      }
      const M = Int32Array.from(mo), K6 = Int32Array.from(k6);
      for (let lan = 0; lan < 22; lan++) {
        for (let q = 0, w = 0; q < M.length; q++) { const i = M[q]; let s = c[i], m = 1; for (const e = w + 6; w < e; w++) { const j = K6[w]; if (j >= 0) { s += c[j]; m++; } } c2[i] = s / m; }
        [c, c2] = [c2, c];
      }
      for (const i of M) for (let k = 0; k < 3; k++) a[i * 4 + k] += c[i] * mau[k] * .85;
      // ô trong tường lấy theo ô cạnh bên, để mặt tường không bị viền tối
      for (let i = 0, z = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++, i++) {
        if (thong[i]) continue; let tot = -1, m = 0; for (const [d, dk] of [[-1, x], [1, x < sx - 1], [-kd[1], y], [kd[1], y < sy - 1], [-kd[2], z], [kd[2], z < sz - 1]]) if (dk && thong[i + d]) { const l = a[(i + d) * 4 + 1]; if (l > m) { m = l; tot = i + d; } }
        if (tot >= 0) for (let k = 0; k < 4; k++) a[i * 4 + k] = a[tot * 4 + k] * .8;
      }
      return kho[id] = { lo, s: [sx, sy, sz], a };
    }
    function cong() {
      const [X, Y, Z] = SO, t = new Float32Array(X * Y * Z * 4);
      for (const i of muon.bat) { const d = kho[i]; if (!d) continue; const [sx, sy, sz] = d.s; for (let z = 0; z < sz; z++) for (let y = 0; y < sy; y++) { const o = (((d.lo[2] + z) * Y + d.lo[1] + y) * X + d.lo[0]) * 4, q = (z * sy + y) * sx * 4; for (let k = 0; k < sx * 4; k++) t[o + k] += d.a[q + k]; } }
      for (let i = 0; i < t.length; i++) t[i] *= .255;
      return t;
    }
    async function lam() {
      dangLam = true; let bao = Date.now();
      while (muon) {
        const m = muon, i = m.bat.find(k => !(k in kho));
        if (i !== undefined) sangMotDen(i);
        const xong = !m.bat.some(k => !(k in kho));
        if (xong || Date.now() - bao > 260) { const t = cong(); gui({ lan: m.lan, xong, t }, [t.buffer]); bao = Date.now(); }
        if (xong) muon = null;
        await new Promise(r => setTimeout(r));   // nhường cho lệnh mới tới
      }
      dangLam = false;
    }
    return d => { if (d.luoi) dungTuong(d.luoi); if (d.bat) { muon = d; if (!dangLam) lam(); } };
  }
  function moTho() {
    const so = { O, GOC, SO, MIN, DEN_SANG }, nhan = d => { if (d.lan !== khoiSang.lan) return; khoiSang.tong = d.t; khoiSang.xong = d.xong; napSang(); };
    if (khoiSang.taiCho) khoiSang.tho = thoSang(so, nhan);
    else try {
      const w = new Worker(URL.createObjectURL(new Blob([`"use strict";let lam;const thoSang=${thoSang};onmessage=e=>{if(e.data.so)lam=thoSang(e.data.so,(m,t)=>postMessage(m,t));else lam(e.data)}`], { type: "text/javascript" })));
      w.onmessage = e => nhan(e.data); w.onerror = () => { khoiSang.tho = null; khoiSang.taiCho = true; dungSang(); };
      w.postMessage({ so }); khoiSang.tho = d => w.postMessage(d);
    } catch { khoiSang.tho = thoSang(so, nhan); }
    const luoi = [["than", m => /^(Tường|Cột bê tông|Ốp mặt tiền)$/.test(m.nhom)], ["cua", m => /cánh/.test(m.ten) && /cửa phòng|cửa chính/i.test(m.nhom)]].map(([ma, chon]) => { const d = V.phan[ma]; return { p: d.p, c: d.chi[0], buoc: d.buoc, lo: d.lo, mon: d.mon.filter(m => chon(m) && m.mo[1]).map(m => [m.mo[0], m.mo[1]]) }; });
    khoiSang.tho({ luoi });
  }
  /* Xin luồng nền tính các đèn đang bật. Chưa sang Ban đêm cũng tính trước, để bấm vào là sáng ngay */
  function dungSang() {
    if (!dangO || !V.phan.than || !V.phan.cua) return;
    if (!khoiSang.tho) moTho();
    khoiSang.xong = false; khoiSang.tho({ lan: ++khoiSang.lan, bat: n.D.T.filter(t => t.loai === "den" && t.id in n.on || t.id === "pc" && "pc" in n.on).map(t => t.id) });
  }
  function napSang() {
    if (!dangO || kieu() !== "dem" || !khoiSang.tong) return;
    const gl = V.gl, [X, Y, Z] = SO;
    if (!khoiSang.t) { khoiSang.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, khoiSang.t); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA16F, X, Y, Z); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, a, b); }
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_3D, khoiSang.t); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, X, Y, Z, gl.RGBA, gl.FLOAT, khoiSang.tong); gl.activeTexture(gl.TEXTURE0);
    V.khoi = { t: khoiSang.t, lo: GOC, hi: GOC.map((g, k) => g + SO[k] * O) }; V.can();
  }

  /* Đèn và màn hình trong mô hình sáng, tắt theo công tắc */
  function datDen() {
    for (const ma of ["noi-that", "dien", "san"]) V.datTat(ma, m => {
      if (!dangO) return 0;
      for (const [r, i] of MAN_HINH) if (r.test(m.ten)) return i in n.on ? 128 : 0;
      for (const [r, i] of DEN_MON) if (r.test(m.ten)) return i in n.on ? 0 : 255;
      return m.muc === "Đèn trụ sân vườn" ? ("vu" in n.on ? 0 : 255) : 0;
    });
  }

  /* Dây và ống đang nghỉ về màu nhạt, chỉ dòng đang chạy mới nổi màu */
  function mauNghi() {
    const toi = kieu() === "ong", day = toi ? 0x5C646E : 0xA39E94;
    V.datMau("dien", m => !dangO ? (m.nhom === "Ổ cắm và công tắc" ? mauMach(m.mach) : 0) : /Ống luồn|Cáp ngầm/.test(m.nhom) || /Mạng|Nguồn vào/.test(m.nhom) && Math.max(m.hop[3] - m.hop[0], m.hop[4] - m.hop[1], m.hop[5] - m.hop[2]) > .8 ? day : 0);
    if (!dangO) return;
    V.datMau("cap-nuoc", m => m.nhom === "Ống lạnh" ? (toi ? 0x3C5F86 : 0x86A9CC) : m.nhom === "Ống nóng" ? (toi ? 0x86463E : 0xCF938A) : 0);
    V.datMau("thoat-nuoc", m => m.nhom === "Nước mưa" ? (toi ? 0x3F5C70 : 0x9BB2C2) : /^(Ống phân|Thoát sàn)/.test(m.nhom) && !/^Ga thoát/.test(m.ten) ? (toi ? 0x6A5340 : 0xB09A80) : 0);
  }

  /* ---------- Chạy theo thời gian ---------- */
  const dau = () => [n.tong, Object.keys(n.on), Object.values(n.q).map(x => Math.round(x * 200)), Object.values(n.qn).map(x => Math.round(x * 200)), Object.values(n.xa).map(x => x > 0), n.mua, Math.round(n.nap * 100), n.tran > 0, n.doTran > 0, n.bom, Math.round(n.vBon / 20), Object.values(n.bat), kieu()].join("|");
  function kiemVe() {
    const d = dau(); if (d === vet) return; vet = d; dungLai();
    const e = Object.keys(n.on).join() + kieu(); if (e !== vetDen) { vetDen = e; datDen(); dungSang(); }
    veTrangThai(); if (V.phuYen) V.can();
  }
  function tich() {
    const t = performance.now(), dt = Math.min((t - truoc) / 1000, 1); truoc = t;
    if (!dangO || document.hidden) return;
    if (S1.chay) { const cu = n.nk[0]; n.buoc(dt * S1.nhanh); if (n.nk[0] !== cu && n.nk[0]) baoSuCo(n.nk[0][1]); }
    kiemVe(); doc();
  }
  function baoSuCo(s) { if (/nhảy|NGUY HIỂM|TRẦN|tràn|cạn/.test(s)) thongBao(an(tenVN(s)), 6000); }

  /* ---------- Lệnh từ nút bấm ---------- */
  function lenh(k) {
    const [a, b] = [k.split(":")[0], k.slice(k.indexOf(":") + 1)]; let noi = "";
    if (a === "tong") { n.tong = !n.tong; n.xoaNhiet(); n.ghi(noi = n.tong ? "Đóng điện cầu dao tổng" : "Ngắt cầu dao tổng, cả nhà mất điện"); }
    else if (a === "van") { n.van = !n.van; n.ghi(noi = n.van ? "Mở van tổng, có nước trở lại" : "Khóa van tổng, các vòi hết nước"); }
    else if (["cup", "mua", "phao", "bomHong", "tuGiam"].includes(a)) { n[a] = !n[a]; }
    else if (a === "cb") n.cb[b] = !n.cb[b];
    else if (a === "rc") n.rc[b] = !n.rc[b];
    else if (a === "tb") { n.bat[b] = !n.bat[b]; S1.canh = null; }
    else if (a === "ct") { const ds = theoCT(b), bat = !ds.some(t => n.bat[t.id]); ds.forEach(t => n.bat[t.id] = bat); S1.canh = null; }
    else if (a === "voi") { const [i, v] = b.split(","); n.mo[i] = n.mo[i] === +v ? 0 : +v; S1.canh = null; }
    else if (a === "xa") { if (!n.xaBC(b)) return thongBao("Két nước chưa đầy, chờ thêm vài giây"); }
    else if (a === "chap" || a === "ro") { const q = a === "chap" ? "loiChap" : "loiRo", m = S1.mach; n[q] = n[q] === m ? null : m; if (n[q] && !n.tong) noi = "Cầu dao tổng đang ngắt, đóng lại để thấy sự cố"; }
    else if (a === "sua") { n.loiChap = n.loiRo = null; for (const m in n.C) n.cb[m] = true; n.rc = { 1: true, 2: true }; n.tong = true; n.cup = n.bomHong = n.mua = false; n.phao = true; n.xoaNhiet(); n.nk = []; if (n.vBon < 100) n.vBon = 850; noi = "Đã sửa hết và đóng lại mọi cầu dao"; }
    else if (a === "tat") { for (const i in n.T) n.bat[i] = LUON_BAT.includes(i); for (const i in n.V) n.mo[i] = 0; S1.canh = null; }
    else if (a === "canh") datCanh(b);
    else if (a === "chay") { S1.chay = !S1.chay; V.phuYen = !S1.chay; truoc = performance.now(); V.can(); }
    else if (a === "nhanh") S1.nhanh = +b;
    else if (a === "xuyen") { S1.xuyen = !S1.xuyen; V.can(); }
    n.tinh(); if (noi) thongBao(an(noi)); kiemVe(); doc(); veTrangThai();
  }
  function datCanh(b) {
    const q = CANH[b]; S1.canh = b; n.tong = n.van = true;
    for (const i in n.T) n.bat[i] = q.tb === "*" || q.tb.includes(i) || LUON_BAT.includes(i);
    for (const i in n.V) n.mo[i] = q.voi === "*" ? (n.V[i].ket || i === "vs" ? 0 : 1) : q.voi[i] || 0;
  }
  const theoCT = c => n.D.T.filter(t => (t.ct || "").split(/, */).includes(c));
  const lyDo = t => !n.tong ? "cầu dao tổng đang ngắt" : !n.cb[t.m] ? `cầu dao M${t.m} đang ngắt` : "chống giật đang ngắt";
  /* Bật tắt từ mô hình 3D: báo ngay kết quả */
  function batTuHinh(i) {
    lenh("tb:" + i); const t = n.T[i], b = n.bat[i];
    thongBao(`${an(tenVN(t.ten))}: ${!b ? "đã tắt" : i in n.on ? `đang chạy, ${soVN(n.on[i], 0)} W` : n.coDien(t.m) ? "đã bật, đang chờ" : "đã bật nhưng " + lyDo(t)}`);
  }
  function voiTuHinh(i) { const v = n.V[i]; if (v.ket) lenh("xa:" + i); else lenh(`voi:${i},${n.mo[i] || 1}`); thongBao(`${an(v.ten)}${v.id === "vs" ? "" : " " + an(tenVN(v.phong))}: ${v.ket ? (n.xa[i] > 0 ? "đang xả" : "két chưa đầy") : !n.mo[i] ? "đã khóa" : n.q[i] > .003 ? `đang chảy ${soVN(n.q[i] * 60, 1)} lít/phút` : "đã mở nhưng không có nước"}`); }

  /* ---------- Bấm thẳng vào mô hình ---------- */
  const gan2 = (p, ds) => { let t = null, r = 1e9; for (const [k, q] of ds) { const d = Math.hypot(p[0] - q[0], p[1] - q[1], (p[2] - q[2]) * .5); if (d < r) { r = d; t = k; } } return [t, r]; };
  const denGan = (p, r) => { const [i, d] = gan2(p, n.D.T.filter(t => t.loai === "den").flatMap(t => viTriDen(t).map(q => [t.id, q]))); return d < r ? i : null; };
  const voiGan = p => gan2(p, n.D.V.filter(v => v.roi).map(v => [v.id, v.roi]))[0];
  const DAC = ["than", "cua", "noi-that", "san"];   // dây và ống mảnh không tính là che đèn, vòi
  function bam(x, y) {
    const cham = matchMedia("(pointer:coarse)").matches ? 20 : 13, o = V.do(x, y); let tot = null, gan = cham;
    // đèn, vòi nhỏ xíu: bắt theo khoảng cách trên màn hình, bỏ qua cái đang bị che
    const thu = (p, viec) => { const [a, b, tr] = V.chieu(p), d = Math.hypot(a - x, b - y); if (!tr || d > gan) return; const g = V._doTia(V.tia(a, b), DAC), e = V.truc().mat, cach = q => Math.hypot(q[0] - e[0], q[1] - e[1], q[2] - e[2]); if (g && cach(g.diem) < cach(p) - .22) return; gan = d; tot = viec; };
    for (const t of n.D.T) if (t.loai === "den") for (const p of viTriDen(t)) thu(p, () => batTuHinh(t.id));
    for (const v of n.D.V) if (v.roi) thu(v.roi, () => voiTuHinh(v.id));
    if (tot) return tot();
    if (!o) return chonMon(null);
    const viec = theoMon(o.d.ma, o.m, o.diem); if (viec) return viec();
    if (/than|cua/.test(o.d.ma)) return chonMon(null);
    chonMon(o.d.ma + "|" + o.m.muc, false);
  }
  function theoMon(ma, m, p) {
    const t = m.ten, tb = i => () => batTuHinh(i), vo = i => () => voiTuHinh(i);
    if (ma === "dien") {
      const b = trongBang(m.muc);
      if (m.nhom === "Tủ điện" || /^Hộp công tơ/.test(t)) return () => moMuc("vh-cb");
      if (/^(Downlight|Mặt sáng|LED trần|Đèn )/.test(t)) { const i = denGan(p, 1.2); return i && tb(i); }
      if (/^D(àn|ây)/.test(t)) return tb(/khách/.test(t) ? "dk" : /làm việc/.test(t) ? "d3" : /ngủ 1/i.test(t) ? "d1" : "d2");
      if (/^Quạt hút/.test(t)) return tb(/WC chung/.test(t) ? "w1q" : "w2q");
      if (/^Bộ sạc/.test(t)) return tb("ev"); if (/^Hộp đấu bếp/.test(t)) return tb("bt"); if (/^Hộp điện nhẹ/.test(t)) return tb("mo");
      if (b) { const ds = theoCT(b[0]); if (/^CT /.test(m.muc)) return ds.length ? () => theCongTac(b, m) : null; if (ds.length) return tb(ds[0].id); }
    }
    if (ma === "cap-nuoc") return /^Vòi tưới/.test(t) ? vo("vs") : /^Van khóa (trước|sau) bơm/.test(t) ? () => lenh("van:") : null;
    if (ma === "san") return m.nhom === "VinFast VF 7" ? tb("ev") : m.muc === "Đèn trụ sân vườn" ? tb("vu") : /hồ/i.test(t) ? tb("hc") : null;
    if (ma === "noi-that") {
      const X = [[/^Bồn cầu/, vo(p[0] < 4 ? "bc1" : "bc2")], [/^(Sen|Bát sen)/, vo(p[0] < 4 ? "se1" : "se2")], [/^(Vòi |Chậu (Kaff|âm|đặt|giặt))/, vo(voiGan(p))], [/^Bếp từ/, tb("bt")], [/^(Hút mùi|Chữ HAFELE)/, tb("hm")], [/^Tủ lạnh/, tb("tl")], [/^Máy giặt/, tb("mg")], [/^Máy sấy tóc/, tb("st1")], [/^TV/, tb("tv")], [/^Loa thanh/, tb("lo")], [/^Loa_/, tb("r2")], [/^(PC_|MH_|Mixer)/, tb("pc")]].find(([r]) => r.test(t));
      if (X) return X[1];
      const d = DEN_MON.find(([r]) => r.test(t)); if (d && d[1] !== "-") return tb(d[1]);
      if (/đèn/i.test(t) || /^Gương/.test(t)) { const i = denGan(p, .9); return i && tb(i); }
    }
    return null;
  }

  /* ---------- Bảng điều khiển ---------- */
  const gt = (k, lop, trong, them = "") => `<button class="${lop}" data-vh="${k}" aria-pressed="false" ${them}>${trong}</button>`;
  const rk = '<i class="rk" aria-hidden="true"></i>', mo = (t, id, mo1) => `<details id="${id}" ${mo1 ? "open" : ""}><summary>${t}</summary><div>`;
  const cacPhong = () => [...Object.keys(PHONG_VH), "Tự động"];
  const wat = w => w >= 1000 ? soVN(w / 1000, w % 1000 ? 1 : 0) + " kW" : soVN(w, 0) + " W";
  function bang() {
    const p = P(), b = $("#than-bang"), T = n.D.T; dungBang = true;
    b.innerHTML = `<div id="the-mon"></div><h2>${p.ten}</h2><p class="vh-mo">${an(p.mo)}</p>
<div class="vh-lon">${gt("tong", "vh-cau", rk + '<span><b>Điện</b><small data-doc="tong"></small></span>')}${gt("van", "vh-cau nuoc", rk + '<span><b>Nước</b><small data-doc="van"></small></span>')}</div>
<div class="vh-canh"><p class="so-ten" id="vh-tc">Thử một buổi trong nhà</p><div class="kieu" role="group" aria-labelledby="vh-tc">${Object.keys(CANH).map(c => gt("canh:" + c, "chip", c)).join("")}<button class="chip" data-vh="tat">Tắt hết</button></div><p class="vh-loi" data-doc="canh"></p></div>
<div class="kieu" id="kieu" role="group" aria-label="Cách nhìn">${p.kieu.map((k, i) => `<button class="chip" data-kieu="${i}">${k.ten}</button>`).join("")}</div>
<div class="vh-do"><div class="vh-thanh"><p><span>Điện đang dùng</span><b data-doc="kw"></b></p><div class="thanh dien"><i data-rong="I"></i></div><small data-doc="I"></small></div>
<div class="vh-thanh"><p><span>Nước trong bồn mái</span><b data-doc="bon"></b></p><div class="thanh nuoc"><i data-rong="bon"></i></div><small data-doc="nap"></small></div>
<table class="so"><tr><td>Bơm tăng áp</td><td data-doc="bom"></td></tr><tr><td>Bình nóng WC chung</td><td data-doc="b1"></td></tr><tr><td>Bình nóng WC ngủ 1</td><td data-doc="b2"></td></tr><tr><td>Đã dùng từ lúc mở</td><td data-doc="kwh"></td></tr></table></div>
<div class="vh-bao" data-doc="nhay" hidden></div>
<ul class="chu-thich vh-ct"><li><i style="background:#ffbd14"></i>Điện</li><li><i style="background:#2f7fff"></i>Nước lạnh</li><li><i style="background:#ff4a2a"></i>Nước nóng</li><li><i style="background:#9a6a30"></i>Nước thải</li></ul>
<div class="vh-gio">${gt("chay", "chip", '<span data-doc="chay"></span>')}<div class="ba" role="group" aria-label="Tốc độ thời gian">${[1, 10, 60].map(x => gt("nhanh:" + x, "", "×" + x, `title="${x === 1 ? "Thời gian thật" : x === 10 ? "Nhanh gấp 10 lần" : "Một giây bằng một phút"}"`)).join("")}</div></div>
${gt("xuyen", "vh-dong", '<span>Thấy dòng chảy xuyên tường</span><i class="gat"></i>', 'role="switch"')}
${mo("Công tắc và thiết bị", "vh-tb", rongMay.matches)}${cacPhong().map(f => `<details class="vh-phong" data-ph="${an(f)}"><summary><span>${an(tenVN(f))}</span><small data-dem="${an(f)}"></small></summary><div>${T.filter(t => t.phong === f).map(t => gt("tb:" + t.id, "vh-dong", `<span>${an(tenVN(t.ten))}<small data-w="${t.id}"></small></span><i class="gat"></i>`)).join("")}</div></details>`).join("")}</div></details>
${mo("Vòi nước", "vh-voi", rongMay.matches)}${n.D.V.map(v => `<div class="vh-voi"><span>${an(v.ten)}, ${an(tenVN(v.phong))}<small data-voi="${v.id}"></small></span><div class="ba">${v.ket ? gt("xa:" + v.id, "", "Xả") : gt(`voi:${v.id},1`, "", v.n ? "Lạnh" : "Mở") + (v.n ? gt(`voi:${v.id},2`, "", "Ấm") : "")}</div></div>`).join("")}</div></details>
${mo("Cầu dao trong tủ điện", "vh-cb")}${gt("rc:1", "vh-dong", "<span>Chống giật 1<small>Mạch M2, M4 đến M9</small></span><i class='gat'></i>")}${gt("rc:2", "vh-dong", "<span>Chống giật 2<small>Mạch M10 đến M14</small></span><i class='gat'></i>")}${n.D.C.map(c => gt("cb:" + c.m, "vh-dong vh-cbm", `<b>M${c.m}</b><span>${an(tenVN(c.ten))}<small data-cb="${c.m}"></small><em class="thanh dien"><i data-rong="c${c.m}"></i></em></span><i class="gat"></i>`)).join("")}</div></details>
${mo("Thử sự cố", "vh-sc")}<p class="vh-chu">Chọn một mạch rồi bấm để xem cầu dao có cắt kịp không.</p><select id="vh-mach" aria-label="Mạch để thử sự cố">${n.D.C.map(c => `<option value="${c.m}" ${c.m === S1.mach ? "selected" : ""}>M${c.m} ${an(tenVN(c.ten))}</option>`).join("")}</select>
<div class="kieu">${gt("chap", "chip", "Chập mạch")}${gt("ro", "chip", "Rò điện")}</div>${[["cup", "Cúp nước phố"], ["bomHong", "Hỏng bơm tăng áp"], ["phao", "Hỏng phao bồn mái"], ["mua", "Trời mưa to"], ["tuGiam", "Bộ sạc xe tự giảm dòng"]].map(([k, t]) => gt(k, "vh-dong", `<span>${t}</span><i class="gat"></i>`)).join("")}
<button class="chip vh-sua" data-vh="sua">Sửa hết, đóng lại cầu dao</button></div></details>
${mo("Nhật ký", "vh-nk")}<ul class="vh-nk" data-doc="nk"></ul></div></details>
<p class="cuoi">Mô phỏng theo bản vẽ điện nước của nhà để dễ hình dung. Áp nước phố, tổn hao và nhiệt bình nóng là số ước tính, chưa thay cho tính toán của kỹ sư.</p>`;
    b.scrollTop = 0; $("#vh-mach").onchange = e => { S1.mach = +e.target.value; n.loiChap = n.loiRo = null; veTrangThai(); };
    if (S1.moPhong) { const d = $(`[data-ph="${S1.moPhong}"]`); if (d) d.open = true; }
    capNhatBang(); veTrangThai(); doc();
  }
  const TT = k => { const [a, b] = [k.split(":")[0], k.slice(k.indexOf(":") + 1)]; return a === "tong" ? n.tong : a === "van" ? n.van : a === "canh" ? S1.canh === b : a === "chay" ? !S1.chay : a === "nhanh" ? S1.nhanh === +b : a === "xuyen" ? S1.xuyen : a === "tb" ? n.bat[b] : a === "voi" ? n.mo[b.split(",")[0]] === +b.split(",")[1] : a === "xa" ? n.xa[b] > 0 : a === "cb" ? n.cb[b] : a === "rc" ? n.rc[b] : a === "chap" ? n.loiChap === S1.mach : a === "ro" ? n.loiRo === S1.mach : a === "phao" ? !n.phao : !!n[a]; };
  function veTrangThai() {
    if (!dungBang || !dangO) return;
    for (const b of $$("#bang [data-vh]")) {
      const k = b.dataset.vh, v = String(!!TT(k)); if (b.getAttribute("aria-pressed") !== v && k !== "tat" && k !== "sua") b.setAttribute("aria-pressed", v);
      if (k.startsWith("tb:")) { const i = k.slice(3), t = n.T[i], ch = i in n.on, x = n.bat[i] && !ch && !n.coDien(t.m); b.classList.toggle("mat", x); b.querySelector("small").textContent = ch ? wat(n.on[i]) : x ? "không có điện" : n.bat[i] ? "đang chờ" : wat(t.w); }
    }
    for (const e of $$("#than-bang [data-dem]")) { const ds = n.D.T.filter(t => t.phong === e.dataset.dem), c = ds.filter(t => t.id in n.on).length; e.textContent = c ? `${c} đang chạy` : "tắt hết"; e.classList.toggle("co", !!c); }
    for (const x of dom) x();
  }
  const DOC = {
    tong: () => n.tong ? "đang bật" : "đã ngắt", van: () => n.van ? "đang mở" : "đã khóa", canh: () => S1.canh ? CANH[S1.canh].loi : "Bấm vào đèn, vòi, thiết bị trên hình để bật tắt từng cái.",
    kw: () => soVN(n.Wt / 1000, 2) + " kW", I: () => `${soVN(n.I, 1)} trên 80 A của cầu dao tổng`, bon: () => `${soVN(n.vBon, 0)} lít`, nap: () => n.tran > 0 ? `Ống tràn đang xả ${soVN(n.tran * 60, 1)} lít/phút` : n.nap > 0 ? `Nước phố đang lên bồn ${soVN(n.nap * 60, 1)} lít/phút` : "Bồn 1000 lít, phao đã đóng",
    bom: () => n.bom ? "đang chạy" : !n.coDien(14) ? "mất điện, nước tự chảy" : n.bomHong ? "hỏng, nước tự chảy" : "đang chờ", b1: () => soVN(n.tr[1], 0) + " °C", b2: () => soVN(n.tr[2], 0) + " °C", kwh: () => `${soVN(n.kwh, 2)} kWh, ${soVN(n.m3 * 1000, 0)} lít`, chay: () => S1.chay ? "Tạm dừng" : "Chạy tiếp",
  };
  const gio = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  let nkCu = "", nhayCu = "";
  function doc() {
    if (!dungBang || !dangO) return;
    for (const e of $$("#than-bang [data-doc]")) { const f = DOC[e.dataset.doc]; if (f) { const s = f(); if (e.textContent !== s) e.textContent = s; } }
    const r = { I: n.I / 80, bon: n.vBon / 1000 }; for (const c of n.D.C) r["c" + c.m] = n.Im[c.m] / c.mcb;
    for (const e of $$("#than-bang [data-rong]")) { const v = r[e.dataset.rong]; e.style.transform = `scaleX(${kep(v, 0, 1).toFixed(3)})`; e.classList.toggle("qua", e.dataset.rong !== "bon" && v > 1); }
    if ($("#vh-cb")?.open) for (const e of $$("[data-cb]")) { const m = e.dataset.cb; e.textContent = n.cb[m] ? `${soVN(n.Im[m], 1)} trên ${n.C[m].mcb} A` : "đang ngắt"; }
    for (const e of $$("[data-voi]")) { const i = e.dataset.voi, v = n.V[i]; e.textContent = v.ket ? (n.xa[i] > 0 ? "đang xả" : `két ${soVN(n.ket[i], 0)} trên 6 lít`) : !n.mo[i] ? "đang khóa" : n.q[i] > .003 ? `${soVN(n.q[i] * 60, 1)} lít/phút${n.mo[i] === 2 ? `, ${soVN(n.nhietVoi(i), 0)} °C` : ""}` : "không ra nước"; }
    const nh = [...n.D.C.filter(c => !n.cb[c.m]).map(c => "M" + c.m), ...[1, 2].filter(k => !n.rc[k]).map(k => "chống giật " + k), ...(n.tong ? [] : ["cầu dao tổng"])].join(", ");
    if (nh !== nhayCu || !$(".vh-bao").dataset.co) { nhayCu = nh; const e = $(".vh-bao"); e.dataset.co = 1; e.hidden = !nh; e.innerHTML = nh ? `<p>Đang ngắt: ${an(nh)}</p><button class="chip" data-vh="sua">Đóng lại hết</button>` : ""; }
    const k = n.nk.slice(0, 12).map(x => gio(x[0]) + x[1]).join(); if (k !== nkCu || !$(".vh-nk").childElementCount) { nkCu = k; $(".vh-nk").innerHTML = n.nk.length ? n.nk.slice(0, 12).map(([t, s]) => `<li><time>${gio(t)}</time>${an(tenVN(s))}</li>`).join("") : "<li class='trong'>Chưa có gì. Thử bật nhiều thiết bị cùng lúc hoặc gây một sự cố.</li>"; }
  }
  function moMuc(id) { moBang(true); const d = $("#" + id); d.open = true; doc(); requestAnimationFrame(() => d.scrollIntoView({ block: "start", behavior: "smooth" })); }

  /* Bấm công tắc trên tường: hiện các đèn mà công tắc đó điều khiển */
  function theCongTac(b, m) {
    const ds = theoCT(b[0]); S.chon = "dien|" + m.muc; V.datChon(V.phan.dien.muc.get(m.muc));
    const the = $("#the-mon"); the.className = "the-mon"; the.innerHTML = `<header><div style="flex:1"><h3>Công tắc ${an(b[0])}</h3><p>${an(tenVN(b[1]))}, bấm để bật tắt</p></div><button class="dong" aria-label="Bỏ chọn"><svg><use href="#i-dong"/></svg></button></header><div class="vh-ctac">${ds.map(t => gt("tb:" + t.id, "", `${rk}<span>${an(t.ten)}<small></small></span>`)).join("")}</div>`;
    $("#than-bang").scrollTop = 0; if (!rongMay.matches) moBang(true); veTrangThai();
  }
  function bayToiPhong(f) {
    const p = PHONG.find(x => x[0] === PHONG_VH[f]), h = p ? [p[3][0], p[3][1], NEN_NHA, p[3][2], p[3][3], 2.6] : HOP_SAN; S1.moPhong = f;
    const d = $(`[data-ph="${f}"]`); if (d) { $("#vh-tb").open = true; $$(".vh-phong").forEach(e => e.open = e === d); }
    vungTrong(); V.bay(V.khung(h, p && p[4] !== undefined && f === "WC chung" ? Math.PI - .35 : p ? .28 : -.3, p ? 1.12 : .8, 30 * RAD, .92), 900);
  }

  /* Phòng chứa điểm p. WC ngủ 1 và khu rửa tay nằm lọt trong phòng khác nên xét trước; ngoài nhà thì undefined */
  const phongVH = p => { const o = PHONG.filter(f => p[0] > f[3][0] - .15 && p[0] < f[3][2] + .15 && p[1] > f[3][1] - .15 && p[1] < f[3][3] + .15).sort((a, b) => /^wc|san-giat/.test(b[0]) - /^wc|san-giat/.test(a[0]))[0]; return o && (o[0] === "rua-tay" ? "WC chung" : o[1]); };

  /* ---------- Nhãn trên hình ---------- */
  function nhan() {
    const ds = []; dom = [];
    if (!S.nhan) return ds;
    for (const f in PHONG_VH) { const p = PHONG.find(x => x[0] === PHONG_VH[f]), g = p ? [(p[3][0] + p[3][2]) / 2, (p[3][1] + p[3][3]) / 2, 2.2] : [2.4, 1.3, .9]; ds.push({ p: g, ten: f === "Hiên, sân" ? "Sân trước" : tenVN(f).replace("Bếp, bàn ăn", "Bếp").replace("Hành lang, sân giặt", "Hành lang"), pxXa: rongMay.matches ? 62 : 38, bam: () => bayToiPhong(f) }); }
    for (const [ma, r, ten] of [["dien", /^Tủ điện 36 module/, "Tủ điện"], ["cap-nuoc", /^Bồn inox/, "Bồn 1000 lít"], ["cap-nuoc", /^Bơm tăng áp/, "Bơm tăng áp"], ["thoat-nuoc", /^Tường bể/, "Bể phốt"], ["dien", /^Hộp công tơ/, "Công tơ điện"], ["cap-nuoc", /^Đồng hồ nước/, "Đồng hồ nước"], ["dien", /^Bộ sạc ô tô/, "Sạc ô tô"]]) { const d = V.phan[ma], m = d && d.mon.find(m => r.test(m.ten)); if (m && d.trang[m.i]) ds.push({ p: ten === "Bể phốt" ? [(m.hop[0] + m.hop[3]) / 2, (m.hop[1] + m.hop[4]) / 2, .05] : neo(d, m), ten, lop: "phu", bam: () => ten === "Tủ điện" ? moMuc("vh-cb") : ten === "Sạc ô tô" ? batTuHinh("ev") : chonMon(ma + "|" + m.muc, true) }); }
    const them = (p, ten, i, bat, viec, ph) => { const o = { p, ten, lop: "ct", px: rongMay.matches ? 62 : 38, loc: () => phongVH(V.cam.tam) === ph, bam: viec }; o.sau = e => { const f = () => { const v = bat(); if (e.dataset.tt !== v) e.dataset.tt = v; }; f(); dom.push(f); }; ds.push(o); };
    const tenPhong = f => (PHONG.find(x => x[0] === PHONG_VH[f]) || [])[1];
    for (const t of n.D.T) if (t.phong in PHONG_VH) { const P1 = t.loai === "den" ? viTriDen(t) : t.pts; them(P1[P1.length >> 1], tenVN(t.ten), t.id, () => t.id in n.on ? "chay" : n.bat[t.id] ? "cho" : "tat", () => batTuHinh(t.id), t.phong === "Hành lang, sân giặt" ? phongVH(P1[P1.length >> 1]) : tenPhong(t.phong)); }
    for (const v of n.D.V) if (v.roi || v.ket) { const p = v.roi || [v.id === "bc1" ? 1.49 : 6.51, 10.2, 1.1]; them(p, v.ten, v.id, () => n.q[v.id] > .003 && !v.ket || n.xa[v.id] > 0 ? "nuoc" : "tat", () => voiTuHinh(v.id), phongVH(p)); }
    return ds;
  }

  /* ---------- Vào, ra phần này ---------- */
  function canh() {
    const k = kieu(); vet = ""; vetDen = "";
    if (k === "dem") { V.sang = .085; V.dem = 1; V.nen = [.0075, .0095, .016]; }
    else if (k === "ong") { V.sang = .95; V.dem = 0; V.nen = [.016, .019, .024]; }
    else { V.sang = 1; V.dem = 0; V.nen = NEN_GOC; }
    document.body.classList.toggle("vh-toi", k !== "nha");
  }
  const NEN_GOC = [.62, .59, .535];
  function vao() {
    if (!n) { n = new MP.Nha(DIEN_NUOC); datCanh("Buổi tối"); n.tinh(); }
    dangO = true; dungBang = false; V.phu = phu; V.luonVe = true; V.phuYen = !S1.chay; V.khiDung = () => { G = null; vet = ""; vetDen = ""; }; t0 = 0; truoc = performance.now();
    document.body.classList.add("vh"); clearInterval(nhip); nhip = setInterval(tich, 250); canh();
  }
  function ra() {
    if (!dangO) return; dangO = false; clearInterval(nhip); V.luonVe = false; V.phu = null; V.phuYen = false; V.sang = 1; V.dem = 0; V.nen = NEN_GOC; dom = []; datDen(); mauNghi(); document.body.classList.remove("vh", "vh-toi");
  }
  /* Gọi sau mỗi lần đổi lớp hoặc tải thêm mô hình */
  function sauApDung() { canh(); mauNghi(); if (khoiSang.xong) napSang(); datDen(); kiemVe(); }
  return { dongChay, vao, ra, bang, lenh, bam, nhan, sauApDung, veTrangThai, get nha() { return n; }, S: S1, khoiSang, get dong() { return dong; }, get G() { return G; }, DEN_MON, viTriDen, theoMon, CANH };
})();
