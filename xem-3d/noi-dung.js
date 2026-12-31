/* Nội dung từng phần: lớp hiện ẩn, số liệu, lưu ý cho thợ.
   Số liệu lấy từ bản vẽ K1, K2, N1 đến N4, KT1, KT2, bảng kê điện và thuộc tính trong mô hình (cập nhật 28/12/2026). */
"use strict";

const RO = 2, MO = 1, AN = 0;
const lop = (ten, tt, chon, mau) => ({ ten, tt, chon: Array.isArray(chon[0]) ? chon : [chon], mau });
/* chon: [mã phần, tên nhóm hoặc null, mẫu tên món (nếu cần)] */

const M_LANH = 0x2F7FD6, M_NONG = 0xD8402C, M_PHAN = 0x9A5F2B, M_THOAT = 0x3F9E58, M_MUA = 0x2E86C8, M_RA = 0x8A5BC4, M_THEP = 0xC4502A;
const NHA_MO = lop("Nhà để định vị", MO, [["than", "Tường"], ["than", "Hiên và bậc"], ["cua", null]]);
const RA_CONG = /^T[12] /, MAU_ONG = /vạch màu|phụ kiện| D\d+$/;

const PHAN = [
  {
    ma: "tat-ca", ten: "Cả nhà", phu: "Nhìn chung, tách từng lớp", goc: { quay: .62, nghieng: .42 }, dat: 0,
    mo: "Nhà cấp 4 hình chữ L, 2 phòng ngủ, 1 phòng làm việc, 2 vệ sinh, chỗ đỗ xe. Kéo để xoay, chụm hoặc lăn chuột để phóng to. Bấm vào một món để xem tên và kích thước.",
    khung: ["than", "mai"], khungThem: [0, -.1, 0, 8.3, 6.5, 2.6],
    lop: [
      lop("Mái", RO, ["mai", null]), lop("Tường, sàn, trần", RO, ["than", null]), lop("Cửa", RO, ["cua", null]), lop("Sân, cổng, cây, xe", RO, ["san", null]),
      lop("Nội thất", AN, ["noi-that", null]), lop("Điện", AN, ["dien", null]), lop("Cấp nước", AN, ["cap-nuoc", null]), lop("Thoát nước", AN, ["thoat-nuoc", null]), lop("Móng", AN, ["mong", null]),
    ],
    kieu: [
      { ten: "Đủ nhà", tt: {} },
      { ten: "Tách lớp", tach: true, tt: { "Sân, cổng, cây, xe": AN, "Điện": RO, "Cấp nước": RO, "Thoát nước": RO, "Móng": RO } },
      { ten: "Bỏ mái", khungGon: true, tt: { "Mái": AN, "Nội thất": RO }, boTran: true, goc: { quay: .55, nghieng: .95 } },
      { ten: "Nhìn xuyên", tt: { "Mái": MO, "Tường, sàn, trần": MO, "Cửa": MO, "Sân, cổng, cây, xe": AN, "Điện": RO, "Cấp nước": RO, "Thoát nước": RO, "Móng": AN } },
    ],
    bang: [["Nhà, kể cả tường", "90,6 m²"], ["Trong phòng", "78,0 m²"], ["Sân giặt", "3,0 m²"], ["Sân trước", "0,00"], ["Nền nhà", "+0,45"], ["Trần", "+3,55"], ["Đỉnh ngói nóc", "+5,82"]],
  },
  {
    ma: "van-hanh", ten: "Chạy thử điện nước", ngan: "Chạy thử", phu: "Bật đèn, mở vòi nước", goc: { quay: -.36, nghieng: .74 }, vanHanh: true,
    mo: "Hạt vàng là điện, xanh là nước lạnh, đỏ là nước nóng, nâu là nước thải. Bật tắt ở đây, hoặc bấm thẳng vào đèn, vòi, công tắc trên hình.",
    khung: ["than"], khungThem: [0, 0, 0, 8, 6.4, 2.4],
    lop: [
      lop("Tường, sàn", RO, [["than", "Tường"], ["than", "Cột bê tông"], ["than", "Sàn và ốp lát"], ["than", "Hiên và bậc"], ["than", "Ốp mặt tiền"]]), lop("Cửa", RO, ["cua", null]), lop("Nội thất", RO, ["noi-that", null]),
      lop("Thiết bị bếp, vệ sinh", RO, [["noi-that", "Thiết bị bếp"], ["noi-that", "WC chung"], ["noi-that", "WC khép kín"], ["noi-that", "Sân giặt"], ["noi-that", "Tủ và chậu"]]), lop("Sân, cổng, xe", RO, ["san", null]),
      lop("Điện", RO, ["dien", null]), lop("Cấp nước", RO, ["cap-nuoc", null]), lop("Thoát nước", RO, ["thoat-nuoc", null]),
    ],
    kieu: [
      { ten: "Cả nhà", ma: "nha", boTran: true, tt: {} },
      { ten: "Ống và dây", ma: "ong", boTran: true, tt: { "Tường, sàn": MO, "Cửa": AN, "Nội thất": AN, "Sân, cổng, xe": AN } },
      { ten: "Ban đêm", ma: "dem", boTran: true, tt: { "Cấp nước": AN, "Thoát nước": AN } },
    ],
  },
  {
    ma: "mai", ten: "Mái", phu: "Ngói, khung kèo, máng", goc: { quay: .7, nghieng: .55 },
    mo: "Mái ngói phẳng xám đen trên khung kèo thép nhẹ. Bấm “Khung kèo” để bỏ ngói, thấy kèo và li tô bên dưới.",
    lop: [
      lop("Ngói lợp", RO, ["mai", "Ngói lợp"]), lop("Ngói nóc", RO, ["mai", "Ngói nóc"]), lop("Khung kèo, li tô", RO, ["mai", "Khung kèo, li tô"]),
      lop("Diềm và máng", RO, ["mai", "Diềm và máng"]), lop("Trần hiên, ô kính", RO, ["mai", "Trần hiên"]), lop("Ống nước mưa", AN, ["thoat-nuoc", "Nước mưa"], M_MUA),
      lop("Nhà bên dưới", MO, [["than", "Tường"], ["than", "Cột bê tông"]]),
    ],
    kieu: [
      { ten: "Đủ mái", tt: {} },
      { ten: "Khung kèo", tt: { "Ngói lợp": AN, "Ngói nóc": AN, "Trần hiên, ô kính": AN } },
      { ten: "Máng, ống mưa", tt: { "Ngói lợp": MO, "Ngói nóc": AN, "Khung kèo, li tô": AN, "Trần hiên, ô kính": AN, "Ống nước mưa": RO } },
    ],
    bang: [["Độ dốc mái", "26,7°"], ["Đỉnh ngói nóc", "+5,82"], ["Kèo", "C75, cách 900"], ["Li tô", "TS40 40×20, bước 355"], ["Ngói phẳng Fuji", "424×335, 9 viên/m²"], ["Ngói nóc", "bước 330"], ["Giằng đỉnh tường", "220×100"], ["Đáy máng", "+3,80"], ["Diềm mái", "cao 240, RAL 7016"], ["Khung kính sân giặt", "hở bốn phía 200"]],
    luuY: ["Diềm và máng nằm trọn trong ranh đất ở ba cạnh, không chìa sang nhà bên.", "Chỗ ống hơi và ống mưa xuyên mái có cổ chống dột EPDM.", "Hai máng có ống tràn D60: thấy nước chảy ở đó là phễu máng đang tắc.", "Khung kèo là phương án sơ bộ, nhà cung cấp kèo phải tính lại trước khi đặt."],
  },
  {
    ma: "dien", ten: "Điện", phu: "Tủ, 17 mạch, ổ cắm, đèn", goc: { quay: .62, nghieng: .62 },
    mo: "Chọn một mạch để chỉ hiện dây và thiết bị của mạch đó. Bấm vào ổ cắm, công tắc hay đèn để xem mã, độ cao và mạch cấp.",
    lop: [
      lop("Dây theo mạch", RO, ["dien", "Ống luồn dây theo mạch"]), lop("Tủ điện", RO, ["dien", "Tủ điện"]), lop("Ổ cắm, công tắc", RO, ["dien", "Ổ cắm và công tắc"]), lop("Đèn", RO, ["dien", "Đèn"]),
      lop("Điều hòa", RO, ["dien", "Điều hòa"]), lop("Quạt hút", RO, ["dien", "Quạt hút"]), lop("Mạng, chuông, camera", RO, ["dien", "Mạng, chuông, camera"]), lop("Nguồn vào, tiếp địa", RO, ["dien", "Nguồn vào"]), lop("Cáp ngầm sân vườn", RO, ["dien", "Cáp ngầm sân vườn"]),
      lop("Nội thất", AN, ["noi-that", null]), NHA_MO,
    ],
    kieu: [
      { ten: "Tất cả", tt: {} },
      { ten: "Ổ cắm", chi: ["Ổ cắm, công tắc", "Tủ điện"] },
      { ten: "Đèn", chi: ["Đèn", "Quạt hút"] },
      { ten: "Điều hòa", chi: ["Điều hòa"] },
      { ten: "Mạng, camera", chi: ["Mạng, chuông, camera"] },
    ],
    mach: true,
    chuThich: [["Chiếu sáng", "#F0B428"], ["Ổ cắm", "#2F8C58"], ["Điều hòa", "#2B79D6"], ["Bếp, nước nóng", "#D03B3B"], ["Ngoài trời, giặt, bơm", "#8A50C7"], ["Mạng, camera", "#1AA3B8"]],
    bang: [["Nguồn vào", "cáp 2×25 mm², ống HDPE D40"], ["MCB tổng", "2P 80A"], ["Chống giật", "2 RCCB 80A 30mA và RCBO riêng"], ["Chống sét", "SPD 2P"], ["Tủ", "36 module"], ["Sạc ô tô (M16)", "RCBO 40A, dây 10 mm²"]],
    luuY: ["Cao độ ổ cắm, công tắc trong bảng tính từ mặt sàn hoàn thiện.", "Cắt điện và thử bằng bút trước khi đấu nối. Đo điện trở cách điện từng mạch trước khi trát.", "Đường dây là sơ đồ tuyến. Khi đi thật phải tránh ống nước và lanh tô.", "Bấm nút thử của RCCB, RCBO sau khi đóng điện."],
  },
  {
    ma: "phong", ten: "Các phòng", phu: "Bố trí, đồ đạc", goc: { quay: .5, nghieng: .98 }, cat: 2.62, dat: 0,
    mo: "Nhà đã bỏ mái và trần, cắt ngang ở 2,17 m trên nền. Chọn một phòng để đi vào phòng đó.",
    khung: ["than"],
    lop: [
      lop("Tường, sàn", RO, [["than", "Tường"], ["than", "Cột bê tông"], ["than", "Sàn và ốp lát"], ["than", "Hiên và bậc"], ["than", "Ốp mặt tiền"]]), lop("Cửa", RO, ["cua", null]), lop("Nội thất", RO, ["noi-that", null]),
      lop("Điện", AN, ["dien", null]), lop("Cấp nước", AN, ["cap-nuoc", null]), lop("Thoát nước", AN, ["thoat-nuoc", null]), lop("Sân, cổng", AN, ["san", null]),
    ],
    kieu: [{ ten: "Đồ đạc", tt: {} }, { ten: "Phòng trống", tt: { "Nội thất": AN } }, { ten: "Điện, nước", tt: { "Nội thất": AN, "Điện": RO, "Cấp nước": RO, "Thoát nước": RO } }],
    phong: true,
  },
  {
    ma: "cua", ten: "Cửa", phu: "Cửa đi, cửa sổ, vách kính", goc: { quay: .62, nghieng: .5 }, khungThem: [0, 2.3, 0, 8, 15.9, 3.55],
    mo: "Mười bốn bộ cửa và vách kính, nhà để mờ cho dễ thấy vị trí. Bấm từng bộ để xem ô chờ và chiều cao đáy cửa.",
    lop: [lop("Cửa chính, cửa sau", RO, ["cua", "Cửa chính và cửa sau"]), lop("Cửa phòng", RO, ["cua", "Cửa phòng"]), lop("Cửa sổ, vách kính", RO, ["cua", "Cửa sổ và vách kính"]), lop("Nhà để định vị", MO, [["than", "Tường"], ["than", "Hiên và bậc"]])],
    bang: [["Cửa chính", "1440×2550"], ["Cửa ngủ 1, ngủ 2", "ô chờ 870×2200"], ["Cửa phòng làm việc", "ô chờ 870×2200"], ["Cửa WC ngủ 1", "ô chờ 700×2200"], ["Cửa WC chung", "cánh 700×2170"], ["Cửa ra sân giặt", "760×2300"], ["Vách kính trước", "1460×2550"], ["Vách kính hiên", "1700×2550"], ["Cửa sổ làm việc", "1800×1700"], ["Cửa sổ ngủ 2", "1000×1500"], ["Cửa sổ ngủ 1", "730×1500 và 560×1500"], ["Cửa sổ tròn", "Ø1600"]],
    luuY: ["Kích thước là ô chờ trên bản vẽ, mm rộng × cao. Đo lại ô tường đã trát rồi mới cắt nhôm, kính.", "Nhôm Xingfa hệ 55 sơn RAL 7016, kính cường lực 8 mm."],
  },
  {
    ma: "than", ten: "Thân nhà", phu: "Cột, tường, sàn, trần", goc: { quay: .62, nghieng: .62 }, dat: 0,
    mo: "Phần xây trên nền: cột bê tông, tường gạch, sàn lát và trần thạch cao. Mái đã được bỏ ra.",
    lop: [
      lop("Tường", RO, ["than", "Tường"]), lop("Cột bê tông", RO, ["than", "Cột bê tông"]), lop("Sàn và ốp lát", RO, ["than", "Sàn và ốp lát"]), lop("Hiên và bậc", RO, ["than", "Hiên và bậc"]), lop("Ốp mặt tiền", RO, ["than", "Ốp mặt tiền"]),
      lop("Trần thạch cao", AN, ["than", "Trần thạch cao"]), lop("Cửa", AN, ["cua", null]), lop("Móng", AN, ["mong", null, /^(?!Nền|Tường chân)/]),
    ],
    kieu: [{ ten: "Tường và sàn", tt: {} }, { ten: "Chỉ cột", tt: { "Tường": MO, "Sàn và ốp lát": AN, "Ốp mặt tiền": AN, "Hiên và bậc": MO } }, { ten: "Đủ trần, cửa", tt: { "Trần thạch cao": RO, "Cửa": RO } }],
    bang: [["Nền nhà", "+0,45"], ["Trần", "+3,55"], ["Chiều cao tường", "3,10 m"], ["Tường bao", "dày 220"], ["Vách ngăn", "dày 110"], ["Cột C1", "220×220"], ["Cột nằm trong vách", "110×300 và 220×110"], ["Lanh tô khu rửa tay", "90×300, dài 2025"], ["Bậc hiên", "cao 140, sâu 320"], ["Nền sân giặt", "thấp hơn nền nhà 50"]],
    luuY: ["Tường phải và tường sau xiên theo ranh đất, không vuông góc. Căng dây theo mốc ranh, đừng lấy ke vuông.", "Lanh tô trên ô mở khu rửa tay đỡ cả dầm bồn nước, kỹ sư kết cấu phải kiểm tra.", "Cột B3, B4, D5, E5 chỉ dày 110 để nằm gọn trong vách. Kỹ sư có thể yêu cầu tăng lên 220."],
  },
  {
    ma: "san", ten: "Sân, cổng", phu: "Cổng, rào, hồ cá, mái xe", goc: { quay: -.42, nghieng: .66 }, dat: 0,
    mo: "Sân trước với cổng, rào, hồ cá, cây và chỗ đỗ xe.",
    khung: ["san"], khungLop: /^(Cổng|Rào|Xe|Hàng)/,
    lop: [lop("Cổng, rào trước", RO, ["san", "Cổng và rào trước"]), lop("Rào bên", RO, ["san", "Rào bên"]), lop("Sân vườn, hồ cá", RO, ["san", "Sân vườn, hồ cá"]), lop("Hàng trúc", RO, ["san", "Hàng trúc"]), lop("Mái xe", RO, ["san", "Xe và mái xe"]), lop("Xe VF 7", RO, ["san", "VinFast VF 7"]), lop("Cáp ngầm, đèn sân", AN, ["dien", "Cáp ngầm sân vườn"]), lop("Nhà", MO, [["than", "Tường"], ["than", "Hiên và bậc"], ["cua", null]])],
    kieu: [{ ten: "Cả sân", tt: {} }, { ten: "Chỉ cổng, rào", chi: ["Cổng, rào trước", "Rào bên", "Mái xe"] }, { ten: "Kèm nhà", tt: { "Nhà": RO } }],
    bang: [["Mặt sân", "0,00"], ["Tường rào", "cao 1,90 m"], ["Mái cổng", "+2,36 đến +2,52"], ["Chỗ đỗ xe", "vừa VF 7: 4,55 × 1,89 m"]],
    luuY: ["Bể phốt nằm ngay dưới chỗ đỗ xe. Xe tải không được lên, nắp bể chỉ tính cho xe con dưới 2,5 tấn."],
  },
  {
    ma: "cap-nuoc", ten: "Cấp nước", phu: "Bồn, bơm, ống nóng lạnh", goc: { quay: .62 + Math.PI * .72, nghieng: .5 }, khungThem: [0, 2.3, .3, 8, 15.9, 3.55],
    mo: "Nước từ đồng hồ đi dưới nền lên bồn trên trần, qua bơm tăng áp rồi theo trục trên trần thả xuống từng chỗ dùng.",
    lop: [
      lop("Ống nước lạnh", RO, ["cap-nuoc", "Ống lạnh"], M_LANH), lop("Ống nước nóng", RO, ["cap-nuoc", "Ống nóng"], M_NONG), lop("Bồn, bơm, đồng hồ, vòi", RO, ["cap-nuoc", "Bồn, bơm, đồng hồ"]), lop("Van, phao, ống tràn", RO, ["cap-nuoc", "Phao, ống tràn, van"]),
      lop("Thiết bị, nội thất", AN, ["noi-that", null]), lop("Thoát nước", AN, ["thoat-nuoc", null]), NHA_MO,
    ],
    kieu: [{ ten: "Toàn hệ", tt: {} }, { ten: "Chỉ nước nóng", tt: { "Ống nước lạnh": MO, "Bồn, bơm, đồng hồ, vòi": MO, "Van, phao, ống tràn": AN } }, { ten: "Bồn và bơm", hop: [2.9, 9.6, 3.4, 5.2, 11.2, 5.2], goc: { quay: 2.5, nghieng: .4 } }, { ten: "Kèm thiết bị", tt: { "Thiết bị, nội thất": RO } }],
    bang: [["Lạnh D32, bồn qua bơm", "2,6 m"], ["Lạnh D25, trục chính", "30,9 m"], ["Lạnh D20, tới thiết bị", "30,3 m"], ["Nóng D20, loại PN20", "20,1 m"], ["Bồn", "1000 L trên 2 dầm I150"], ["Bơm", "Panasonic A-130JAK"]],
    bang2: ["Cao đầu chờ, tính từ nền nhà", [["Chậu rửa mặt", "0,55 m"], ["Chậu bếp", "0,50 m"], ["Xí bệt, vòi xịt", "0,20 m"], ["Vòi sen", "1,00 m"], ["Bình nóng lạnh", "1,77 m"], ["Vòi chậu giặt", "1,07 m"], ["Vòi máy giặt", "0,97 m"]]],
    luuY: ["Thử áp 24 giờ trước khi trát.", "Lắp van khóa riêng cho từng WC, bếp và sân giặt.", "Chiều dài đo theo tim ống, chưa cộng hao.", "Nước ngõ phải đủ áp lên bồn cao khoảng 5 m, tức từ 0,6 bar.", "Bồn gác trên hai vách hành lang, kỹ sư phải kiểm tra chỗ gác dầm."],
  },
  {
    ma: "thoat-nuoc", ten: "Thoát nước", phu: "Ống phân, bể phốt", goc: { quay: .95, nghieng: .5 }, khungThem: [0, 2.3, 0, 8, 15.9, 3.55],
    mo: "Ống dưới nền gom ra bể phốt và hố ga ở sân trước. Nước tắm giặt và nước mưa không vào bể phốt.",
    lop: [
      lop("Ống phân", RO, ["thoat-nuoc", "Ống phân", /^(?!T[12] )/], M_PHAN), lop("Thoát sàn, chậu, bếp", RO, ["thoat-nuoc", "Thoát sàn, chậu, bếp"], M_THOAT), lop("Nước mưa", RO, ["thoat-nuoc", "Nước mưa"], M_MUA), lop("Ra hố ga, ra cống", RO, ["thoat-nuoc", "Ống phân", RA_CONG], M_RA),
      lop("Bể phốt", RO, ["thoat-nuoc", "Bể phốt"]), lop("Lớp trong bể", RO, ["thoat-nuoc", "Lớp trong bể"]), lop("Nắp bể", RO, ["thoat-nuoc", "Nắp bể"]), lop("Hố ga", RO, ["thoat-nuoc", "Hố ga"]),
      lop("Móng", AN, ["mong", null, /^(?!Nền|Tường chân|Thép|Lưới)/]), lop("Thiết bị, nội thất", AN, ["noi-that", null]), NHA_MO,
    ],
    kieu: [
      { ten: "Toàn hệ", tt: {} },
      { ten: "Trong bể phốt", tt: { "Nắp bể": AN, "Bể phốt": MO, "Nhà để định vị": AN }, hop: [4.7, .3, -2.1, 8, 4.1, .1], goc: { quay: .5, nghieng: .85 } },
      { ten: "Nước mưa", tt: { "Ống phân": MO, "Thoát sàn, chậu, bếp": MO, "Bể phốt": MO, "Lớp trong bể": AN, "Nắp bể": MO } },
      { ten: "Ống và móng", tt: { "Móng": RO, "Nhà để định vị": AN, "Nước mưa": MO }, goc: { quay: .95, nghieng: .75 } },
    ],
    bang: [["Ống phân D110", "dốc 2%"], ["Trục thoát sàn D110", "dốc 1,5%"], ["Nhánh WC, sân giặt D75", "dốc 1,5%"], ["Chậu rửa tay D60", "dốc 2,1%"], ["Bếp D60", "dốc 3,2%"], ["Nước mưa D110", "dốc 2%"], ["Ra cống D160", "dốc 1%"], ["Bể phốt 3 ngăn", "3260×1740, 4,7 m³"], ["Ngăn chứa, lắng, lọc", "2,37 / 1,18 / 1,18 m³"], ["Hố ga", "600×600"]],
    luuY: ["Đo đáy cống ngoài ngõ trước khi làm. Bản này cần cống sâu hơn −0,82.", "Chỉ đổi hướng bằng cút 45°. Không ống nào luồn dưới móng.", "Lắp hộp tách mỡ dưới chậu bếp.", "Xây bể xong thử kín nước 24 giờ, rồi đổ đầy nước để bể không bị đẩy nổi.", "Nắp thăm loại B125."],
  },
  {
    ma: "mong", ten: "Móng", phu: "Băng móng, cốt thép", goc: { quay: .62, nghieng: .62 },
    mo: "Móng băng bê tông chạy ngang nhà, nối bằng giằng dọc. Phần này nằm dưới đất, đáy ở −1,05.",
    canhBao: "Kích thước và thép là sơ bộ. Kỹ sư kết cấu phải tính và ký trước khi đổ móng. Móng trục 6 lệch tâm chưa được tính.",
    lop: [
      lop("Móng băng", RO, ["mong", "Móng băng"]), lop("Giằng móng", RO, ["mong", "Giằng móng"]), lop("Cột chờ", RO, ["mong", "Cột chờ"]), lop("Bê tông lót", RO, ["mong", "Bê tông lót"]), lop("Cốt thép", AN, ["mong", "Thép"], M_THEP),
      lop("Tường chân gạch", AN, ["mong", "Tường chân gạch"]), lop("Nền bê tông", AN, ["mong", "Nền"]), lop("Ống thoát nước", AN, ["thoat-nuoc", null, /^(?!Lớp|Nước)/]), lop("Nhà phía trên", MO, [["than", "Tường"]]),
    ],
    kieu: [
      { ten: "Khối bê tông", tt: {} },
      { ten: "Cốt thép", tt: { "Móng băng": MO, "Giằng móng": MO, "Cột chờ": MO, "Cốt thép": RO, "Nhà phía trên": AN } },
      { ten: "Tới mặt nền", tt: { "Tường chân gạch": RO, "Nền bê tông": MO, "Nhà phía trên": AN } },
      { ten: "Kèm ống thoát", tt: { "Ống thoát nước": RO, "Nhà phía trên": AN } },
    ],
    bang: [["M1, trục 2, 3, 4", "bản 1200×250"], ["M2, trục 1", "bản 1000×250"], ["M2, trục 5", "bản 800×250"], ["M3, trục 6 sát ranh", "bản 1100×250"], ["Sườn M1, M2", "300×700"], ["Sườn M3", "260×700"], ["Giằng GM1", "220×400"], ["Giằng GM2", "220×300"], ["Đỉnh sườn, giằng", "−0,35"], ["Mặt bản", "−0,80"], ["Đáy móng", "−1,05"], ["Đáy bê tông lót", "−1,15"], ["Bê tông móng, giằng", "19,8 m³"], ["Bê tông lót", "6,9 m³"]],
    bang2: ["Cốt thép (sơ bộ)", [["Sườn", "3Ø18 trên, 3Ø18 dưới"], ["Giữa sườn M1", "2Ø12"], ["Đai sườn", "Ø8a150"], ["Bản", "Ø12a150, dọc Ø10a200"], ["GM1", "2Ø18 + 2Ø18, đai Ø6a150"], ["GM2", "2Ø16 + 2Ø16, đai Ø6a150"], ["Cột C1", "4Ø16, đai Ø6a150"], ["Bê tông", "B20 (M250), lót B7,5"], ["Lớp bảo vệ", "móng 40, giằng 25, cột 25"]]],
    luuY: ["Chừa lỗ 400×400 ở tường chân chỗ ống đi qua. Không khoan đục sườn móng và giằng.", "Giằng GM2 dưới WC chung lệch 28 cm so với vách mới, hỏi kỹ sư trước khi ghép cốp pha.", "Đất cần chịu được từ 100 kPa, kiểm tra bằng hố đào hoặc khoan."],
  },
];

