"""Xuất mô hình trong "10 - Dựng 3D theo hạng mục" thành file nhẹ cho trang xem-3d.
Chạy lại sau khi sửa mô hình (đứng ở thư mục dự án):
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -noaudio -P xem-3d/xuat-mo-hinh.py -- tat-ca
Hoặc chỉ một phần: thay "tat-ca" bằng mong, than, cua, mai, dien, cap-nuoc, thoat-nuoc, noi-that, san, bang.
File Blender gốc chỉ được đọc, không bị sửa."""
import base64, json, re, struct, sys, time, zipfile, zlib
import xml.etree.ElementTree as ET
from pathlib import Path
import bpy
import numpy as np

O = Path(__file__).resolve().parent
NGUON = O.parent / "10 - Dựng 3D theo hạng mục"
RA = O / "mo-hinh"
BO = {"Nhân vật", "Xung quanh", "Nhà hàng xóm (minh họa)", "Cây xanh phía xa"}   # không đưa lên web
LA = re.compile(r"Trúc|Thảm cỏ|Thông dáng|Bụi|Khóm|Tường cây \d$|Lá trầu|lá|Cây ")      # cây cối: tỉa bớt lá

# mã: (các file, bước làm tròn tọa độ (m), {giới hạn tam giác mỗi món, tỉ lệ giữ})
PHAN = {
    "mong":       (["01 Móng"], .0005, None),
    "than":       (["02 Thân nhà"], .0005, None),
    "cua":        (["04 Cửa đi và cửa sổ", "13 Chỗ rửa tay"], .0005, None),
    "mai":        (["03 Mái"], .0005, None),
    "dien":       (["07 Điện"], .0005, None),
    "cap-nuoc":   (["05 Cấp nước"], .0005, None),
    "thoat-nuoc": (["06 Thoát nước và bể phốt"], .0005, None),
    "noi-that":   (["08 Nội thất", "09 Thiết bị vệ sinh và bếp", "11 Phòng làm việc", "12 Ban thờ", "13 Chỗ rửa tay", "14 Vách để đồ"], .001, (900, .22)),
    "san":        (["10 Sân vườn, cổng, mái xe"], .001, (500, .12)),
}
CHUYEN = {"Cửa kính sọc": ("cua", "Cửa phòng")}     # cửa WC chung nằm trong file 13 nhưng thuộc phần cửa
# kính làm bằng nút tự ghép, không đọc được màu: đặt tay [màu, độ nhám, độ đậm]
KINH = {"Kính xe VF7": ([.03, .035, .04], .05, .6), "Kính sẫm VF7": ([.012, .013, .015], .05, .85), "Kính mái xe 10 mm": ([.78, .87, .85], .1, .28)}
KY_THUAT_TOI_DA = 12000    # món kỹ thuật chỉ giảm lưới khi quá mức này (sỏi lọc, nan lưới...), trừ thép móng


def vat_lieu(m, bang):
    """Màu lấy từ màu hiển thị đã đặt sẵn trong Blender; vật liệu trên web chỉ gồm màu, độ nhám, kim loại, độ trong, phát sáng."""
    ten = m.name if m else "Mặc định"
    ten = re.sub(r"\.\d{3}$", "", ten)
    if ten in bang["ten"]:
        return bang["ten"][ten]
    mau, nham, kl, a, sang = [.6, .6, .6], .6, 0, 1, 0
    if m:
        mau = list(m.diffuse_color)[:3]
        p = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) if m.node_tree else None
        if p:
            i = p.inputs
            goc = list(i["Base Color"].default_value)[:3]
            if not i["Base Color"].is_linked:
                mau = goc
            elif max(abs(x - .8) for x in mau) < .01:
                mau = goc
            nham, kl = i["Roughness"].default_value, i["Metallic"].default_value
            if i["Transmission Weight"].default_value > .5 or i["Alpha"].default_value < .95:
                a = .28
            if i["Emission Strength"].default_value > .05 and max(list(i["Emission Color"].default_value)[:3]) > .05:
                sang = 1
                mau = list(i["Emission Color"].default_value)[:3]
        elif m.node_tree:
            e = next((n for n in m.node_tree.nodes if n.type == "EMISSION"), None)
            if e:
                sang, mau = 1, list(e.inputs["Color"].default_value)[:3]
    if ten in KINH:
        mau, nham, a = KINH[ten]
        kl = sang = 0
    bang["ten"][ten] = k = len(bang["ds"])
    bang["ds"].append([ten, *[round(float(x), 3) for x in mau], round(float(nham), 2), round(float(kl), 2), a, sang])
    return k


