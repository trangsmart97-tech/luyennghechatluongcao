// Giờ mở bài nghe (cô Trang chốt 08/12/2026 tối), theo khung chương trình v2:
//   Khách (chưa có mã riêng): tuần 1 và tuần 2 mở sẵn, miễn phí để xem.
//   Học sinh có mã: tuần 1 mở sẵn; từ tuần 2 mở đúng giờ.
// Giờ mở của bài: "moLuc" ghi trong bài nếu có; không có thì tính từ khung v2 như các bài đã đăng (QĐ-060):
//   bài 1 mở 05:15 thứ Hai đầu tuần, bài 2 mở 05:15 thứ Năm.
// Ngày thứ Hai chép từ ~/Desktop/luyende.tramtuduy.org/lich-khung-v2.js (KHUNG CHƯƠNG TRÌNH 18 TUẦN v2.xlsx).
var GioMo = (function () {
  "use strict";
  var THU_HAI = ["2026-12-14", "2026-12-21", "2026-12-28", "2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25",
    "2027-02-15", "2027-02-22", "2027-03-01", "2027-03-08", "2027-03-15", "2027-03-22", "2027-03-29",
    "2027-04-05", "2027-04-12", "2027-04-19", "2027-04-26"];
  var KHACH_MO_SAN = 2, HOC_SINH_MO_SAN = 1;

  function soBai(b) { var m = /bai-(\d+)$/.exec(b.ma || ""); return m ? +m[1] : 1; }
  // Giờ mở (mili giây); 0 = không có giờ mở.
  function moLuc(b) {
    if (b.moLuc) return Date.parse(b.moLuc) || 0;
    var d = THU_HAI[(b.tuan || 0) - 1];
    if (!d) return 0;
    return Date.parse(d + "T05:15:00+07:00") + (soBai(b) >= 2 ? 3 : 0) * 864e5;
  }
  // Giờ bài này còn khoá với người xem (0 = đã mở). coMa: người xem có mã học sinh.
  function khoaToi(b, coMa, nay) {
    if ((b.tuan || 0) <= (coMa ? HOC_SINH_MO_SAN : KHACH_MO_SAN)) return 0;
    var t = moLuc(b);
    return t && (nay || Date.now()) < t ? t : 0;
  }
  return { moLuc: moLuc, khoaToi: khoaToi, THU_HAI: THU_HAI };
})();
