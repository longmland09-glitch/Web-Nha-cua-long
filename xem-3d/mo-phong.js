/* Phần tính điện và nước của ngôi nhà, chuyển nguyên công thức từ dn_tinh.py trong file "00 Tổng hợp.blend".
   Sửa công thức bên Blender thì sửa cả ở đây. Không dính tới phần vẽ. */
"use strict";
const MP = (() => {
  const U = 220, RHO = .0225, PF = .95, TONG = 80;
  const Z_LUOI = .25;                        // GIẢ ĐỊNH: tổng trở lưới tới công tơ (ohm)
  const BOM_H = 27, BOM_Q = 32 / 60;         // Panasonic A-130JAK: cột áp tối đa 27 m, lưu lượng tối đa 32 l/phút
  const BOM_CHAY = .02, K_VAN = 1;           // GIẢ ĐỊNH: bơm chạy khi lấy trên 1,2 l/phút; van một chiều mất h = q²
  const BON = 1000, BON_CHUA = .9, V_TRAN = 930, TRAN_MAX = .7;
  const DI = { "20,0": 15.4, "20,1": 13.2, "25,0": 19.4, "32,0": 26.2 }, DT = { 34: 30.8, 48: 44.2, 60: 56, 75: 70.6, 110: 103.6, 160: 152 };
  const NHIET_LANH = 25, NHIET_DAT = 65;
  const kc = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const nhoNhat = (n, f) => { let t = 0, v = Infinity; for (let i = 0; i < n; i++) { const x = f(i); if (x < v) { v = x; t = i; } } return t; };
  const tong = a => a.reduce((x, y) => x + y, 0);
  function tren(p, a, b) {
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2;
    const t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / L2)) : 0;
    return [t, kc(p, [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t])];
  }

  /* Đồ thị từ các đoạn thẳng: tự nối chỗ chạm nhau */
  class DoThi {
    constructor(tol = .03) { this.N = []; this.E = []; this.tol = tol; }
    nut(p) { for (let i = 0; i < this.N.length; i++) if (kc(p, this.N[i]) < this.tol) return i; return this.N.push(p) - 1; }
    dung(doan) {
      const dau = doan.flatMap(([a, b]) => [a, b]), co = new Set(), khoa = (u, v) => u < v ? u + "," + v : v + "," + u;
      for (const [a, b, nh] of doan) {
        if (kc(a, b) < 1e-4) continue;
        const cat = [[0, a], [1, b]];
        for (const p of dau) { const [t, d] = tren(p, a, b); if (d < this.tol && 0 < t && t < 1 && kc(p, a) > this.tol && kc(p, b) > this.tol) cat.push([t, p]); }
        cat.sort((x, y) => x[0] - y[0]);
        const ns = cat.map(c => this.nut(c[1]));
        for (let i = 1; i < ns.length; i++) { const u = ns[i - 1], v = ns[i]; if (u !== v && !co.has(khoa(u, v))) { co.add(khoa(u, v)); this.E.push([u, v, nh]); } }
      }
      this.K = this.N.map(() => []);
      this.E.forEach(([u, v], i) => { this.K[u].push([v, i]); this.K[v].push([u, i]); });
      return this;
    }
    cay(goc) {
      const n = this.N.length, d = Array(n).fill(Infinity), cha = Array(n).fill(null), xong = Array(n).fill(false); d[goc] = 0;
      for (;;) {
        let u = -1; for (let i = 0; i < n; i++) if (!xong[i] && d[i] < Infinity && (u < 0 || d[i] < d[u])) u = i;
        if (u < 0) break; xong[u] = true;
        for (const [v, e] of this.K[u]) { const y = d[u] + kc(this.N[u], this.N[v]); if (y < d[v]) { d[v] = y; cha[v] = [u, e]; } }
      }
      this.d = d; this.cha = cha; return this;
    }
    gan(p) { let t = [9, null]; this.d.forEach((x, i) => { if (x < Infinity) { const k = kc(p, this.N[i]); if (t[1] === null || k < t[0]) t = [k, i]; } }); return t; }
    duong(n) { const r = []; while (this.cha[n]) { const [u, e] = this.cha[n]; r.push([u, n, e]); n = u; } return r.reverse(); }
  }

  class Nha {
    constructor(D) {
      this.D = D; this.T = {}; this.C = {}; this.V = {};
      for (const t of D.T) this.T[t.id] = t; for (const c of D.C) this.C[c.m] = c; for (const v of D.V) this.V[v.id] = v;
      this.dungDien(); this.dungNuoc(); this.datLai();
    }

    /* ---------- dựng mạng ---------- */
    dungDien() {
      this.G = {}; this.dt = {}; this.ho = [];
      for (const m in this.C) {
        const g = new DoThi(.012).dung(this.D.DAY.filter(s => s.no === +m).flatMap(s => s.segs.map(([a, b]) => [a, b, s.n])));
        let top = g.N.map((p, i) => i).filter(i => Math.abs(g.N[i][0] - 4.545) < .01 && Math.abs(g.N[i][2] - 2.265) < .01);
        if (!top.length) top = [nhoNhat(g.N.length, i => kc(g.N[i], [4.545, 7.02, 2.05]))];   // M17 đi ngang trong tường sang hộp bên cạnh
        for (const a of top.slice(1)) { g.K[top[0]].push([a, -1]); g.K[a].push([top[0], -1]); }
        this.G[m] = g.cay(top[0]);
      }
      for (const t of this.D.T) {
        if (t.m === null) { this.dt[t.id] = null; continue; }
        const r = [];
        for (const p of t.pts) { const [d, n] = this.G[t.m].gan(p); if (d > .3) this.ho.push([t.id, d]); else r.push([n, this.G[t.m].d[n]]); }
        this.dt[t.id] = r.length ? r : null;
      }
      this.Lng = tong(this.D.NG.slice(1).map((b, i) => kc(this.D.NG[i], b)));
    }

    dungNuoc() {
      const cap = this.D.CAP; this.pho = ["L1", "L1a vòi sân"];
      const mang = (loc, them = []) => { const sg = []; cap.forEach((r, i) => { if (loc(r)) for (let k = 1; k < r.pts.length; k++) sg.push([r.pts[k - 1], r.pts[k], i]); }); return new DoThi().dung(sg.concat(them)); };
      const lanh = r => !r.hot && !this.pho.includes(r.n), goc = (g, p) => g.cay(nhoNhat(g.N.length, i => kc(g.N[i], p))), BD = [3.75, 10.55, 4.10];
      this.W = goc(mang(r => lanh(r) && !r.n.startsWith("L2v"), [[[3.12, 10.70, 3.98], [3.12, 10.96, 4.12], "bom"]]), BD);   // bơm chạy: van một chiều đóng ống vòng
      this.Wv = goc(mang(lanh), BD); this.Wht = this.Wv;                                                                  // bơm nghỉ: nước đi ống vòng
      this.iVan = cap.findIndex(r => r.n.startsWith("L2v"));
      this.P = goc(mang(r => this.pho.includes(r.n)), [3.2, .35, -.3]);
      this.H = {};
      for (const [k, dau, bn] of [["1", [1.337, 10.01, 2.42], "L4b bình nóng WC chung"], ["2", [6.249, 10.25, 2.42], "L9b bình nóng WC khép kín"]]) {
        const ten = k === "1" ? ["N1", "N2"] : ["N3", "N4"];
        this.H[k] = [goc(mang(r => r.hot && ten.includes(r.n.slice(0, 2))), dau), this.cuoi(this.W, bn), this.cuoi(this.Wv, bn)];
      }
      this.noi = {}; this.dut = [];
      for (const v of this.D.V) {
        const n = this.cuoi(v.id === "vs" ? this.P : this.W, v.l); this.noi[v.id] = [n, null];
        if (n === null || v.id !== "vs" && this.cuoi(this.Wv, v.l) === null) this.dut.push([v.id, "lạnh"]);
        if (v.n) { const h = this.cuoi(this.H[this.binh(v)][0], v.n); this.noi[v.id][1] = h; if (h === null) this.dut.push([v.id, "nóng"]); }
      }
      this.R = {}; for (const q of this.D.THOAT) this.R[q.n] = q;
      this.xuoi = { "D1": "D3", "D2": "D3", "D0 thông tắc": "D3", "D3": "D4", "D4": "D5", "D5": "BE", "BE": "T1", "T1": "T2 ra cống", "X2 sân giặt": "X1", "X4 thoát sàn WC chung": "X1", "X4b chậu rửa tay": "X4 thoát sàn WC chung", "X5": "X1", "X6": "X1", "X7 chậu WC khép kín": "X5", "X8 máy giặt": "X1", "X9 chậu giặt": "X1", "Ống xả cặn bồn": "Ống tràn bồn", "X1": "X1b", "X1b": "T2 ra cống", "R1": "X1b", "R2": "T2 ra cống" };
    }
    binh(v) { return v.phong === "WC chung" ? "1" : "2"; }
    cuoi(g, ten) { const p = this.D.CAP.find(r => r.n === ten).pts.at(-1), [d, n] = g.gan(p); return d < .05 ? n : null; }

    /* ---------- trạng thái ---------- */
    datLai() {
      this.tong = false; this.van = true; this.cb = {}; this.rc = { 1: true, 2: true }; this.bat = {}; this.mo = {};
      for (const m in this.C) this.cb[m] = true; for (const i in this.T) this.bat[i] = false; for (const i in this.V) this.mo[i] = 0;   // vòi: 0 khóa, 1 lạnh, 2 ấm
      this.bat.mo = this.bat.bo = this.bat.tl = true;
      this.xa = { bc1: 0, bc2: 0 }; this.ket = { bc1: 6, bc2: 6 };
      this.vBon = 850; this.tr = { 1: NHIET_LANH, 2: NHIET_LANH }; this.kwh = this.m3 = this.tg = 0;
      this.apPho = 15; this.cup = this.mua = this.bomHong = false; this.loiChap = this.loiRo = null; this.phao = this.tuGiam = true;
      this.nk = []; this.q = {}; this.p = {}; this.qn = {}; this.tran = this.doTran = 0; this.bom = false; this.qBom = this.nap = 0;
      this.xoaNhiet(); this.tinh();
    }
    xoaNhiet() { this.nh = { T: 0 }; for (const m in this.C) this.nh[m] = 0; }
    ghi(s) { this.nk.unshift([this.tg, s]); this.nk.length = Math.min(this.nk.length, 40); }
    coDien(m) { if (m === null || !this.tong || !this.cb[m]) return false; const r = this.C[m].rc; return r !== 1 && r !== 2 || this.rc[r]; }
    chay(i) {
      if (!this.bat[i] || !this.dt[i] || !this.coDien(this.T[i].m)) return false;
      if (i === "bo") return this.bom;
      if (i === "bn1" || i === "bn2") return this.tr[i.at(-1)] < NHIET_DAT - .5;
      return true;
    }
    cs(i) {
      if (i !== "ev" || !this.tuGiam) return this.T[i].w;
      let k = 0; for (const j in this.T) if (j !== "ev" && this.chay(j)) k += this.T[j].w / (this.T[j].pf ?? PF);
      const a = Math.min(32, TONG * .9 - k / U); return a >= 6 ? a * U : 0;
    }
    tinhDien() {
      this.Im = {}; this.Wm = {}; this.on = {}; for (const m in this.C) this.Im[m] = this.Wm[m] = 0;
      for (const { id: i, m, pf } of this.D.T) if (this.chay(i)) { const w = this.cs(i); if (w) { this.on[i] = w; this.Im[m] += w / U / (pf ?? PF); this.Wm[m] += w; } }
      this.I = tong(Object.values(this.Im)); this.Wt = tong(Object.values(this.Wm));
      this.Utu = this.tong ? U - this.I * (2 * this.Lng * RHO / 25 + Z_LUOI) : 0;
    }
    nganMach(i) { const L = Math.max(...this.dt[i].map(x => x[1])); return U / (Z_LUOI + 2 * RHO * this.Lng / 25 + 2 * RHO * L / this.C[this.T[i].m].s); }

    /* ---------- nước ---------- */
    static ton(q, d, L) { return q > 0 ? 1.3 * 10.67 * L * (q / 1000) ** 1.852 / (150 ** 1.852 * (d / 1000) ** 4.87) : 0; }   // Hazen-Williams C=150, cộng 30% cục bộ
    dk(nh) { const r = this.D.CAP[nh]; return DI[r.dn + "," + (r.hot ? 1 : 0)]; }
    /* lay: [nút, vòi, loại, q chuẩn, cao độ đầu vòi]. Trả về q, áp dư, lưu lượng từng đoạn */
    giai(g, H0, lay) {
      const path = lay.map(k => g.duong(k[0]).map(s => ({ s, k: s.join() }))), q = lay.map(() => 0), p = lay.map(() => 0); let f = new Map(), w = .5;
      for (let it = 0; it < 160; it++) {
        f = new Map(); path.forEach((ds, i) => { for (const { s, k } of ds) { const c = f.get(k); if (c) c.q += q[i]; else f.set(k, { u: s[0], v: s[1], e: s[2], q: q[i] }); } });
        for (const c of f.values()) { const nh = g.E[c.e][2]; c.h = nh === "bom" ? -BOM_H * (1 - c.q / BOM_Q) : Nha.ton(c.q, this.dk(nh), kc(g.N[c.u], g.N[c.v])) + (nh === this.iVan && g === this.Wv ? K_VAN * c.q * c.q : 0); }
        let sai = 0;
        lay.forEach(([, , , qc, zv], i) => { let h = 0; for (const { k } of path[i]) h += f.get(k).h; h = H0 - h - zv; p[i] = h; const m = qc * Math.min(1.5, Math.sqrt(Math.max(h, 0) / 5)); sai = Math.max(sai, Math.abs(m - q[i])); q[i] += w * (m - q[i]); });
        if (sai < 1e-4) break;
        if (it % 25 === 24) w *= .6;
      }
      return [q, p, [...f.values()]];
    }
    tinhNuoc() {
      const zb = 4.10 + .85 * this.vBon / BON, lay = [], lv = []; this.q = {}; this.qn = {}; this.p = {};
      for (const i in this.V) this.q[i] = this.qn[i] = 0;
      for (const v of this.D.V) {
        const i = v.id; if (i === "vs") continue;
        if (!(this.mo[i] || v.ket && this.ket[i] < 5.95) || !this.van || this.vBon < 8) continue;
        const [nl, nh] = this.noi[i], zv = v.roi ? v.roi[2] : 1, a = v.ket || this.mo[i] < 2 || nh === null ? 1 : .45;
        if (nl !== null) { lay.push([nl, i, "l", v.q * a, zv]); lv.push([this.cuoi(this.Wv, v.l), i, "l", v.q * a, zv]); }
        if (a < 1) { const [g, nb, nv] = this.H[this.binh(v)], z = zv + 2 + g.d[nh] * .15; lay.push([nb, i, "n", v.q * (1 - a), z]); lv.push([nv, i, "n", v.q * (1 - a), z]); }   // GIẢ ĐỊNH: bình nóng và ống nóng mất 2 m + 0,15 m mỗi mét ống
      }
      const co = this.coDien(14) && !this.bomHong; let L = lv, [qs, ps, f] = this.giai(this.Wv, zb, lv); this.Wht = this.Wv;
      this.bom = co && tong(qs) > BOM_CHAY;
      if (this.bom) { [qs, ps, f] = this.giai(this.W, zb, lay); this.Wht = this.W; L = lay; }
      this.fW = f;
      L.forEach(([, i, l], k) => { this.q[i] += qs[k]; this.p[i] = Math.min(this.p[i] ?? 99, ps[k]); if (l === "n") this.qn[i] = qs[k]; });
      this.qBom = tong(qs);
      const lp = [];
      if (!this.cup) {
        if (this.mo.vs && this.noi.vs[0] !== null) lp.push([this.noi.vs[0], "vs", "l", .2, .34]);
        if (this.vBon < BON * BON_CHUA || !this.phao) lp.push([this.cuoi(this.P, "L1"), "nap", "l", .35, 5.03]);
      }
      [qs, ps, this.fP] = this.giai(this.P, this.apPho, lp); this.nap = 0;
      lp.forEach(([, i], k) => { if (i === "nap") this.nap = qs[k]; else { this.q[i] = qs[k]; this.p[i] = ps[k]; } });
    }
    /* lưu lượng từng ống thoát (l/s) */
    xaNuoc() {
      const f = {}; for (const n in this.R) f[n] = 0;
      const rot = (n, x) => { while (n) { if (n in f) f[n] += x; n = this.xuoi[n]; } };
      for (const v of this.D.V) if (v.ket) { if (this.xa[v.id] > 0) rot(v.t, 1.5); } else if (v.t && this.q[v.id] > .003) rot(v.t, this.q[v.id]);
      if (this.mua) for (const r of ["R1", "R2"]) rot(r, 2.7);   // GIẢ ĐỊNH: mưa 150 mm/h trên khoảng 65 m² mỗi ống
      rot("Ống tràn bồn", this.tran); return f;
    }
    /* vận tốc trong ống tròn chảy lưng; q l/s, d mm */
    static vanToc(q, d, S, n = .011) {
      const D = d / 1000; S = Math.max(S, 1e-5);
      const tt = y => { const t = 2 * Math.acos(1 - 2 * y), A = D * D / 8 * (t - Math.sin(t)), R = A / (D * t / 2), v = R ** (2 / 3) * S ** .5 / n; return [A * v * 1000, v]; };
      const day = tt(.93); if (q >= day[0]) return day[1];
      let a = .001, b = .93; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (tt(m)[0] < q) a = m; else b = m; }
      return tt(b)[1];
    }

    /* ---------- chạy theo thời gian ---------- */
    nhay(m, ly) { this.cb[m] = false; this.nh[m] = 0; this.ghi(`Cầu dao M${m} (${this.C[m].ten}) nhảy: ${ly}`); }
    buoc(dt) { while (dt > 1e-6) { const h = Math.min(dt, 5); dt -= h; this._buoc(h); } }
    _buoc(h) {
      const co = (chu, n) => this.nk.slice(0, n).some(x => x[1].includes(chu));
      this.tg += h; this.tinh();
      if (this.loiChap && this.coDien(this.loiChap)) {
        const m = this.loiChap; let i = null, xa = -1;
        for (const j in this.T) if (this.T[j].m === m && this.dt[j]) { const d = Math.max(...this.dt[j].map(x => x[1])); if (d > xa) { xa = d; i = j; } }
        const k = this.nganMach(i); if (k > 10 * this.C[m].mcb) this.nhay(m, `chập mạch, dòng khoảng ${k.toFixed(0)} A`);
      }
      if (this.loiRo && this.coDien(this.loiRo)) {
        const m = this.loiRo, r = this.C[m].rc;
        if (r === 1 || r === 2) { this.rc[r] = false; this.ghi(`Chống giật RCCB ${r} nhảy vì mạch M${m} rò điện`); }
        else if (r === 16) { this.cb[m] = false; this.ghi(`RCBO riêng của mạch M${m} nhảy vì rò điện, các mạch khác vẫn chạy`); }
        else if (!co(`M${m} rò`, 3)) this.ghi(`NGUY HIỂM: mạch M${m} rò điện mà không có chống giật nào cắt`);
      }
      // nhiệt cầu dao: hằng số 180 s, nhảy ở 1,3 lần định mức kéo dài
      const hs = 1 - Math.exp(-h / 180);
      for (const m in this.C) { const r = this.Im[m] / this.C[m].mcb; this.nh[m] += (r * r - this.nh[m]) * hs; if (this.nh[m] > 1.69 && this.cb[m]) this.nhay(m, `quá tải ${this.Im[m].toFixed(0)} A trên cầu dao ${this.C[m].mcb} A`); }
      const r = this.I / TONG; this.nh.T += (r * r - this.nh.T) * hs;
      if (this.nh.T > 1.69 && this.tong) { this.tong = false; this.nh.T = 0; this.ghi(`CẦU DAO TỔNG nhảy: quá tải ${this.I.toFixed(0)} A trên ${TONG} A`); }
      this.kwh += this.Wt * h / 3.6e6;
      for (const k of ["1", "2"]) {
        const ph = k === "1" ? "WC chung" : "WC khép kín"; if ("bn" + k in this.on) this.tr[k] += 2500 * h / (30 * 4186);
        let qn = 0; for (const j in this.V) if (this.V[j].phong === ph) qn += this.qn[j];
        this.tr[k] = NHIET_LANH + (this.tr[k] - NHIET_LANH) * Math.exp(-(qn / 30 + 1.5e-6) * h);
      }
      for (const i in this.xa) if (this.xa[i] > 0) this.xa[i] = Math.max(0, this.xa[i] - h); else this.ket[i] = Math.min(6, this.ket[i] + this.q[i] * h);
      this.vBon = Math.max(0, this.vBon + (this.nap - this.qBom) * h); this.m3 += (this.nap + this.q.vs) * h / 1000; this.tran = this.doTran = 0;
      if (this.vBon > V_TRAN) { this.tran = Math.min(TRAN_MAX, (this.vBon - V_TRAN) / h); this.vBon -= this.tran * h; if (!co("tràn", 4)) this.ghi("Phao bồn mái hỏng: nước tràn theo ống ra sân giặt, thấy nước chảy thì khóa van lên bồn và thay phao"); }
      if (this.vBon > BON) { this.doTran = (this.vBon - BON) / h; this.vBon = BON; if (!co("TRẦN", 4)) this.ghi("BỒN MÁI TRÀN XUỐNG TRẦN NHÀ: nước vào nhiều hơn sức ống tràn"); }
      if (this.vBon < 8 && !co("cạn", 4)) this.ghi("Bồn mái đã cạn, các vòi hết nước");
      this.tinh();
    }
    xaBC(i) { if (this.ket[i] >= 4 && this.xa[i] <= 0) { this.xa[i] = 4; this.ket[i] = Math.max(0, this.ket[i] - 4.5); return true; } return false; }
    nhietVoi(i) { const q = this.q[i]; return q > 0 ? NHIET_LANH + (this.tr[this.binh(this.V[i])] - NHIET_LANH) * this.qn[i] / q : NHIET_LANH; }
    tinh() { this.tinhNuoc(); this.tinhDien(); return this; }
  }
  return { Nha, DoThi, tren, kc, DI, DT, TONG, BON, NHIET_DAT };
})();