/* Phòng: mã, tên, diện tích, hộp trong lòng phòng [x0, y0, x1, y1] */
/* mã, tên, diện tích, [x0, y0, x1, y1] mặt trong tường, góc nhìn đầu tiên */
const PHONG = [
  ["phong-khach", "Phòng khách", "15,7 m²", [.22, 2.72, 4.40, 6.5]],
  ["bep", "Bếp và bàn ăn", "14,1 m²", [.22, 6.5, 4.49, 9.8]],
  ["lam-viec", "Phòng làm việc", "10,0 m²", [4.6, 6.72, 7.93, 9.8]],
  ["ngu-1", "Ngủ 1", "13,2 m²", [4.49, 9.91, 7.80, 15.7]],
  ["wc-ngu-1", "WC ngủ 1", "3,1 m²", [6.15, 9.91, 7.80, 11.81]],
  ["ngu-2", "Ngủ 2", "12,1 m²", [.22, 11.92, 3.31, 15.95]],
  ["wc-chung", "WC chung", "3,1 m²", [.22, 9.91, 1.86, 11.81], Math.PI - .5],
  ["rua-tay", "Khu rửa tay", "2,5 m²", [2.01, 9.91, 3.36, 11.81], Math.PI + .5],
  ["hanh-lang", "Hành lang", "4,2 m²", [3.42, 9.8, 4.38, 14.15]],
  ["san-giat", "Sân giặt", "3,0 m²", [3.42, 14.26, 5.4, 15.85]],
];