def lay_luoi(ob, dg):
    """Trả về (đỉnh Nx3, tam giác Mx3 theo góc, pháp tuyến góc, vật liệu từng tam giác) theo tọa độ thật."""
    e = ob.evaluated_get(dg)
    me = e.to_mesh()
    if me is None or not len(me.polygons):
        e.to_mesh_clear(); return None
    me.calc_loop_triangles()
    nt = len(me.loop_triangles)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co)
    lv = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", lv)
    tl = np.empty(nt * 3, np.int32); me.loop_triangles.foreach_get("loops", tl)
    tm = np.empty(nt, np.int32); me.loop_triangles.foreach_get("material_index", tm)
    nr = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get("vector", nr)
    vl = [s.material for s in e.material_slots] or [None]
    M = np.array(ob.matrix_world, np.float64)
    co = (co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3])
    N = np.linalg.inv(M[:3, :3]) if abs(np.linalg.det(M[:3, :3])) > 1e-12 else np.eye(3)
    nr = nr.reshape(-1, 3) @ N
    nr /= np.maximum(np.linalg.norm(nr, axis=1, keepdims=True), 1e-9)
    tl = tl.reshape(-1, 3)
    if np.linalg.det(M[:3, :3]) < 0:
        tl = tl[:, ::-1]
    e.to_mesh_clear()
    return co, lv[tl], nr[tl], tm, vl


def giam_luoi(ob, dg, ti_le):
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), depsgraph=dg)
    t = bpy.data.objects.new("tam", me)
    t.matrix_world = ob.matrix_world
    bpy.context.scene.collection.objects.link(t)
    m = t.modifiers.new("giam", "DECIMATE"); m.ratio = ti_le; m.use_collapse_triangulate = True
    bpy.context.view_layer.update()
    kq = lay_luoi(t, bpy.context.evaluated_depsgraph_get())
    bpy.data.objects.remove(t); bpy.data.meshes.remove(me)
    return kq


def tia_la(co, tri, nr, tm, giu):
    """Cây: giữ một phần lá rồi phóng lá còn lại cho tán vẫn dày; thân và cành lớn giữ nguyên."""
    n = len(co)
    nhan = np.arange(n)
    c = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]]])
    while True:
        cu = nhan.copy()
        nho = np.minimum(nhan[c[:, 0]], nhan[c[:, 1]])
        np.minimum.at(nhan, c[:, 0], nho); np.minimum.at(nhan, c[:, 1], nho)
        nhan = nhan[nhan]
        if (nhan == cu).all():
            break
    tn = nhan[tri[:, 0]]
    ma, vt, dem = np.unique(tn, return_inverse=True, return_counts=True)
    la = dem <= 80
    rng = np.random.default_rng(7)
    chon = ~la | (rng.random(len(ma)) < giu)
    s = min(2.2, (1 / giu) ** .42)
    dinh, dv = np.unique(tri, return_inverse=True)
    dv = dv.reshape(-1, 3)
    mdinh = np.searchsorted(ma, nhan[dinh])
    tam = np.stack([np.bincount(mdinh, co[dinh, k], len(ma)) for k in range(3)], 1) / np.bincount(mdinh, minlength=len(ma))[:, None]
    p = co[dinh]
    l = la[mdinh]
    p[l] = tam[mdinh][l] + (p[l] - tam[mdinh][l]) * s
    g = chon[vt]
    return p, dv[g], nr[g], tm[g]


def oct8(n):
    n = n / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-9)
    x, y = n[:, 0].copy(), n[:, 1].copy()
    d = n[:, 2] < 0
    a = (1 - np.abs(y)) * np.where(x >= 0, 1, -1)
    b = (1 - np.abs(x)) * np.where(y >= 0, 1, -1)
    x[d], y[d] = a[d], b[d]
    return np.clip(np.rint(np.stack([x, y], 1) * 127), -127, 127).astype(np.int8)


