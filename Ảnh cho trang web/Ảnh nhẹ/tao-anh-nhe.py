"""Tạo ảnh nhẹ cho trang web từ các ảnh trong "Ảnh quảng cáo" mà index.html đang dùng.
Chạy lại sau khi dựng ảnh mới hoặc thêm ảnh vào trang:  python "Ảnh cho trang web/Ảnh nhẹ/tao-anh-nhe.py"
Chỉ làm lại ảnh nào có ảnh gốc mới hơn. Ảnh gốc chỉ đọc, không bị sửa. Cần thư viện Pillow."""
import re
from pathlib import Path
from PIL import Image

NHE = Path(__file__).resolve().parent
GOC = NHE.parent.parent
trang = (GOC / "index.html").read_text(encoding="utf-8")
hang = dict(re.findall(r'const (LON|CAT) = "([^"]+)"', trang))
dung = sorted({hang[t] + p for t, p in re.findall(r'\b(LON|CAT) \+ "([^"]+)"', trang)})
can, moi = set(), 0
for p in dung:
    goc, ten = GOC / p, p.removeprefix("Ảnh quảng cáo/").rsplit(".", 1)[0]
    lam = []
    for rong in (960, 1920):
        dich = NHE / f"{ten}-{rong}.webp"
        can.add(dich)
        if not dich.exists() or dich.stat().st_mtime < goc.stat().st_mtime:
            lam.append((rong, dich))
    if not lam:
        continue
    with Image.open(goc) as im:
        im = im.convert("RGB")
        for rong, dich in lam:
            r = min(rong, im.width)
            dich.parent.mkdir(parents=True, exist_ok=True)
            im.resize((r, round(im.height * r / im.width)), Image.LANCZOS).save(dich, quality=82, method=5)
            moi += 1
tong = sum(f.stat().st_size for f in can) / 1e6
print(f"{len(dung)} ảnh gốc, {len(can)} ảnh nhẹ, tổng {tong:.1f} MB, vừa làm {moi} ảnh")
thua = [str(f.relative_to(NHE)) for f in NHE.rglob("*.webp") if f not in can]
if thua:
    print("Không còn dùng, có thể xóa:", *thua, sep="\n  ")