/* Nhãn chữ trên hình: mã phần xem → [phần, mẫu tên món, chữ trên nhãn] */
const NHAN = {
  mong: [["mong", /^Bản M2 trục 1/, "M2, trục 1"], ["mong", /^Bản M1 trục 2/, "M1, trục 2"], ["mong", /^Bản M1 trục 3/, "M1, trục 3"], ["mong", /^Bản M1 trục 4/, "M1, trục 4"], ["mong", /^Bản M2 trục 5/, "M2, trục 5"], ["mong", /^Bản M3/, "M3, trục 6, sát ranh sau"], ["mong", /^GM1 trục A/, "Giằng GM1, trục A"], ["mong", /^GM1 trục C/, "Giằng GM1, trục C"], ["mong", /^GM2 hành lang/, "Giằng GM2"], ["mong", /^Cột C1 A1/, "Cột A1"], ["mong", /^Cột C1 B2/, "Cột B2"], ["mong", /^Cột C1 C6/, "Cột C6"], ["thoat-nuoc", /^Tường bể/, "Bể phốt"], ["thoat-nuoc", /^X1 D110/, "Trục thoát sàn D110"]],
  mai: [["mai", /^Máng khe/, "Máng khe"], ["mai", /^Diềm mái/, "Diềm mái"], ["mai", /mái kính$/, "Mái kính sân giặt"], ["mai", /^Ô kính WC ngủ 1 - kính/, "Ô kính WC ngủ 1"], ["mai", /^Kèo thép/, "Kèo C75, cách 900", "Ngói lợp"], ["mai", /^Ngói phẳng mái trái/, "Ngói phẳng"], ["thoat-nuoc", /^R1 D110/, "Ống mưa D110"], ["thoat-nuoc", /^R2 D110/, "Ống mưa D110"]],
  than: [["than", /^Tường trái/, "Tường trái, sát ranh"], ["than", /^Tường phải/, "Tường phải, xiên theo ranh"], ["than", /^Lanh tô/, "Lanh tô 90×300"], ["than", /^Bệ hiên/, "Hiên và bậc"], ["than", /^Đá ghép/, "Đá ghép đen"], ["than", /^Cột C1 A1/, "Cột A1"], ["than", /^Cột C1 B2/, "Cột B2"], ["than", /^Cột C1 C6/, "Cột C6"], ["than", /sân giặt$/, "Sân giặt"]],
  cua: [["cua", /^Cửa chính - khung/, "Cửa chính"], ["cua", /^Cửa ra sân giặt - khung/, "Cửa ra sân giặt"], ["cua", /^Cửa ngủ 1 - khung/, "Cửa ngủ 1"], ["cua", /^Cửa ngủ 2 - khung/, "Cửa ngủ 2"], ["cua", /^Cửa phòng làm việc - khung/, "Cửa phòng làm việc"], ["cua", /^Cửa WC khép kín - khung/, "Cửa WC ngủ 1"], ["cua", /^Cửa kính sọc - khung bao/, "Cửa WC chung"], ["cua", /^Vách kính trước phòng khách - khung/, "Vách kính trước"], ["cua", /^Vách kính hiên phòng khách - khung/, "Vách kính hiên"], ["cua", /^Cửa sổ phòng làm việc - khung/, "Cửa sổ làm việc"], ["cua", /^Cửa sổ ngủ 2 - khung/, "Cửa sổ ngủ 2"], ["cua", /^Cửa sổ ngủ 1 - khung/, "Cửa sổ ngủ 1"], ["cua", /^Cửa sổ ngủ 1 bên - khung/, "Cửa sổ ngủ 1 bên"], ["cua", /^Cửa sổ tròn - khung/, "Cửa sổ tròn"]],
  dien: [["dien", /^Tủ điện 36 module/, "Tủ điện"], ["dien", /^Hộp công tơ/, "Công tơ"], ["dien", /^Bộ sạc ô tô/, "Sạc ô tô"], ["dien", /^Tủ lam che ba dàn nóng/, "Ba dàn nóng"], ["dien", /^Dàn lạnh khách/, "Dàn lạnh khách"], ["dien", /^Dàn lạnh phòng làm việc/, "Dàn lạnh làm việc"], ["dien", /^Dàn lạnh ngủ 1/, "Dàn lạnh ngủ 1"], ["dien", /^Dàn lạnh ngủ 2/, "Dàn lạnh ngủ 2"], ["dien", /^Hộp đấu bếp từ/, "Bếp từ"], ["dien", /^Hộp điện nhẹ/, "Hộp mạng"], ["dien", /^Ổ tủ lạnh/, "Tủ lạnh"], ["dien", /^Ổ máy giặt/, "Máy giặt"], ["dien", /^CT bình nóng WC chung/, "Bình nóng WC chung"], ["dien", /^CT bình nóng WC khép kín/, "Bình nóng WC ngủ 1"], ["dien", /^Dây và cọc tiếp địa/, "Tiếp địa"]],
  "cap-nuoc": [["cap-nuoc", /^Bồn inox/, "Bồn 1000 L"], ["cap-nuoc", /^Bơm tăng áp/, "Bơm tăng áp"], ["cap-nuoc", /^Đồng hồ nước/, "Đồng hồ nước"], ["cap-nuoc", /^Vòi tưới sân/, "Vòi tưới sân"], ["cap-nuoc", /^L10 bếp D20/, "Chậu bếp"], ["cap-nuoc", /^L4 chậu rửa tay D20/, "Chậu rửa tay"], ["cap-nuoc", /^L5 sen WC chung D20/, "Sen WC chung"], ["cap-nuoc", /^L8 sen WC khép kín D20/, "Sen WC ngủ 1"], ["cap-nuoc", /^L9c vòi máy giặt D20/, "Máy giặt"], ["cap-nuoc", /^Vòi chậu giặt/, "Chậu giặt"], ["cap-nuoc", /^L1 D25/, "Ống cấp D25 dưới nền"]],
  "thoat-nuoc": [["thoat-nuoc", /^Tường bể/, "Bể phốt 3 ngăn"], ["thoat-nuoc", /^Hố ga 600/, "Hố ga"], ["thoat-nuoc", /^T2 ra cống/, "Ra cống ngõ D160"], ["thoat-nuoc", /^D3 D110/, "Trục ống phân D110"], ["thoat-nuoc", /^X1 D110/, "Trục thoát sàn D110"], ["thoat-nuoc", /^D1 D110/, "Xí WC chung"], ["thoat-nuoc", /^D2 D110/, "Xí WC ngủ 1"], ["thoat-nuoc", /^X6 D60/, "Chậu bếp"], ["thoat-nuoc", /^X4b/, "Chậu rửa tay"], ["thoat-nuoc", /^X8 máy giặt/, "Máy giặt"], ["thoat-nuoc", /^Nắp thông tắc/, "Nắp thông tắc"], ["thoat-nuoc", /^Thông hơi/, "Ống hơi lên mái"], ["thoat-nuoc", /^R1 D110/, "Mưa bên trái"], ["thoat-nuoc", /^R2 D110/, "Mưa bên phải"], ["thoat-nuoc", /^Lớp lọc/, "Vật liệu lọc"]],
  san: [["san", /^Mái cổng$/, "Mái cổng"], ["san", /^Tường tên nhà$/, "Tường tên nhà"], ["san", /^Cửa người - cánh/, "Cửa người"], ["san", /^Cổng xe - cánh trượt$/, "Cổng xe"], ["san", /^Đáy hồ/, "Hồ cá"], ["san", /^Thân xe VF 7/, "VF 7"]],
};