def xuat(ma):
    files, buoc, giam = PHAN[ma]
    vl_bang = {"ten": {}, "ds": []}
    nhom, mon, luoi = [], [], []
    truoc = 0
    for f in files:
        bpy.ops.wm.open_mainfile(filepath=str(NGUON / (f + ".blend")), load_ui=False, use_scripts=False)
        dg = bpy.context.evaluated_depsgraph_get()
        ds = []
        for c in bpy.data.collections:
            if c.name in BO or c.name.startswith("Mẫu "):   # "Mẫu ..." là vật mẫu ẩn để rải cỏ, cây
                continue
            den, ten = CHUYEN.get(c.name, (None, c.name))
            if den != ma if den else (ma == "cua" and f.startswith("13")):
                continue
            for o in c.objects:
                if o.type in ("MESH", "CURVE", "FONT", "SURFACE") and not o.hide_render:
                    ds.append((ten, o))
        for ng, o in ds:
            kq = lay_luoi(o, dg)
            if kq is None:
                continue
            co, tri, nr, tm, vl = kq
            t0 = len(tri); truoc += t0
            if giam:
                san, tl = giam
                if LA.search(o.name) and t0 > 3000:
                    giu = .13 if t0 > 20000 else .3
                    if o.name == "Thảm cỏ nhung":
                        giu = .05
                    co, tri, nr, tm = tia_la(co, tri, nr, tm, giu)
                elif t0 > san * 1.3:
                    co, tri, nr, tm, vl = giam_luoi(o, dg, max(san, min(t0 * tl, 9000)) / t0)
            elif t0 > KY_THUAT_TOI_DA and ng not in ("Thép", "Ngói lợp", "Ngói nóc"):
                co, tri, nr, tm, vl = giam_luoi(o, dg, 7000 / t0)
            if not len(tri):
                continue
            if ng not in nhom:
                nhom.append(ng)
            tt = {k2: str(o[k])[:160] for k, k2 in (("Sản phẩm", "sp"), ("Kích thước (mm)", "kt"), ("Nguồn", "ng")) if k in o.keys()}
            mv = np.array([vat_lieu(m, vl_bang) for m in vl], np.int32)
            luoi.append((co, tri, nr, mv[np.clip(tm, 0, len(mv) - 1)]))
            mon.append([re.sub(r"\.\d{3}$", "", o.name), nhom.index(ng), tt])
    trong = np.array([v[6] < 1 for v in vl_bang["ds"]])
    lo = np.min([l[0][l[1]].reshape(-1, 3).min(0) for l in luoi], 0)
    P, NM, MT, IX, dsm = [], [], [], [[], []], []
    nv = 0; ni = [0, 0]
    for (co, tri, nr, mt), (ten, ng, tt) in zip(luoi, mon):
        p = np.rint((co - lo) / buoc).astype(np.int64)[tri.reshape(-1)]
        n8 = oct8(nr.reshape(-1, 3)); m3 = np.repeat(mt, 3)
        # bỏ tam giác suy biến sau khi làm tròn
        q = p.reshape(-1, 3, 3)
        tot = ~((q[:, 0] == q[:, 1]).all(1) | (q[:, 1] == q[:, 2]).all(1) | (q[:, 0] == q[:, 2]).all(1))
        g = np.repeat(tot, 3)
        p, n8, m3, mt = p[g], n8[g], m3[g], mt[tot]
        if not len(p):
            continue
        khoa = (p[:, 0] << 44) | (p[:, 1] << 26) | (p[:, 2] << 8) | m3
        k2 = (n8[:, 0].astype(np.int64) + 128) << 8 | (n8[:, 1].astype(np.int64) + 128)
        _, dau, nguoc = np.unique(np.stack([khoa, k2], 1), axis=0, return_index=True, return_inverse=True)
        thu = np.argsort(dau); vtri = np.empty_like(thu); vtri[thu] = np.arange(len(thu))
        ix = vtri[nguoc.reshape(-1)]
        dau = dau[thu]
        P.append(p[dau]); NM.append(n8[dau]); MT.append(m3[dau])
        tr = trong[mt]
        o3 = ix.reshape(-1, 3)
        a, b = o3[~tr].reshape(-1), o3[tr].reshape(-1)
        IX[0].append(a); IX[1].append(b)
        h = (np.concatenate([p.min(0), p.max(0)]).astype(float) * buoc + np.tile(lo, 2)) * 1000
        r = [ten, ng, len(dau), len(a), len(b), [int(round(x)) for x in h]]
        if tt:
            r.append(tt)
        dsm.append(r)
        nv += len(dau); ni[0] += len(a); ni[1] += len(b)
    P, NM, MT = np.concatenate(P), np.concatenate(NM), np.concatenate(MT).astype(np.uint8)
    assert P.max() < 65536 and len(vl_bang["ds"]) < 256, (P.max(), len(vl_bang["ds"]))
    ra = [MT.tobytes(), NM[:, 0].tobytes(), NM[:, 1].tobytes()]
    for k in range(3):
        d = np.diff(P[:, k], prepend=0)
        z = ((d << 1) ^ (d >> 63)).astype(np.int64)
        ra += [(z & 255).astype(np.uint8).tobytes(), (z >> 8 & 255).astype(np.uint8).tobytes(), (z >> 16).astype(np.uint8).tobytes()]
    for bo in IX:
        ma_so = []
        for a in bo:
            if len(a):
                cao = np.maximum.accumulate(np.concatenate([[-1], a]))[:-1] + 1
                ma_so.append((lambda z: (z << 1) ^ (z >> 63))(cao - a))
        s = np.concatenate(ma_so) if ma_so else np.zeros(0, np.int64)
        ra += [(s >> k & 255).astype(np.uint8).tobytes() for k in (0, 8, 16)]
    dau = json.dumps({"lo": [round(float(x), 5) for x in lo], "buoc": buoc, "nv": nv, "ni": ni, "nhom": nhom, "vl": vl_bang["ds"], "mon": dsm}, ensure_ascii=False, separators=(",", ":")).encode()
    goi = struct.pack("<I", len(dau)) + dau + b"".join(ra)
    nen = zlib.compressobj(9, zlib.DEFLATED, -15)
    nen = nen.compress(goi) + nen.flush()
    RA.mkdir(exist_ok=True)
    (RA / f"{ma}.js").write_text(f'NAP3D("{ma}","{base64.b64encode(nen).decode()}")', encoding="ascii")
    print(f"XUAT {ma}: {len(dsm)} món, {truoc} -> {sum(ni) // 3} tam giác, {nv} đỉnh, {len(vl_bang['ds'])} vật liệu, {len(nen) / 1e6:.2f} MB nén", flush=True)


