// "Năm việc của đôi tai" và thang bốn bậc (cô Trang duyệt 08/12/2026): Tai tò mò · Tai kiên nhẫn · Tai thính · Tai thám hiểm.
// Đo bằng điều kiện nghe (CEFR, Cambridge Key/PET, Field 2013, GSE), không dùng Nhớ/Hiểu. Luật giống hệt hàm noi_bo.ln_khoi_nghe
// trong migration 20261211000001_ln_doi_tai.sql; trang tính ở máy học sinh cho tới khi máy chủ trả khối này (cờ DOI_TAI_MAY_CHU).
// Bản ghi trên máy: localStorage "luyennghe-doi-tai" = { lam: [ { bai, tieuDe, tuan, lan, luc, lanNghe, cham, giong, doDai, wpm,
//   phut, media, cau: [ { id, loai, viec, dung, loi, chac, doiCach, doan, cum, tuSua, viet } ] } ] }.
var DoiTai = (function () {
  "use strict";
  var KHOA = "luyennghe-doi-tai", NGAY = 864e5;
  var VIEC = {
    NG1: { ten: "Bắt chi tiết", phu: "giờ, số, nơi chốn, màu, liệt kê" },
    NG2: { ten: "Bắt trọn cụm từ", phu: "viết đủ cả đuôi “-s”, “-ed” và “a”, “the”" },
    NG3: { ten: "Nắm ý chính", phu: "bài nói về điều gì" },
    NG4: { ten: "Nhận ra cách nói khác", phu: "câu hỏi không lặp đúng chữ trong bài" },
    NG5: { ten: "Suy ra", phu: "lý do, cảm xúc, nghĩa của từ lạ" }
  };
  var BAC = ["Chưa nghe", "Tai tò mò", "Tai kiên nhẫn", "Tai thính", "Tai thám hiểm"];
  var LOI_BAC = ["",
    "Bạn chịu nghe lại để tìm cho ra. Người nghe giỏi nào cũng bắt đầu từ đây.",
    "Nghe thêm một lượt, hay nghe chậm lại một chút, là bạn bắt được ngay.",
    "Hai lượt nghe, tốc độ thật, bạn đã bắt trọn, như trong phòng thi.",
    "Giọng lạ, bài dài, câu hỏi đổi cách nói, tai bạn vẫn bắt được."];

  // 16 tên kỹ năng nghe của bài → năm việc (cùng luật với noi_bo.ln_viec).
  function viecCua(loai, kn, viec) {
    kn = String(kn || "");
    if (/^NG[1-5]$/.test(viec || "")) return viec;
    if (/ý chính/.test(kn)) return "NG3";
    if (/suy ra|đoán nghĩa|thái độ|cảm xúc/.test(kn)) return "NG5";
    if (/cách nói khác|đổi cách nói|lời khác|nói lại/.test(kn)) return "NG4";
    if (loai === "dien" && /cụm|động từ|âm cuối/.test(kn)) return "NG2";
    if (/chi tiết|nơi chốn|địa điểm|số|thời gian|giờ|trình tự|màu|liệt kê/.test(kn)) return "NG1";
    return loai === "dien" ? "NG2" : "NG1";
  }

  function doc() {
    try { var d = JSON.parse(localStorage.getItem(KHOA) || "{}"); return Array.isArray(d.lam) ? d.lam : []; } catch (e) { return []; }
  }
  function luu(ds) { try { localStorage.setItem(KHOA, JSON.stringify({ lam: ds.slice(-120) })); } catch (e) { /* máy chặn lưu: bỏ qua */ } }
  function them(ban) { var ds = doc(); ds.push(ban); luu(ds); return ds; }
  function soLanTruoc(bai) { return doc().filter(function (r) { return r.bai === bai; }).length; }
  // Một chỗ tự sửa đúng sau khi nghe lại: ghi vào lần nộp gần nhất của bài.
  function tuSua(bai, id, viet) {
    var ds = doc();
    for (var i = ds.length - 1; i >= 0; i--) if (ds[i].bai === bai) {
      ds[i].cau.forEach(function (c) { if (c.id === id && !c.dung) { c.tuSua = true; c.viet = viet || c.viet || ""; } });
      break;
    }
    luu(ds);
  }

  // Số từ mỗi phút: đếm chữ của bản chép lời, bỏ tên người nói và dòng ghi chú trong ngoặc (như máy chủ).
  function tuMoiPhut(chep, giay) {
    if (!chep || !(giay > 5)) return null;
    var t = String(chep).replace(/(^|\n)\([^\n]*\)/g, "").replace(/(^|\n)[^\n:]{1,30}:/g, "$1");
    var n = t.split(/\s+/).filter(function (w) { return /[A-Za-z0-9]/.test(w); }).length;
    return n ? Math.round(n / (giay / 60)) : null;
  }

  // Bậc của năm việc: lần nộp đầu của mỗi bài, 28 ngày gần nhất.
  function tinh(ds, nay) {
    nay = nay || Date.now();
    var dau = ds.filter(function (r) { return r.lan === 1 && nay - r.luc < 28 * NGAY; });
    var cau = [], truot = {}, ganNG2 = null;
    dau.forEach(function (r) {
      var kho = (r.giong && r.giong !== "Mỹ") || (r.doDai || 0) >= 90 || (r.wpm || 0) >= 140;
      var dk = (r.lanNghe || 0) <= 2 && !r.cham;
      r.cau.forEach(function (c) {
        if (c.dung === null || c.dung === undefined || !c.viec) return;
        cau.push({ bai: r.bai, luc: r.luc, viec: c.viec, loi: c.loi, chac: c.chac, doiCach: c.doiCach,
          dn: !!c.dung || c.loi === "chinh-ta", dk: dk, kho: kho });
        if (c.loi) truot[c.loi] = (truot[c.loi] || 0) + 1;
        if (c.viec === "NG2" && (!ganNG2 || r.luc > ganNG2.luc)) ganNG2 = r;
      });
    });
    var giaiMa = !!ganNG2 && ganNG2.cau.some(function (c) { return c.viec === "NG2" && (c.loi === "am-cuoi" || c.loi === "mao-tu"); });
    var viec = {};
    Object.keys(VIEC).forEach(function (v) {
      var x = cau.filter(function (c) { return c.viec === v; });
      if (!x.length) return;
      var dem = function (f) { return x.filter(f).length; };
      var baiCua = function (f) { var s = {}; x.filter(f).forEach(function (c) { s[c.bai] = 1; }); return Object.keys(s).length; };
      var t = { tong: x.length, dung: dem(function (c) { return c.dn; }), bai: baiCua(function () { return true; }),
        nThi: dem(function (c) { return c.dk; }), bThi: baiCua(function (c) { return c.dk; }), dThi: dem(function (c) { return c.dk && c.dn; }),
        nKd: dem(function (c) { return c.dk && c.chac !== "doan"; }), dKd: dem(function (c) { return c.dk && c.dn && c.chac !== "doan"; }),
        coKho: x.some(function (c) { return c.dk && c.kho; }),
        nChac: dem(function (c) { return c.chac === "chac"; }), chacSai: dem(function (c) { return c.chac === "chac" && !c.dn; }),
        coCaCau: x.some(function (c) { return c.doiCach === "ca-cau" && c.dn; }) };
      var b = t.nThi >= 10 && t.bThi >= 3 && t.coKho && t.nKd > 0 && t.dKd >= 0.7 * t.nKd && t.chacSai <= 0.15 * t.nChac && t.dThi >= 0.7 * t.nThi ? 4
        : t.nThi >= 6 && t.bThi >= 2 && t.dThi >= 0.7 * t.nThi ? 3
        : t.dung >= 0.7 * t.tong ? 2 : 1;
      if (t.tong < 4 || t.bai < 2) b = 0;   // cô duyệt 08/12: đủ 4 câu từ 2 bài mới xếp bậc ("đang nghe thêm")
      if (v === "NG2" && giaiMa) b = Math.min(b, 2);
      if (v === "NG4" && !t.coCaCau) b = Math.min(b, 3);
      t.bac = b; viec[v] = t;
    });
    var tuan = {};
    ds.forEach(function (r) {
      if (!r.tuan) return;
      var w = tuan[r.tuan] || (tuan[r.tuan] = { phut: 0, dung: 0, tong: 0 });
      w.phut += r.phut || 0;
      if (r.lan === 1) r.cau.forEach(function (c) { if (c.dung !== null && c.dung !== undefined) { w.tong += 1; if (c.dung) w.dung += 1; } });
    });
    var soTuSua = 0;
    ds.forEach(function (r) { r.cau.forEach(function (c) { if (c.tuSua) soTuSua += 1; }); });
    return { viec: viec, truot: truot, tuSua: soTuSua, soBai: dau.length, tuan: tuan };
  }
  // Giọt mật của tuần (luật cô 05/12): phút nghe ≥ 80% của số bài × 15 phút, lần đầu đúng ≥ 70%.
  function coGiot(w, soBai) { return !!w && w.tong > 0 && w.phut >= 0.8 * 15 * (soBai || 2) && w.dung >= 0.7 * w.tong; }

  // Câu gợi ý bậc kế tiếp (chỉ nói điều cần làm, không so với bạn khác).
  function buocToi(v, t) {
    if (!t) return "";
    if (t.bac >= 4) return "Bạn đang ở bậc cao nhất của việc này. Giữ thói quen nghe đủ hai lượt nhé.";
    if (t.bac === 3) return v === "NG4" ? "Bạn sẽ thành “Tai thám hiểm” khi bắt được cả câu hỏi đổi hẳn cách nói, ở bài giọng lạ hoặc bài dài hơn."
      : "Bạn sẽ thành “Tai thám hiểm” khi bắt được cả ở bài giọng Anh hoặc bài dài hơn, và câu nào bấm “Chắc” cũng đúng.";
    if (t.bac === 2) {
      var duDieuKien = t.nThi > 0 && t.dThi >= 0.7 * t.nThi && (t.bThi < 2 || t.nThi < 6);
      if (v === "NG2" && t.nThi >= 6 && t.bThi >= 2 && t.dThi >= 0.7 * t.nThi) return "Bạn sẽ thành “Tai thính” khi viết đủ cả đuôi “-s”, “-ed” và “a”, “the” ở bài sau.";
      return duDieuKien ? "Bạn sẽ thành “Tai thính” khi bài tiếp theo cũng chỉ cần 2 lượt nghe ở tốc độ thật như vậy."
        : "Bạn sẽ thành “Tai thính” khi bắt được chỉ sau hai lượt nghe, ở tốc độ thật, qua ít nhất 2 bài.";
    }
    return "Bạn sẽ thành “Tai kiên nhẫn” khi nghe lại đúng đoạn khó rồi bắt được 7 trên 10 câu loại này.";
  }

  // Túi từ: cụm bạn đã điền đúng (lần nào cũng được), mỗi cụm nhớ đoạn bản ghi để nghe lại.
  function tuiTu(ds) {
    var gap = {}, ra = [];
    ds.forEach(function (r) {
      r.cau.forEach(function (c) {
        var cum = c.dung && c.loai === "dien" ? c.cum : c.tuSua && c.loai === "dien" ? c.viet : "";
        cum = String(cum || "").trim();
        if (!cum || gap[cum.toLowerCase()]) return;
        gap[cum.toLowerCase()] = 1;
        ra.push({ cum: cum, bai: r.bai, tieuDe: r.tieuDe, media: r.media, doan: c.doan });
      });
    });
    return ra;
  }

  return { VIEC: VIEC, BAC: BAC, LOI_BAC: LOI_BAC, viecCua: viecCua, doc: doc, them: them, soLanTruoc: soLanTruoc,
    tuSua: tuSua, tuMoiPhut: tuMoiPhut, tinh: tinh, coGiot: coGiot, buocToi: buocToi, tuiTu: tuiTu };
})();
