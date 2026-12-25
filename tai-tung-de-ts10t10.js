/* Nút tải riêng từng đề (Word, PDF) ở trang cuối mỗi đề và mỗi đáp án trong sách lật.
   Gắn sau đoạn mã chính của sách:
   <script src="tai-tung-de.js" data-ma="t9ck" data-ten="Toan 9 cuoi HKII"></script>
   - PDF: ghép ngay trên máy người xem từ chính ảnh các trang của đề (khổ A4).
   - Word: lấy đúng đoạn của đề đó trong gói word-<mã>-<k>.bin theo mục lục word-<mã>.json. */
(() => {
  const the = document.currentScript, MA = the.dataset.ma, TEN = the.dataset.ten;
  const WORD = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  const css = document.createElement('style');
  css.textContent = `
/* chừa một dải riêng dưới trang cuối để nút không che chữ */
.page:has(>.tai-de) .scan{height:calc(100% - 36px)}
.tai-de{position:absolute;left:50%;bottom:5px;transform:translateX(-50%);z-index:4;display:flex;gap:5px;align-items:center;white-space:nowrap;font:700 12px "Segoe UI",Arial,sans-serif;background:rgba(255,255,255,.96);border:1.5px solid #c9ced8;border-radius:20px;padding:3px 8px;box-shadow:0 2px 8px rgba(0,0,0,.18)}
.tai-de span{color:#444;font-weight:600}
.tai-de button{border:0;border-radius:12px;padding:4px 9px;cursor:pointer;color:#fff;font:700 12px "Segoe UI",Arial,sans-serif;background:#1d5fbf}
.tai-de button.pdf{background:#b3261e}
.tai-de button[disabled]{opacity:.55;cursor:wait}
#modal .tai-de{position:static;transform:none;width:max-content;max-width:100%;flex-wrap:wrap;justify-content:center;margin:12px auto 30px;font-size:15px;white-space:normal;padding:8px 12px}
#modal .tai-de button{position:static;font-size:15px;padding:9px 14px}
/* điện thoại: trang sách bị thu nhỏ nên đưa nút xuống thanh lớn cuối màn hình */
#thanhTai{display:none;flex:none;grid-template-columns:1fr 1fr;gap:6px;padding:8px 10px calc(8px + env(safe-area-inset-bottom));background:#161b28;font-family:"Segoe UI",Arial,sans-serif}
#thanhTai b{grid-column:1/-1;color:#fff;font-size:14px;text-align:center}
#thanhTai button{border:0;border-radius:10px;min-height:44px;color:#fff;font:700 15px "Segoe UI",Arial,sans-serif;background:#1d5fbf}
#thanhTai button.pdf,#tam .pdf{background:#b3261e}
html.tai-nho #thanhTai.co{display:grid}
html.tai-nho #book .tai-de{display:none}
html.tai-nho #book .page:has(>.tai-de) .scan{height:100%}
html.tai-nho #goiy{display:none}
/* cầm ngang: gộp một hàng để trang sách còn đủ lớn */
@media (max-height:500px){#thanhTai{grid-template-columns:repeat(4,1fr);padding:5px 8px}#thanhTai b{display:none}#thanhTai button{min-height:38px;font-size:14px}}
#tam{position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.75);display:flex;align-items:flex-end;justify-content:center;font-family:"Segoe UI",Arial,sans-serif}
#tam>div{background:#fff;color:#1d1d1f;width:100%;max-width:460px;border-radius:16px 16px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));text-align:center;font-size:15px;line-height:1.45}
#tam a,#tam button{display:block;box-sizing:border-box;width:100%;margin-top:10px;padding:13px;border:0;border-radius:10px;font:700 16px "Segoe UI",Arial,sans-serif;text-decoration:none;color:#fff;background:#1d5fbf;cursor:pointer}
#tam .gui{background:#1b7f3b}
#tam .dong{background:#e4e7ee;color:#1d1d1f}
#tam .canh{background:#fff3cd;border-radius:10px;padding:10px;margin-bottom:8px;text-align:left}
@media print{.tai-de,#thanhTai,#tam{display:none!important}}`;
  document.head.appendChild(css);

  const nut = (loai, kieu, i, chu) =>
    `<button type="button" class="${kieu}" data-tai="${loai}:${kieu}:${i}">${chu}</button>`;
  const khung = p => `<div class="tai-de"><span>⬇ Đề ${p.de + 181}:</span>` +
    nut('de', 'word', p.de, 'Đề Word') + nut('de', 'pdf', p.de, 'Đề PDF') +
    nut('da', 'word', p.de, 'Đáp án Word') + nut('da', 'pdf', p.de, 'Đáp án PDF') + '</div>';

  // Sách gọi noi(trang) cả khi dựng trang lẫn khi phóng to, nên chỉ cần bọc hàm này.
  const noiCu = noi;
  noi = p => {
    let h = noiCu(p);
    if (p && (p.k === 'de' || p.k === 'da') && p.j === (p.k === 'de' ? DE : DA)[p.de].length - 1) h += khung(p);
    return h;
  };

  const tenTep = (loai, i, duoi) =>
    `${loai === 'de' ? 'De so' : 'Dap an de so'} ${String(i + 181).padStart(2, '0')} - ${TEN}.${duoi}`;

  // Trình duyệt nằm trong Zalo, Facebook… thường không cho lưu tệp.
  const TRONG_APP = /Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\//i.test(navigator.userAgent);
  const laNho = () => matchMedia('(pointer:coarse)').matches || innerWidth < 700 || innerHeight < 500;

  // Trên điện thoại: hiện bảng có liên kết thật để người dùng tự chạm, máy mới chịu lưu.
  function bangLuu(blob, ten) {
    document.getElementById('tam')?.remove();
    const url = URL.createObjectURL(blob), tam = document.createElement('div');
    tam.id = 'tam';
    tam.innerHTML = '<div>' + (TRONG_APP
      ? '<div class="canh"><b>Đang mở trong Zalo/Facebook nên máy có thể không lưu được.</b><br>Thầy cô bấm dấu ⋮ hoặc ⋯ ở góc trên → <b>Mở bằng trình duyệt</b> (Chrome, Safari) rồi tải lại.</div>'
      : '') + '<div>Đã tạo xong tệp<br><b></b></div><a class="luu">⬇ Lưu vào máy</a></div>';
    const hop = tam.firstChild;
    hop.querySelector('div:not(.canh) b').textContent = ten;
    const a = hop.querySelector('a');
    a.href = url; a.download = ten;
    const them = (lop, chu, lam) => {
      const n = document.createElement('button');
      n.type = 'button'; n.className = lop; n.textContent = chu; n.onclick = () => lam(n);
      hop.appendChild(n);
    };
    const tep = new File([blob], ten, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [tep] }))
      them('gui', '📤 Gửi Zalo / Lưu vào Tệp', () => navigator.share({ files: [tep] }).catch(() => {}));
    if (TRONG_APP && navigator.clipboard)
      them('chep', '🔗 Chép địa chỉ sách', n => navigator.clipboard.writeText(location.href)
        .then(() => { n.textContent = '✓ Đã chép, dán vào Chrome/Safari'; }, () => {}));
    them('dong', 'Đóng', () => { tam.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); });
    ['touchstart', 'touchend', 'click'].forEach(k => tam.addEventListener(k, e => e.stopPropagation()));
    document.body.appendChild(tam);
  }

  function luu(blob, ten) {
    if (laNho() || TRONG_APP) return bangLuu(blob, ten);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = ten;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  let mucLuc;
  const goi = {};
  async function taiWord(loai, i) {
    // Sách đề tuyển sinh 10 đã có sẵn Word từng đề (10 đề một tệp, dạng base64).
    if (MA === 'ts10t10') {
      const r = await fetch(`ts10t10-w${loai === 'de' ? 'd' : 'a'}${Math.floor(i / 10)}.json`);
      if (!r.ok) throw 0;
      const b = atob((await r.json())[i % 10]);
      return luu(new Blob([Uint8Array.from(b, c => c.charCodeAt(0))], { type: WORD }), tenTep(loai, i, 'docx'));
    }
    mucLuc ??= fetch(`word-${MA}.json`).then(r => { if (!r.ok) throw 0; return r.json(); })
      .catch(e => { mucLuc = null; throw e; });
    const [k, dau, dai] = (await mucLuc)[loai][i];
    const url = `word-${MA}-${k}.bin`;
    let buf = goi[url];
    if (!buf) {
      const r = await fetch(url, { headers: { Range: `bytes=${dau}-${dau + dai - 1}` } });
      if (!r.ok) throw 0;
      buf = await r.arrayBuffer();
      // Máy chủ bỏ qua Range thì trả cả gói: giữ lại để lần sau khỏi tải nữa.
      if (r.status !== 206) goi[url] = buf;
    }
    if (buf.byteLength !== dai) buf = buf.slice(dau, dau + dai);
    if (buf.byteLength !== dai) throw 0;
    luu(new Blob([buf], { type: WORD }), tenTep(loai, i, 'docx'));
  }

  // Ảnh trang: sách để dạng "tai:…" rồi nạp dần bằng napAnh().
  function layAnh(src) {
    return new Promise((xong, loi) => {
      const img = new Image();
      const hen = setTimeout(loi, 60000);
      img.onload = () => { clearTimeout(hen); xong(img); };
      img.onerror = () => { clearTimeout(hen); loi(); };
      img.setAttribute('src', src);
      if (src.startsWith('tai:')) napAnh(img);
    });
  }

  async function sangJpeg(img) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0);
    const b = await new Promise(x => c.toBlob(x, 'image/jpeg', 0.92));
    return { w: c.width, h: c.height, byte: new Uint8Array(await b.arrayBuffer()) };
  }

  // Tệp PDF tối giản: mỗi trang A4 chứa một ảnh JPEG, giữ đúng tỉ lệ.
  function ghepPdf(anh) {
    const A4W = 595.28, A4H = 841.89;
    const ma = s => new TextEncoder().encode(s);
    const phan = [], vitri = [];
    let dai = 0;
    const them = x => { const b = typeof x === 'string' ? ma(x) : x; phan.push(b); dai += b.length; };
    const doiTuong = (so, ...noidung) => { vitri[so] = dai; them(`${so} 0 obj\n`); noidung.forEach(them); them('\nendobj\n'); };
    them('%PDF-1.4\n');
    const n = anh.length;
    doiTuong(1, '<< /Type /Catalog /Pages 2 0 R >>');
    doiTuong(2, `<< /Type /Pages /Count ${n} /Kids [${anh.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
    anh.forEach((a, i) => {
      const t = 3 + i * 3, ti = Math.min(A4W / a.w, A4H / a.h), w = a.w * ti, h = a.h * ti;
      const ve = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${((A4W - w) / 2).toFixed(2)} ${((A4H - h) / 2).toFixed(2)} cm /A Do Q`;
      doiTuong(t, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4W} ${A4H}] /Resources << /XObject << /A ${t + 2} 0 R >> >> /Contents ${t + 1} 0 R >>`);
      doiTuong(t + 1, `<< /Length ${ve.length} >>\nstream\n${ve}\nendstream`);
      doiTuong(t + 2, `<< /Type /XObject /Subtype /Image /Width ${a.w} /Height ${a.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${a.byte.length} >>\nstream\n`, a.byte, '\nendstream');
    });
    const goc = dai, tong = 3 + n * 3;
    them(`xref\n0 ${tong}\n0000000000 65535 f \n`);
    for (let so = 1; so < tong; so++) them(String(vitri[so]).padStart(10, '0') + ' 00000 n \n');
    them(`trailer\n<< /Size ${tong} /Root 1 0 R >>\nstartxref\n${goc}\n%%EOF\n`);
    return new Blob(phan, { type: 'application/pdf' });
  }

  async function taiPdf(loai, i) {
    const anh = [];
    for (const src of (loai === 'de' ? DE : DA)[i]) anh.push(await sangJpeg(await layAnh(src)));
    luu(ghepPdf(anh), tenTep(loai, i, 'pdf'));
  }

  // Bắt ở pha "capture" để bấm nút không làm lật trang hay đóng khung phóng to.
  addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-tai]');
    if (!b) return;
    e.stopPropagation(); e.preventDefault();
    if (b.disabled) return;
    const [loai, kieu, i] = b.dataset.tai.split(':'), chu = b.textContent;
    b.disabled = true; b.textContent = 'Đang tạo…';
    try { await (kieu === 'word' ? taiWord : taiPdf)(loai, +i); b.textContent = laNho() ? '✓ Xong' : '✓ Đã tải'; }
    catch (_) { b.textContent = 'Lỗi, bấm lại'; }
    setTimeout(() => { b.textContent = chu; b.disabled = false; }, 2000);
  }, true);

  // Thanh nút lớn cho điện thoại, theo đề đang xem (trang nào của đề cũng có).
  const thanh = document.createElement('div');
  thanh.id = 'thanhTai';
  document.getElementById('stage').after(thanh);
  ['touchstart', 'touchend'].forEach(k => thanh.addEventListener(k, e => e.stopPropagation()));
  let dangHien = '';
  function capNhat() {
    const nho = laNho(), m = nho ? deDangXem() : null;
    document.documentElement.classList.toggle('tai-nho', nho);
    const khoa = m === null ? '' : String(+m.slice(1));
    if (khoa !== dangHien) {
      dangHien = khoa;
      const i = +khoa;
      thanh.innerHTML = khoa === '' ? '' : `<b>⬇ Tải đề số ${i + 181}</b>` +
        nut('de', 'word', i, 'Đề Word') + nut('de', 'pdf', i, 'Đề PDF') +
        nut('da', 'word', i, 'Đáp án Word') + nut('da', 'pdf', i, 'Đáp án PDF');
      thanh.classList.toggle('co', khoa !== '');
    }
    fit();
  }
  const renderCu = render;
  render = () => { renderCu(); capNhat(); };

  render();
})();
