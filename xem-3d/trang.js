/* Giao diện trang xem 3D: chọn phần, hiện ẩn lớp, tìm món, cắt, đo, gửi liên kết */
"use strict";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const tao = (the, lop = "", trong = "") => { const e = document.createElement(the); if (lop) e.className = lop; if (trong !== "") e.innerHTML = trong; return e; };
const an = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const khongDau = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
const maHoa = s => khongDau(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const soVN = (x, n = 2) => (x < 0 ? "−" : "") + Math.abs(x).toFixed(n).replace(".", ","), cao = x => (x >= 0 ? "+" : "") + soVN(x);
const rongMay = matchMedia("(min-width:900px)");
const NEN_NHA = .45;

let V;                                    // máy vẽ
const S = { phan: null, tt: {}, kieu: 0, mach: null, phong: null, chon: null, cat: null, do: null, nhan: true };

/* ---------- Tải mô hình ---------- */
const TEN_TAI = { mong: "móng", than: "thân nhà", cua: "cửa", mai: "mái", dien: "điện", "cap-nuoc": "cấp nước", "thoat-nuoc": "thoát nước", "noi-that": "nội thất", san: "sân vườn" };
const hen = {}, dangTai = new Set();
self.NAP3D = (ma, chu) => hen[ma].nhan(chu);
function nap(ma) {
  if (!hen[ma]) {
    const h = hen[ma] = {};
    h.xong = new Promise((ok, loi) => {
      h.nhan = ok;
      const s = tao("script"); s.src = `mo-hinh/${ma}.js`; s.onerror = () => { delete hen[ma]; loi(Error("Không tải được phần " + TEN_TAI[ma])); }; document.head.append(s);
    }).then(bung).then(b => {
      const d = docMoHinh(b);
      V.them(ma, d, KE_NET[ma]);
      if (DAY_ONG[ma]) V.datDay(ma, DAY_ONG[ma]);
      chuanBi(ma, d);
    });
  }
  return hen[ma].xong;
}

/* Gom các món nhỏ của cùng một thứ (khung, kính, tay nắm...) thành một mục để bấm và tra cứu */
function chuanBi(ma, d) {
  d.muc = new Map();
  for (const m of d.mon) {
    let k = m.ten.split(" - ")[0].replace(/ (phụ kiện|vạch màu|cần gạt)$/, "");
    if (/^Ống (lạnh|nóng)$/.test(m.nhom)) k = k.replace(/ D\d+$/, "");
    if (/^Chi tiết \d+$/.test(k)) { const so = +k.slice(9), t = TEN_SO.find(([a, b]) => so >= a && so <= b); k = t ? t[2] : m.nhom; }
    k = k.replace(/^Mặt sáng /, "Downlight ").replace(/^Màn hình chuông$/, "Màn hình chuông cửa").replace(/^Nút chuông$/, "Nút chuông cổng").replace(/^Bơm$/, "Bơm tăng áp Panasonic A-130JAK").replace(/^Đèn gương$/, "Đèn gương WC khép kín").replace(/^Đèn thả$/, "Đèn thả bàn ăn").replace(/^Cửa kính sọc$/, "Cửa WC chung");
    m.muc = k; m.ma = ma;
    if (!d.muc.has(k)) d.muc.set(k, []);
    d.muc.get(k).push(m);
  }
  if (ma === "dien") {
    for (const m of d.mon) {
      const b = trongBang(m.muc), t = MACH_THEO_TEN.find(([r]) => r.test(m.muc));
      m.mach = (m.ten.match(/^M\d+(?= )/) || [])[0] || (b && b[4]) || (t && t[1]) || (/Mạng|Ống chờ cáp quang/.test(m.nhom + m.ten) ? "Mạng" : "");
      if (m.muc === "Ống xuống công tắc") m.mach = "M1 M2";
    }
    V.datMau("dien", m => m.nhom === "Ổ cắm và công tắc" ? mauMach(m.mach) : 0);
  }
}
const trongBang = k => BANG_DIEN.viTri[k] || BANG_DIEN.viTri[TEN_BANG[k]] || BANG_DIEN.viTri[k.replace(/^CT /, "Công tắc ")];
const mauMach = m => ({ M1: 0xF0B428, M2: 0xF0B428, M7: 0x2B79D6, M8: 0x2B79D6, M10: 0xD03B3B, M11: 0xD03B3B, M12: 0xD03B3B, M13: 0x8A50C7, M14: 0x8A50C7, M15: 0x8A50C7, M16: 0x8A50C7, M17: 0x1AA3B8, "Mạng": 0x1AA3B8 }[m] || (m ? 0x2F8C58 : 0));

/* ---------- Trạng thái hiện, mờ, ẩn ---------- */
const P = () => PHAN.find(p => p.ma === S.phan);
const K = () => (P().kieu || [])[S.kieu] || {};
const khop = (l, ma, m) => l.chon.some(([p, n, r]) => p === ma && (!n || n === m.nhom) && (!r || r.test(m.ten)));
const ttLop = l => S.tt[l.ten] ?? l.tt;
const laNha = l => /^Nhà/.test(l.ten);
const canPhan = () => [...new Set(P().lop.filter(l => ttLop(l) !== AN).flatMap(l => l.chon.map(c => c[0])))];
const boTran = () => S.phan === "phong" || K().boTran || K().tach;
const giua = m => [(m.hop[0] + m.hop[3]) / 2, (m.hop[1] + m.hop[4]) / 2, (m.hop[2] + m.hop[5]) / 2];
const phongHienTai = () => S.phong && PHONG.find(p => p[0] === S.phong);
const phongCua = c => (PHONG.find(p => c[0] > p[3][0] - .12 && c[0] < p[3][2] + .12 && c[1] > p[3][1] - .06 && c[1] < p[3][3] + .1) || [])[1];

/* Vật cao sát phía người nhìn thì ẩn đi để thấy trong phòng, đồ bày trên đó ẩn theo */
let THEO = [];
function canTam(ma, m, f) {
  const h = ma === "cua" ? khungCua(m) : m.hop, treo = h[2] > 1.25 && h[5] < 1.75; if (h[5] < 1.75 && !treo) return false;
  const [x0, y0, x1, y1] = f[3], [t, p, tr, s] = PHIA, d = ma === "cua" ? .05 : treo ? .04 : .32, mong = treo ? .25 : .8, a = h[3] - h[0], b = h[4] - h[1], doc = a < mong && a < b * 1.3, ngang = b < mong && b < a * 1.3;
  return !!(doc && (t && h[0] < x0 + d || p && h[3] > x1 - d - .2 * (x1 > 7.5)) || ngang && (tr && h[1] < y0 + d || s && h[4] > y1 - d - .25 * (y1 > 15)));
}
/* Cả bộ cửa (khung, cánh, kính, tay nắm) đi theo vị trí của khung */
function khungCua(m) { const ds = V.phan.cua.muc.get(m.muc); return (ds.find(x => /khung/.test(x.ten)) || m).hop; }
const TRONG_NGU_1 = PHONG.find(p => p[0] === "wc-ngu-1")[3];
function timTheo() {
  const f = phongHienTai(), d = V.phan["noi-that"]; if (!f || !d) { THEO = []; return; }
  const [x0, y0, x1, y1] = f[3]; THEO = d.mon.filter(m => { const c = giua(m); return c[0] > x0 - .12 && c[0] < x1 + .12 && c[1] > y0 - .12 && c[1] < y1 + .12 && m.hop[5] - m.hop[2] > .9 && canTam("noi-that", m, f); });
}

function trangThai(ma, m) {
  let r = AN;
  if (P().vanHanh) {
    if (/\(tắt\)$/.test(m.ten)) return AN;
    if (ma === "cap-nuoc" && /^Bồn inox/.test(m.ten)) r = -1;
    if (ma === "dien" && K().ma === "dem" && /Ống luồn|Cáp ngầm|Nguồn vào|Mạng/.test(m.nhom)) return AN;
  }
  const bonMo = r < 0; r = AN;
  for (const l of P().lop) if (khop(l, ma, m)) r = Math.max(r, ttLop(l));
  if (!r) return AN;
  if (bonMo) return MO;
  if (ma === "dien" && S.mach && r === RO) {
    if (!m.mach.split(" ").includes(S.mach)) r = m.nhom === "Tủ điện" && !/^M\d/.test(m.ten) || /^(Nguồn vào)$/.test(m.nhom) ? RO : /Ống luồn|Cáp ngầm|Mạng/.test(m.nhom) ? AN : MO;
  }
  if (boTran()) {
    if (ma === "than" && m.nhom === "Trần thạch cao") return AN;
    if (ma === "noi-that" && m.hop[2] > 2.62) return AN;
    if (ma === "noi-that" && m.hop[2] > 2.1 && S.phan === "phong" && !S.phong) return AN;
  }
  const f = phongHienTai();
  if (f) {
    const [x0, y0, x1, y1] = f[3], c = giua(m), h = ma === "cua" ? khungCua(m) : m.hop, aoChung = /^Quần áo/.test(m.ten);
    if (aoChung) return /^ngu/.test(f[0]) ? r : AN;
    if (f[0] === "ngu-1" && ma === "noi-that" && c[0] > TRONG_NGU_1[0] && c[1] < TRONG_NGU_1[3]) return AN;
    if (ma === "noi-that" && !(c[0] > x0 - .03 && c[0] < x1 + .03 && c[1] > y0 - .03 && c[1] < y1 + .03)) return AN;
    if (ma === "noi-that" && THEO.some(q => q !== m && c[0] > q.hop[0] - .03 && c[0] < q.hop[3] + .03 && c[1] > q.hop[1] - .03 && c[1] < q.hop[4] + .03 && h[2] > .6)) return AN;
    const hd = ma === "cua" ? .12 : .24;
    if (/dien|nuoc|cua/.test(ma) && !(h[3] > x0 - hd && h[0] < x1 + hd && h[4] > y0 - hd && h[1] < y1 + hd)) return AN;
    if (ma === "san") return AN;
    if ((ma === "noi-that" || ma === "cua") && canTam(ma, m, f)) return AN;
  }
  return r;
}

/* Trong phòng: tường phía người nhìn được bỏ đi, xoay tới đâu tường mở tới đó */
let PHIA = [0, 0, 0, 0];
const TUONG_PHAI = [1, .0338, 0, 8.135], TUONG_SAU = [.0616, 1, 0, 15.963];   // mặt trong hai bức tường xiên theo ranh đất
function truocVe() {
  const f = phongHienTai(), cat = S.cat ?? (S.phan === "phong" && !f ? P().cat : null);
  if (f) {
    const [x0, y0, x1, y1] = f[3], e = V.truc().mat, xp = x1 > 7.5, ys = y1 > 15 && f[0] !== "san-giat" || f[0] === "san-giat";
    const vuot = (p, m) => e[0] * p[0] + e[1] * p[1] > p[3] + m;
    const moi = [e[0] < x0, xp ? vuot(TUONG_PHAI, 0) : e[0] > x1, e[1] < y0, ys ? vuot(TUONG_SAU, 0) : e[1] > y1].map(Number);
    const doi = moi.some((v, i) => v !== PHIA[i]); PHIA = moi;
    const [t, p, tr, s] = moi, tren = Math.min(cat ?? 9, e[2] > 3.4 ? 3.38 : 9);
    for (const [ma, d] of Object.entries(V.phan)) {
      if (ma === "than") {
        d.hop0 = [x0 + (t ? .06 : -.05), y0 + (tr ? .06 : -.05), NEN_NHA - .12]; d.hop1 = [xp ? 9 : x1 - (p ? .06 : -.05), ys ? 17 : y1 - (s ? .06 : -.05), tren];
        d.phang = [xp ? [...TUONG_PHAI.slice(0, 3), TUONG_PHAI[3] - (p ? .06 : -.05)] : null, ys ? [...TUONG_SAU.slice(0, 3), TUONG_SAU[3] - (s ? .06 : -.05)] : null];
      } else { const r = ma === "noi-that" ? .6 : .26; d.hop0 = [x0 - r, y0 - r, -3]; d.hop1 = [x1 + r, y1 + r, cat ?? 4]; d.phang = null;
        if (f[0] === "lam-viec" && ma === "noi-that") { d.hop0 = [x0 + (t ? .03 : -r), y0 + (tr ? .03 : -r), -3]; d.hop1 = [x1 - (p ? .06 : -r), y1 - (s ? .03 : -r), cat ?? 4]; } }
      d.matCat = ma === "than";
      // WC nằm gọn trong góc phòng ngủ 1: bỏ ra, vách nào quay lưng về người nhìn thì bỏ luôn
      d.bo = f[0] === "ngu-1" ? [[e[0] > TRONG_NGU_1[0] ? 6.02 : TRONG_NGU_1[0] - .01, -9, -9], [99, e[1] < TRONG_NGU_1[3] ? 11.93 : TRONG_NGU_1[3] + .01, 99]] : null;
    }
    if (doi) { timTheo(); V.datTrang("noi-that", m => trangThai("noi-that", m)); V.datTrang("cua", m => trangThai("cua", m)); V.doiBong = true; }
    if (doi) V.hen = V.hen || 0;
  } else for (const [ma, d] of Object.entries(V.phan)) {
    d.hop0 = [-1e3, -1e3, -1e3]; d.hop1 = [1e3, 1e3, cat ?? 1e3]; d.phang = d.bo = null;
    d.matCat = cat !== null && /than|mong|cua|thoat|mai|noi-that/.test(ma);
  }
}

function apDung() {
  if (!P()) return;
  timTheo();
  for (const [ma, d] of Object.entries(V.phan)) {
    V.datTrang(ma, m => trangThai(ma, m));
    if (/nuoc|mong/.test(ma)) { const ls = P().lop.filter(l => l.mau); V.datMau(ma, m => { const l = ls.find(l => khop(l, ma, m)); return l && !/Tấm|Lớp|Ga thoát|Nắp thông/.test(m.ten) ? l.mau : ma === "mong" || S.phan === "tat-ca" || !l ? mauChung(ma, m) : 0; }); }
  }
  const p = P(); V.datTam = p.dat !== undefined && !K().tach && ttLop({ ten: "Móng", tt: AN }) === AN && !(S.phan === "tat-ca" && ["Thoát nước", "Cấp nước"].some(t => S.tt[t] === RO)) ? [4.1, 7.6, p.dat - .012, 26] : null;
  V.doiBong = true; V.can(); veNhan();
  if (p.vanHanh) VH.sauApDung();
}
/* Khi xem chung nhiều hệ, ống vẫn giữ màu theo loại */
const mauChung = (ma, m) => ma === "cap-nuoc" ? (m.nhom === "Ống lạnh" ? M_LANH : m.nhom === "Ống nóng" ? M_NONG : 0)
  : ma === "thoat-nuoc" ? (m.nhom === "Nước mưa" ? M_MUA : m.nhom === "Ống phân" ? (RA_CONG.test(m.ten) ? M_RA : M_PHAN) : m.nhom === "Thoát sàn, chậu, bếp" ? (/^Ga thoát/.test(m.ten) ? 0 : M_THOAT) : 0) : 0;

function hopNhin() {
  if (K().hop) return K().hop;
  const f = phongHienTai();
  if (f) return [f[3][0], f[3][1], NEN_NHA, f[3][2], f[3][3], 3.3];
  const ds = P().khung ? P().khung.map(m => V.phan[m]).filter(Boolean) : [];
  const nh = ds.length ? ds : Object.values(V.phan), h = [];
  for (const d of nh) for (const m of d.mon) if ((!P().khungLop || P().khungLop.test(m.nhom)) && (d.trang[m.i] === RO || ds.length && d.trang[m.i])) { const l = K().tach ? TACH[d.ma] : 0; h.push([m.hop[0], m.hop[1], m.hop[2] + l, m.hop[3], m.hop[4], m.hop[5] + l]); }
  if (K().tach) { const r = []; for (const d of Object.values(V.phan)) for (const m of d.mon) if (d.trang[m.i] === RO && d.ma !== "san") r.push([m.hop[0], m.hop[1], m.hop[2] + TACH[d.ma], m.hop[3], m.hop[4], m.hop[5] + TACH[d.ma]]); return r.length ? r : [0, 0, 0, 8, 16, 6]; }
  if (P().khungThem && !K().khungGon) h.push(P().khungThem);
  return h.length ? h : [0, 0, 0, 8, 16, 5];
}
function gocNhin() { const f = phongHienTai(); return f ? { quay: f[4] ?? .5, nghieng: .92 } : { ...P().goc, ...K().goc }; }
function vungTrong() {
  const c = s => $(s).getBoundingClientRect();
  V.vung = rongMay.matches ? [c("#phan").right, 0, innerWidth - c("#bang").left, 60] : [0, 56, 62, innerHeight - (P().vanHanh && $("#keo-bang").getAttribute("aria-expanded") === "true" ? c("#bang").top : $("#phan").getBoundingClientRect().top - 50)];
}
function nhinVe(ms = 750, goc = gocNhin(), f = 30 * RAD) {
  vungTrong();
  V.bay(V.khung(hopNhin(), goc.quay, goc.nghieng, f, K().tach ? .97 : S.phong ? .96 : .92), ms, K().tach ? TACH : {});
}

/* ---------- Chọn phần ---------- */
let lanMo = 0;
async function moPhan(ma, o = {}) {
  const lan = ++lanMo, dau = !S.phan;
  Object.assign(S, { phan: ma, tt: {}, kieu: 0, mach: null, phong: null, chon: null, cat: null });
  if (o.kieu !== undefined) S.kieu = o.kieu;
  if (o.mach) S.mach = o.mach;
  if (o.phong) S.phong = o.phong;
  if (P().vanHanh) VH.vao(); else VH.ra();
  apKieu(); dongHop(); tatDo(); V.datChon([]);
  $$("#ds-phan button").forEach(b => b.setAttribute("aria-current", b.dataset.ma === ma));
  cuonNut(dau);
  vienBang(); ghiDuong();
  if (P().vanHanh && !rongMay.matches) moBang(true);
  await taiVaVe(lan, dau ? 0 : 750, dau);
}
function cuonNut(ngay) { const n = $(`#ds-phan [data-ma="${S.phan}"]`); if (!rongMay.matches && n) n.parentElement.scrollTo({ left: n.offsetLeft - innerWidth / 2 + n.offsetWidth / 2, behavior: ngay ? "auto" : "smooth" }); }
function apKieu() {
  const k = K(); S.tt = { ...(k.tt || {}) };
  if (k.chi) for (const l of P().lop) S.tt[l.ten] = laNha(l) || l.ten === "Nhà" ? MO : k.chi.includes(l.ten) ? RO : AN;
}
async function taiVaVe(lan, ms = 750, dau, bay = true) {
  const can = canPhan(), nang = can.filter(m => m === "san" || m === "noi-that").filter(m => !V.phan[m]), nhe = can.filter(m => !nang.includes(m) && !V.phan[m]);
  const bao = t => { for (const m of t) dangTai.add(m); baoTai(); }, tha = t => { for (const m of t) dangTai.delete(m); baoTai(); };
  try {
    bao(nhe); await Promise.all(nhe.map(nap)); tha(nhe);
    if (lan !== lanMo) return;
    const doiNang = nang.length && P().khung && P().khung.some(m => nang.includes(m));
    if (!doiNang || nhe.length || can.some(m => V.phan[m])) { apDung(); if (bay && !doiNang) nhinVe(ms); if (dau) V.can(); document.body.classList.toggle("dang-tai", !can.some(m => V.phan[m])); if (dau) baoLan(); }
    if (nang.length) {
      bao(nang); await Promise.all(nang.map(nap)); tha(nang);
      if (lan !== lanMo) return;
      apDung(); if (bay && doiNang) nhinVe(ms);
    }
    document.body.classList.remove("dang-tai");
    danhSach();
    if (dau) setTimeout(async () => { for (const m of ["than", "cua", "mai", "mong", "dien", "cap-nuoc", "thoat-nuoc"]) await nap(m).catch(() => {}); apDung(); }, 1500);
  } catch (e) {
    tha([...nhe, ...nang]); document.body.classList.remove("dang-tai");
    thongBao(`${an(e.message)}. Kiểm tra mạng rồi bấm lại vào phần này.`, 6000);
  }
}
function baoTai() { if (dangTai.size) thongBao("Đang tải " + [...dangTai].map(m => TEN_TAI[m]).join(", ") + "…", 0); else if ($("#bao").dataset.tai) thongBao(""); $("#bao").dataset.tai = dangTai.size ? 1 : ""; }
function baoLan() { document.body.classList.remove("dang-tai"); }

let hanBao;
function thongBao(chu, ms = 3200) { const b = $("#bao"); clearTimeout(hanBao); if (chu) b.innerHTML = chu; b.classList.toggle("hien", !!chu); if (chu && ms) hanBao = setTimeout(() => b.classList.remove("hien"), ms); }

/* ---------- Bảng thông tin ---------- */
const bangSo = ds => `<table class="so">${ds.map(([a, b]) => `<tr><td>${an(a)}</td><td>${an(b)}</td></tr>`).join("")}</table>`;
function vienBang() {
  $("#keo-bang i").firstChild.data = P().vanHanh ? "Bảng công tắc" : "Chi tiết";
  if (P().vanHanh) return VH.bang();
  const p = P(), b = $("#than-bang"), kh = p.kieu || [], mo = (t, s, ten = "") => `<details ${s ? "open" : ""} ${ten ? `id="${ten}"` : ""}><summary>${t}</summary><div>`;
  let h = `<div id="the-mon"></div><h2>${p.ten}</h2><p>${an(p.mo)}</p>`;
  if (p.canhBao) h += `<div class="canh-bao">${an(p.canhBao)}</div>`;
  if (p.phong) h += `<div class="phong" id="chon-phong"><button class="ca" data-phong="">Cả nhà, nhìn từ trên</button>${PHONG.map(f => `<button data-phong="${f[0]}">${f[1]}<small>${f[2]}</small></button>`).join("")}</div>`;
  if (kh.length) h += `<div class="kieu" id="kieu">${kh.map((k, i) => `<button class="chip" data-kieu="${i}">${k.ten}</button>`).join("")}</div>`;
  if (p.mach) h += mo("Từng mạch điện", true) + `<ul class="chu-thich">${p.chuThich.map(c => `<li><i style="background:${c[1]}"></i>${c[0]}</li>`).join("")}</ul><div class="mach" id="mach">${BANG_DIEN.mach.map(m => `<button data-mach="${m[0]}" aria-pressed="false"><b>${m[0]}</b><span>${an(m[1])}<small>Cầu dao ${soGon(m[3])}A, dây ${soGon(m[4])} mm²</small></span></button>`).join("")}</div></div></details>`;
  h += mo("Hiện, làm mờ hoặc ẩn từng lớp", !p.mach) + `<div id="lop">${p.lop.map((l, i) => `<div class="lop">${l.mau ? `<i style="background:#${l.mau.toString(16).padStart(6, "0")}"></i>` : ""}<span id="lop-${i}">${l.ten}</span><div class="ba" role="radiogroup" aria-labelledby="lop-${i}">${[["Rõ", RO], ["Mờ", MO], ["Ẩn", AN]].map(([t, v]) => `<button role="radio" data-lop="${i}" data-tt="${v}">${t}</button>`).join("")}</div></div>`).join("")}</div></div></details>`;
  if (p.bang) h += mo("Số liệu chính", !p.mach) + bangSo(p.bang) + (p.bang2 ? `<p class="so-ten">${p.bang2[0]}</p>${bangSo(p.bang2[1])}` : "") + `</div></details>`;
  if (p.luuY) h += mo("Lưu ý khi làm", true) + `<ul class="luu-y">${p.luuY.map(l => `<li>${an(l)}</li>`).join("")}</ul></div></details>`;
  h += mo("Tìm từng món", false, "tim-mon") + `<label class="tim"><svg><use href="#i-tim"/></svg><input type="search" placeholder="Gõ tên, ví dụ ${VI_DU[p.ma] || "cửa"}" aria-label="Tìm món trong phần này"></label><div class="mon" id="mon"></div></div></details>`;
  h += `<p class="cuoi">Cao độ tính bằng mét, mặt sân trước là 0,00, nền nhà +0,45. Kích thước bằng mm. Bản vẽ sơ bộ, chưa thay cho hồ sơ thiết kế có chữ ký. Số đo trên hình khác số trong bảng thì theo bảng. Đo lại tại chỗ trước khi cắt, đục, đặt hàng.</p>`;
  b.innerHTML = h; b.scrollTop = 0;
  $("#tim-mon").addEventListener("toggle", danhSach);
  $("#tim-mon input").addEventListener("input", danhSach);
  capNhatBang();
}
const VI_DU = { dien: "ổ tủ lạnh", "cap-nuoc": "van", "thoat-nuoc": "bể", mong: "giằng", mai: "máng", cua: "ngủ 1", than: "lanh tô", san: "cổng", phong: "giường" };
const soGon = x => String(x).replace(".", ",");
function capNhatBang() {
  $("#ten-phan").textContent = S.phong ? phongHienTai()[1] : S.mach ? `Điện, mạch ${S.mach}` : S.kieu ? `${P().ngan || P().ten}: ${K().ten.toLowerCase()}` : P().ten;
  $$("#kieu button").forEach((b, i) => b.setAttribute("aria-pressed", i === S.kieu));
  $$("#mach button").forEach(b => b.setAttribute("aria-pressed", b.dataset.mach === S.mach));
  $$("#chon-phong button").forEach(b => b.setAttribute("aria-pressed", b.dataset.phong === (S.phong || "")));
  $$("#lop button").forEach(b => { const c = ttLop(P().lop[b.dataset.lop]) === +b.dataset.tt; b.setAttribute("aria-checked", c); b.tabIndex = c ? 0 : -1; });
}
function danhSach() {
  const o = $("#mon"), t = $("#tim-mon"); if (!o || !t.open) return;
  const q = khongDau($("#tim-mon input").value.trim()), f = phongHienTai(); let h = "", dem = 0;
  P().lop.forEach((l, i) => {
    if (laNha(l) || ttLop(l) === AN) return;
    const dong = [], co = new Set();
    for (const [ma] of l.chon) { const d = V.phan[ma]; if (!d) continue; for (const m of d.mon) { const k = ma + "|" + m.muc; if (co.has(k) || !khop(l, ma, m) || f && !d.trang[m.i]) continue; co.add(k); const b = ma === "dien" && trongBang(m.muc), phu = b ? b[0] : ""; if (q && !khongDau(tenMuc(m) + " " + phu + " " + l.ten + " " + (b ? b[1] + " " + b[4] : "")).includes(q)) continue; dong.push(`<button data-mon="${an(k)}" aria-pressed="${S.chon === k}">${an(tenMuc(m))}<small>${an(phu)}</small></button>`); } }
    if (dong.length) { dem += dong.length; h += `<h3>${l.ten}</h3>${dong.slice(0, 80).join("")}`; }
  });
  o.innerHTML = dem ? h : `<p class="trong">${q ? "Không có món nào khớp. Thử gõ ngắn hơn, hoặc đổi lớp sang Rõ." : "Các lớp đang ẩn. Đổi lớp sang Rõ để thấy danh sách."}</p>`;
}
const tenMuc = m => { const ds = V.phan[m.ma].muc.get(m.muc), d = ds.find(x => / D\d+$/.test(x.ten) && x.ten.startsWith(m.muc)); return (d ? d.ten : m.muc).replace(/^CT /, "Công tắc ").replace(/^Downlight /, "Đèn âm trần ").replace("WC khép kín", "WC ngủ 1").replace(/^Bếp ăn/, "bếp"); };

/* ---------- Món đang chọn ---------- */
function chonMon(k, bayToi) {
  S.chon = k;
  const the = $("#the-mon"); the.className = k ? "the-mon" : ""; the.innerHTML = "";
  $$("#mon button").forEach(b => b.setAttribute("aria-pressed", b.dataset.mon === k));
  if (!k) { V.datChon([]); return; }
  const [ma, muc] = [k.slice(0, k.indexOf("|")), k.slice(k.indexOf("|") + 1)], ds = V.phan[ma].muc.get(muc);
  V.datChon(ds);
  const h = gopHop(ds.map(m => m.hop)), m0 = ds.find(m => m.tt.sp) || ds[0], ro = [], b = ma === "dien" && trongBang(muc), mach = ma === "dien" && BANG_DIEN.mach.find(x => x[0] === ds[0].mach);
  const them = (a, c) => { if (c !== undefined && c !== "" && c !== null) ro.push([a, String(c)]); };
  if (b) { them("Mã trên bản vẽ", b[0]); them("Phòng", b[1]); them("Loại", b[2]); them("Cao từ mặt sàn", typeof b[3] === "number" ? soVN(b[3]) + " m" : b[3]); them("Dùng cho", b[5]); }
  if (mach) { them("Mạch", `${mach[0]}, ${mach[1].charAt(0).toLowerCase() + mach[1].slice(1)}`); them("Cầu dao, dây", `${soGon(mach[3])}A, ${soGon(mach[4])} mm²`); them("Chống giật", mach[2]); }
  const ong = ma === "thoat-nuoc" && ONG_THOAT[(muc.match(/^[A-Z]\d+b?(?= )/) || [])[0]];
  if (ong) { them("Dùng cho", ong[0]); them("Cỡ ống", ong[1]); them("Dài", ong[2] + " m"); them("Đáy ống đầu, cuối", ong[3] + ", " + ong[4]); them("Độ dốc", ong[5]); }
  for (const [ten, khoa] of [["Sản phẩm", "sp"], ["Kích thước", "kt"]]) {
    const gt = [...new Set(ds.filter(m => m.tt[khoa]).map(m => m.tt[khoa]))];
    if (gt.length && !(ong && khoa === "kt")) { if (gt.length > 1 && ds.length > 1) ds.filter(m => m.tt[khoa]).slice(0, 5).forEach(m => them(khoa === "kt" ? (m.ten.split(" - ")[1] || "Kích thước").replace(/^./, c => c.toUpperCase()) : (m.ten.split(" - ")[1] || "") + " (loại)", m.tt[khoa])); else them(ten, gt[0]); }
  }
  if (!ds.some(m => m.tt.kt)) them("Phủ bì, ngang × sâu × cao", [0, 1, 2].map(i => Math.round((h[i + 3] - h[i]) * 1000)).join(" × "));
  them("Cao độ đáy, đỉnh", cao(h[2]) + ", " + cao(h[5]));
  if (!b && h[2] > NEN_NHA + .02 && !/mai|san/.test(ma)) them("Đáy cao hơn nền nhà", soVN(h[2] - NEN_NHA) + " m");
  if (!b) { const p = phongCua([0, 1].map(i => (h[i] + h[i + 3]) / 2)); if (p && /dien|nuoc|noi-that/.test(ma) && h[3] - h[0] < 2.5 && h[4] - h[1] < 2.5) them("Phòng", p); }
  if (ma === "mong") them("Lưu ý", "sơ bộ, chờ kỹ sư ký");
  the.innerHTML = `<header><div style="flex:1"><h3>${an(tenMuc(m0))}</h3><p>${an(m0.nhom)}</p></div><button class="dong" aria-label="Bỏ chọn"><svg><use href="#i-dong"/></svg></button></header>${bangSo(ro)}`;
  $("#than-bang").scrollTop = 0;
  if (!rongMay.matches) moBang(true);
  if (bayToi) {
    const t = V.phan[ma].lech[2], lon = [0, 1, 2].map(i => Math.max(.9, (h[i + 3] - h[i]) * 1.25)), g = [0, 1, 2].map(i => (h[i] + h[i + 3]) / 2), hop = [...g.map((x, i) => x - lon[i] / 2), ...g.map((x, i) => x + lon[i] / 2)]; hop[2] += t; hop[5] += t;
    vungTrong(); if (!rongMay.matches) V.vung[3] = innerHeight - $("#bang").getBoundingClientRect().top;
    V.bay(V.khung(hop, V.cam.quay, kep(V.cam.nghieng, -.4, 1.1), 30 * RAD, .62), 700);
  }
}
function moBang(mo) { $("#keo-bang").setAttribute("aria-expanded", mo); if (V && S.phan && P().vanHanh) { vungTrong(); V.can(); } }

/* ---------- Tên trên hình ---------- */
let dsNhan = [];
function neo(d, m) {
  if (!m.neo) { const g = giua(m), [s, n] = m.mo[1] ? m.mo : m.kinh, c = d.chi[m.mo[1] ? 0 : 1]; let tot = 1e9; for (let i = s; i < s + n; i++) { const q = [0, 1, 2].map(k => d.p[c[i] * 6 + k] * d.buoc + d.lo[k]), r = (q[0] - g[0]) ** 2 + (q[1] - g[1]) ** 2 + (q[2] - g[2]) ** 2; if (r < tot) { tot = r; m.neo = q; } } }
  return m.neo;
}
function veNhan() {
  const o = $("#nhan"), ds = [];
  if (S.nhan) {
    if (P().vanHanh) ds.push(...VH.nhan());
    else if (K().tach) for (const [ma, ten, toi, z] of NHAN_TACH) ds.push({ p: [-.2, 2.2, z], lech: ma, ten, lop: "to", bam: () => moPhan(toi) });
    else if (S.phan === "phong" && !S.phong) for (const f of PHONG) ds.push({ p: [(f[3][0] + f[3][2]) / 2, (f[3][1] + f[3][3]) / 2, 1.1], ten: f[1], bam: () => chonPhong(f[0]) });
    else if (!S.mach) for (const [ma, r, ten, che] of NHAN[S.phan] || []) { if (che && ttLop(P().lop.find(l => l.ten === che)) === RO) continue; const d = V.phan[ma], m = d && d.mon.find(m => r.test(m.ten)); if (m && d.trang[m.i] === RO) ds.push({ p: neo(d, m), lech: ma, ten, bam: () => chonMon(ma + "|" + m.muc, true) }); }
    // phóng gần thì hiện mã ổ cắm, công tắc, đèn trên bản vẽ điện
    const d = V.phan.dien;
    if (d && (S.phan === "dien" || S.phong || S.mach) && !K().tach) for (const [k, ms] of d.muc) { const b = trongBang(k), m = ms[0]; if (b && d.trang[m.i] === RO) ds.push({ p: neo(d, m), lech: "dien", ten: b[0], lop: "nho", gan: S.mach ? 40 : 7.5, bam: () => chonMon("dien|" + k, false) }); }
  }
  o.innerHTML = "";
  dsNhan = ds.map(n => { const b = tao("button", n.lop || "", an(n.ten)); b.onclick = n.bam; b.tabIndex = -1; o.append(b); if (n.sau) n.sau(b); return { ...n, e: b }; });
  for (const n of dsNhan) { n.w = n.e.offsetWidth; n.h = n.e.offsetHeight; }
  datNhan();
}
function datNhan() {
  const cao = 2 * V.cam.xa * Math.tan(V.cam.goc / 2), [T, L, R, D] = V.vung, da = [], f = phongHienTai();
  for (const n of dsNhan) {
    let hien = !(n.gan && cao > n.gan || n.px && V.cao / cao < n.px || n.pxXa && V.cao / cao >= n.pxXa || n.loc && !n.loc());
    const d = n.lech && V.phan[n.lech];
    if (hien && d && (n.p[2] > d.hop1[2] || f && [0, 1].some(k => n.p[k] < d.hop0[k] || n.p[k] > d.hop1[k]))) hien = false;
    if (hien) {
      const [x, y, truoc] = V.chieu([n.p[0], n.p[1], n.p[2] + (d ? d.lech[2] : 0)]), c = n.lop === "nho" || n.lop === "ct" ? 7 : 14, a = x - n.w / 2, b = y - n.h - c;
      const o = [a - 4, b - 3, a + n.w + 4, b + n.h + 3];
      hien = truoc && a > T + 2 && a + n.w < V.rong - R - 2 && b > L + 2 && y < V.cao - D && !da.some(q => o[0] < q[2] && o[2] > q[0] && o[1] < q[3] && o[3] > q[1]);
      if (hien) { da.push(o); n.e.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px)`; }
    }
    if (n.cu !== hien) { n.e.style.visibility = hien ? "visible" : "hidden"; n.cu = hien; }
  }
  if (S.do) veDo();
}

/* ---------- Đo ---------- */
function tatDo() { S.do = null; document.body.classList.remove("dang-do"); $('[data-cu="do"]').setAttribute("aria-pressed", false); if (!dangTai.size) thongBao(""); }
function veDo() {
  const g = $("#do-ve"), c = g.querySelectorAll("circle"), l = g.querySelector("line"), p = S.do.map(q => V.chieu(q));
  c.forEach((e, i) => { e.style.display = p[i] ? "" : "none"; if (p[i]) { e.setAttribute("cx", p[i][0]); e.setAttribute("cy", p[i][1]); } });
  l.style.display = p[1] ? "" : "none";
  if (p[1]) { l.setAttribute("x1", p[0][0]); l.setAttribute("y1", p[0][1]); l.setAttribute("x2", p[1][0]); l.setAttribute("y2", p[1][1]); }
}
const mm = x => Math.round(x * 1000).toLocaleString("vi-VN");

/* ---------- Bấm vào mô hình ---------- */
function bamHinh(x, y) {
  dongHop();
  const uu = P().lop.filter(l => !laNha(l) && ttLop(l) === RO).flatMap(l => l.chon.map(c => c[0]));
  if (S.do) {
    const g = V.do(x, y); if (!g) return thongBao("Chưa trúng món nào. Bấm lên một cạnh hoặc một góc của mô hình.", 0);
    if (S.do.length > 1) S.do = [];
    S.do.push(V.batGoc(g));
    if (S.do.length === 2) { const [a, b] = S.do, d = tru(b, a); thongBao(`<b>${mm(Math.hypot(...d))} mm</b><br>ngang ${mm(Math.abs(d[0]))}, sâu ${mm(Math.abs(d[1]))}, cao ${mm(Math.abs(d[2]))}`, 0); } else thongBao("Bấm điểm thứ hai", 0);
    return veDo();
  }
  if (P().vanHanh) return VH.bam(x, y);
  const g = V.do(x, y, uu);
  if (!g) return chonMon(null);
  if (S.phan === "tat-ca" && K().tach) { const m = { "noi-that": "phong", san: "san" }[g.d.ma] || g.d.ma; return moPhan(m); }
  chonMon(g.d.ma + "|" + g.m.muc, false);
}
function chonPhong(ma) { S.phong = ma || null; S.chon = null; V.datChon([]); $("#the-mon").className = ""; $("#the-mon").innerHTML = ""; PHIA = [0, 0, 0, 0]; const f = phongHienTai(); if (f) { const g = gocNhin(), e = [Math.sin(g.quay), -Math.cos(g.quay)]; PHIA = [e[0] < 0, e[0] > 0, e[1] < 0, e[1] > 0].map(Number); } capNhatBang(); ghiDuong(); taiVaVe(++lanMo, 900); }

/* ---------- Đường dẫn ---------- */
function ghiDuong() { const k = K(); let d = S.phong || S.mach || (S.kieu ? maHoa(k.ten) : ""); history.replaceState(null, "", "#" + S.phan + (d ? "/" + d : "")); document.title = `${P().ten}${S.phong ? ", " + phongHienTai()[1].toLowerCase() : ""} | Xem nhà 3D từng phần`; }
function docDuong() {
  const [a, b = ""] = decodeURIComponent(location.hash.slice(1)).split("/"), p = PHAN.find(x => x.ma === a) || PHAN[0], o = {};
  if (b) { if (p.phong && PHONG.some(f => f[0] === b)) o.phong = b; else if (p.mach && BANG_DIEN.mach.some(m => m[0] === b.toUpperCase())) o.mach = b.toUpperCase(); else { const i = (p.kieu || []).findIndex(k => maHoa(k.ten) === b); if (i > 0) o.kieu = i; } }
  return [p.ma, o];
}
async function gui() {
  const u = location.href, t = `Nhà của Long Thảo: ${P().ten}`;
  if (navigator.share && matchMedia("(pointer:coarse)").matches) { try { await navigator.share({ title: t, url: u }); } catch { /* người dùng đóng bảng chia sẻ */ } return; }
  try { await navigator.clipboard.writeText(u); thongBao(`Đã chép liên kết phần ${P().ten}. Dán vào Zalo để gửi cho thợ.`); }
  catch { thongBao(`<span style="user-select:all">${an(u)}</span>`, 12000); }
}

/* ---------- Nút bấm ---------- */
const HINH_NUT = {
  nen: '<path d="M4 15 17 6l13 9M7 13.500V22h20v-8.500M2 22h30M8 25h4v3H8zM15 25h4v3h-4zM22 25h4v3h-4z"/>',
  "tat-ca": '<path d="M4 15 17 6l13 9-3 0V22H7v-7zM8 25h4v3H8zM15 25h4v3h-4zM22 25h4v3h-4z"/>', mai: '<path d="M3 15.500 17 6l14 9.500z"/>', "van-hanh": '<path d="M13.500 12.500v9l8-4.500z"/>', dien: '<path d="M18.500 10 13 17h4l-1.500 5L21 15h-4z"/>', phong: '<path d="M7 15h20v7H7zM14 15v7M20 15v4"/>', cua: '<path d="M14 15h6v7h-6z"/>', than: '<path d="M7 14h20v8H7z"/>', san: '<path d="M1.500 22v-5h5v5zM29 22v-3.500M29 18.500a2.500 3 0 1 1 .1 0z"/>',
  "cap-nuoc": '<path d="M17 11c2.500 3 3.800 4.800 3.800 6.700a3.800 3.800 0 0 1-7.600 0C13.200 15.800 14.500 14 17 11z"/>', "thoat-nuoc": '<path d="M9 22v3h14.500v-1.500l4 3-4 3V28H6v-6z"/>', mong: '<path d="M7 24h6v5H7zM14 24h6v5h-6zM21 24h6v5h-6z"/>',
};
function dungNut() {
  for (const p of PHAN) {
    const b = tao("button", "nut-phan", `<svg viewBox="0 0 34 34">${HINH_NUT.nen}<g class="m">${HINH_NUT[p.ma]}</g></svg><span><b>${p.ngan ? `<i class="dai">${p.ten}</i><i class="ngan">${p.ngan}</i>` : p.ten}</b><small>${p.phu}</small></span>`);
    b.dataset.ma = p.ma; b.onclick = () => { moBang(false); moPhan(p.ma); }; $("#ds-phan").append(b);
  }
  $("#keo-bang").onclick = () => moBang($("#keo-bang").getAttribute("aria-expanded") !== "true");
  $("#than-bang").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (b.classList.contains("dong")) return chonMon(null);
    if (d.vh !== undefined) return VH.lenh(d.vh);
    if (d.kieu !== undefined) { if (!rongMay.matches && !P().vanHanh) moBang(false); S.kieu = +d.kieu; S.mach = null; S.cat = null; chonMon(null); apKieu(); capNhatBang(); ghiDuong(); taiVaVe(++lanMo, 800, false, !!(K().goc || K().hop || K().tach || V.daBay || S.phan === "tat-ca")); V.daBay = !!(K().goc || K().hop || K().tach); }
    else if (d.lop !== undefined) { S.tt[P().lop[d.lop].ten] = +d.tt; capNhatBang(); taiVaVe(++lanMo, 0, false, false); danhSach(); }
    else if (d.mach) { if (!rongMay.matches) moBang(false); S.mach = S.mach === d.mach ? null : d.mach; if (S.mach && S.kieu) { S.kieu = 0; apKieu(); } chonMon(null); capNhatBang(); ghiDuong(); taiVaVe(++lanMo, 0, false, false).then(nhinMach); }
    else if (d.phong !== undefined) { if (!rongMay.matches) moBang(false); chonPhong(d.phong); }
    else if (d.mon) chonMon(d.mon, true);
  });
  $("#than-bang").addEventListener("keydown", e => {
    const b = e.target.closest('[role="radio"]'); if (!b || !/^Arrow/.test(e.key)) return;
    e.preventDefault(); const ds = [...b.parentElement.children], k = ds[(ds.indexOf(b) + (/Right|Down/.test(e.key) ? 1 : ds.length - 1)) % ds.length]; k.click(); k.focus();
  });
  $("#dung-cu").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return; const cu = b.dataset.cu;
    if (cu === "goc" || cu === "cat") { const h = $("#hop-" + cu), mo = h.hidden; dongHop(); h.hidden = !mo; b.setAttribute("aria-expanded", mo); if (mo && cu === "cat") { $("#cat").value = Math.round((S.cat ?? (S.phan === "phong" ? P().cat : 6)) * 100); chuCat(); } }
    else dongHop();
    if (cu === "do") { if (S.do) return tatDo(); chonMon(null); S.do = []; document.body.classList.add("dang-do"); b.setAttribute("aria-pressed", true); veDo(); thongBao("Bấm hai điểm trên mô hình để đo khoảng cách", 0); }
    if (cu === "nhan") { S.nhan = !S.nhan; b.setAttribute("aria-pressed", S.nhan); veNhan(); }
    if (cu === "gui") gui();
  });
  $("#hop-goc").addEventListener("click", e => {
    const g = e.target.dataset.goc; if (!g) return;
    const q = { tren: [0, 1.5706], truoc: [0, 0], sau: [Math.PI, 0], trai: [-Math.PI / 2, 0], phai: [Math.PI / 2, 0] }[g];
    if (q) nhinVe(800, { quay: q[0], nghieng: q[1] }, 3 * RAD); else nhinVe(800);
    if (!rongMay.matches) dongHop();
  });
  $("#cat").addEventListener("input", () => { S.cat = +$("#cat").value / 100; chuCat(); V.doiBong = true; V.can(); });
  $("#bo-cat").onclick = () => { S.cat = null; dongHop(); V.doiBong = true; V.can(); };
  addEventListener("keydown", e => { if (e.key === "Escape") { if (!$("#hop-goc").hidden || !$("#hop-cat").hidden) dongHop(); else if (S.do) tatDo(); else if (S.chon) chonMon(null); } });
  addEventListener("hashchange", () => { const [m, o] = docDuong(); moPhan(m, o); });
  let hz; addEventListener("resize", () => { clearTimeout(hz); hz = setTimeout(() => { vungTrong(); V.can(); }, 120); });
}
function nhinMach() {
  if (!S.mach || !V.phan.dien) return;
  const h = gopHop(V.phan.dien.mon.filter(m => m.mach === S.mach && m.nhom !== "Tủ điện").map(m => m.hop)); if (!h) return;
  vungTrong(); V.bay(V.khung(h, V.cam.quay, V.cam.nghieng, 30 * RAD, .74), 700);
}
function chuCat() { const h = +$("#cat").value / 100; $("#so-cat").textContent = `${cao(h)}${h > NEN_NHA ? ` (cao ${soVN(h - NEN_NHA)} m từ nền nhà)` : ""}`; }
function dongHop() { for (const c of ["goc", "cat"]) { $("#hop-" + c).hidden = true; $(`[data-cu="${c}"]`).setAttribute("aria-expanded", false); } }

/* ---------- Bắt đầu ---------- */
try {
  V = new MayVe($("#hinh"));
  V.truocVe = truocVe; V.sauVe = datNhan; V.khiBam = bamHinh;
  dungNut();
  moPhan(...docDuong());
  document.fonts?.ready.then(() => { cuonNut(true); veNhan(); });
} catch (e) {
  document.body.classList.remove("dang-tai");
  document.body.append(tao("p", "loi", e.message === "khong-webgl2" ? 'Máy hoặc trình duyệt này chưa xem được mô hình 3D. Hãy mở bằng Chrome hoặc Safari bản mới. <a href="../index.html">Xem ảnh ở trang chính</a>' : 'Không mở được mô hình 3D. Tải lại trang để thử lại. <a href="../index.html">Về trang chính</a>'));
  throw e;
}