/* Món trong file sân chỉ có số thứ tự: đặt lại tên cho dễ hiểu */
const TEN_SO = [[525, 525, "Tường rào bên phải"], [602, 603, "Đá bước chân"], [604, 604, "Mặt nước hồ cá"], [605, 606, "Bậc đá thác nước"], [607, 618, "Đèn trụ sân vườn"], [619, 619, "Cột mái xe"], [621, 621, "Cột mái xe"], [623, 623, "Cột mái xe"], [620, 627, "Khung mái xe"], [628, 628, "Kính mái xe"]];

/* Bảng ống thoát, bản vẽ N2: dùng cho, cỡ, dài (m), đáy ống đầu, đáy ống cuối, độ dốc */
const ONG_THOAT = {
  D1: ["Xí WC chung", "D110", "2,99", "+0,11", "+0,06", "2,0%"], D2: ["Xí WC ngủ 1", "D110", "2,77", "+0,10", "+0,06", "2,0%"], D3: ["Trục ống phân", "D110", "5,23", "+0,06", "−0,05", "2,0%"], D5: ["Vào bể phốt", "D110", "3,59", "−0,40", "−0,45", "1,7%"],
  X1: ["Trục thoát sàn", "D110", "13,93", "−0,02", "−0,23", "1,5%"], X2: ["Ga sàn sân giặt", "D75", "1,67", "+0,00", "−0,01", "1,5%"], X4: ["Ga sàn WC chung", "D75", "4,51", "−0,02", "−0,08", "1,6%"], X4b: ["Chậu rửa tay", "D60", "2,41", "−0,04", "−0,07", "2,1%"], X5: ["WC ngủ 1", "D75", "5,17", "+0,05", "−0,02", "1,5%"], X6: ["Chậu bếp", "D60", "2,87", "+0,02", "−0,05", "3,2%"], X8: ["Máy giặt, có xi phông", "D60", "2,13", "+0,00", "−0,01", "1,9%"], X9: ["Chậu giặt, có xi phông", "D48", "2,31", "+0,01", "−0,01", "1,8%"],
  R1: ["Mưa, phễu trước bên trái", "D110", "7,73", "−0,13", "−0,21", "2,0%"], R2: ["Mưa, phễu bên phải", "D110", "12,25", "−0,55", "−0,71", "2,0%"], T1: ["Bể phốt sang hố ga", "D110", "0,70", "−0,51", "−0,52", "2,0%"], T2: ["Hố ga ra cống ngõ", "D160", "1,25", "−0,80", "−0,81", "1,0%"],
};