def doc_xlsx(f):
    ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    z = zipfile.ZipFile(f)
    ss = ["".join(t.text or "" for t in s.iter(ns + "t")) for s in ET.fromstring(z.read("xl/sharedStrings.xml"))] if "xl/sharedStrings.xml" in z.namelist() else []
    ten = [s.get("name") for s in ET.fromstring(z.read("xl/workbook.xml")).iter(ns + "sheet")]
    kq = {}
    for k, t in enumerate(ten, 1):
        hang = []
        for row in ET.fromstring(z.read(f"xl/worksheets/sheet{k}.xml")).iter(ns + "row"):
            o = {}
            for c in row:
                v, q = c.find(ns + "v"), c.find(ns + "is")
                x = ss[int(v.text)] if v is not None and c.get("t") == "s" else v.text if v is not None else "".join(e.text or "" for e in q.iter(ns + "t")) if q is not None else ""
                o[re.sub(r"\d", "", c.get("r"))] = x
            hang.append(o)
        kq[t] = hang
    return kq


def xuat_bang():
    b = doc_xlsx(NGUON / "Bảng kê điện.xlsx")
    def bang(ten, dau):
        h = b[ten]
        i = next(k for k, r in enumerate(h) if r.get("A") == dau)
        cot = h[i]
        return [{cot[c]: v for c, v in r.items() if c in cot} for r in h[i + 1:]]
    so = lambda x: round(float(x), 2) if re.fullmatch(r"-?[\d.]+(E-?\d+)?", x or "") else x
    mach = [[r["Mạch"], r["Cấp cho"], r["Chống giật"], so(r["MCB (A)"]), so(r["Dây (mm²)"]), so(r["Công suất (W)"])] for r in bang("Mạch và tải", "Mạch") if re.fullmatch(r"M\d+", r.get("Mạch", ""))]
    vt = {r["Vị trí"]: [r["Mã"], r["Phòng"], r["Loại"], so(r["Cao từ sàn (m)"]), r.get("Mạch", ""), r.get("Dùng cho", "")] for r in bang("Vị trí điện", "Mã") if r.get("Vị trí")}
    RA.mkdir(exist_ok=True)
    (RA / "bang.js").write_text("BANG_DIEN=" + json.dumps({"mach": mach, "viTri": vt}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("XUAT bang:", len(mach), "mạch,", len(vt), "vị trí điện", flush=True)


if __name__ == "__main__":
    chon = sys.argv[sys.argv.index("--") + 1:]
    for ma in ([*PHAN, "bang"] if chon == ["tat-ca"] else chon):
        t = time.time()
        xuat_bang() if ma == "bang" else xuat(ma)
        print(f"  {time.time() - t:.0f} giây", flush=True)