/* Thiết bị điện thuộc mạch nào, khi tên món không ghi sẵn mã mạch */
const MACH_THEO_TEN = [
  [/^(Downlight|Mặt sáng) (Phòng khách|Bếp ăn|Hiên)|^LED trần khách|^Đèn LED thanh dưới tủ bếp|^Đèn thả|^Hộp chờ quạt trần/, "M1"],
  [/^(Downlight|Mặt sáng) |^LED trần Ngủ|^Đèn gương|^Đèn tường sân giặt|^Quạt hút/, "M2"],
  [/^Đèn tường mái xe/, "M15"], [/^Bộ sạc ô tô/, "M16"], [/^Hộp đấu bơm tăng áp/, "M14"],
  [/^(Dàn|Giá dàn|Ống đồng).*khách$/, "M7"], [/^(Dàn|Giá dàn|Ống đồng)/, "M8"],
];
const TEN_BANG = { "Bộ sạc ô tô": "Bộ sạc ô tô điện", "Đèn LED thanh dưới tủ bếp": "Đèn LED dưới tủ bếp", "Hộp chờ quạt trần": "Chờ quạt trần" };

/* Nhóm nào được kẻ nét cạnh cho rõ khối */
const KE_NET = {
  mong: m => m.nhom !== "Thép", than: m => !/^(Đá ghép|Sàn gỗ sồi|Sàn hiên|Vữa|Len)/.test(m.ten), cua: m => /khung|cánh/.test(m.ten), mai: m => /Diềm|Máng|Giằng|Sân giặt|Ô kính/.test(m.ten),
  "thoat-nuoc": m => /Bể phốt|Hố ga|Nắp bể/.test(m.nhom) || m.ten === "Tấm đan đục lỗ",
};

/* Ống, dây, cốt thép: [bán kính thật (m), nét mảnh nhất (px)] để nhìn xa vẫn thấy */
const DAY_ONG = {
  dien: m => /Ống luồn/.test(m.nhom) ? [.009, 1.15] : /Cáp ngầm|Ống nguồn/.test(m.nhom + m.ten) ? [.013, 1.25] : /^(Mạng |Ống chờ|Ống đồng)/.test(m.ten) ? [.009, 1.0] : 0,
  "cap-nuoc": m => /^Ống/.test(m.nhom) && !/phụ kiện|vạch/.test(m.ten) ? [.011, 1.7] : 0,
  "thoat-nuoc": m => / D\d+$/.test(m.ten) ? [.03, 1.7] : 0,
  mong: m => m.nhom === "Thép" ? [.005, .55] : 0,
};

/* Độ nâng (m) của từng phần khi tách lớp */
const TACH = { mai: 6.4, dien: 4.7, than: 0, cua: 0, "noi-that": 0, san: 0, "cap-nuoc": -6.2, "thoat-nuoc": -6.2, mong: -10.2 };
const NHAN_TACH = [["mai", "Mái", "mai", 5.2], ["dien", "Điện", "dien", 3], ["than", "Thân nhà", "than", 2.2], ["cap-nuoc", "Cấp nước, thoát nước", "thoat-nuoc", .4], ["mong", "Móng", "mong", -.6]];
