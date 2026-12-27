/* Hai nút «In đề số …» và «In đáp án đề số …» trên thanh công cụ sách lật.
   Dùng chung cho mọi sách: <script src="/toan-song-ngu/in-de.js"></script> đặt cuối body. */
(() => {
  const chon = document.getElementById('chon'), khung = document.getElementById('in');
  if (!chon || !khung || typeof napIn !== 'function' || document.getElementById('bInDe')) return;

  const css = document.createElement('style');
  css.textContent = `#bar #bIn{display:none}
#bar button.indoc{display:inline-block;background:#15803d;color:#fff;white-space:nowrap}
#bar button.indoc.mo{opacity:.5}
@media print{#tam,#thanhTai{display:none!important}}`;
  document.head.appendChild(css);

  const tao = id => {
    const b = document.createElement('button');
    b.type = 'button'; b.id = id; b.className = 'indoc';
    return b;
  };
  const nutDe = tao('bInDe'), nutDa = tao('bInDa');
  chon.after(nutDe, nutDa);

  // Đề đang xem (hoặc đang chọn), đánh số từ 0; null khi đang ở bìa, mục lục…
  const so = () => { const m = deDangXem(); return m === null ? null : +m.slice(1); };
  const ghiNhan = () => {
    const i = so(), n = i === null ? '…' : i + 1;
    nutDe.textContent = `🖨 In đề số ${n}`;
    nutDa.textContent = `🖨 In đáp án đề số ${n}`;
    [nutDe, nutDa].forEach(b => b.classList.toggle('mo', i === null));
  };

  let dangIn = null, tenCu = null; // dangIn: trang mà người dùng vừa bấm in
  const dung = () => {
    const [loai, i] = dangIn;
    khung.innerHTML = (loai === 'de' ? DE : DA)[i].map(s =>
      s.trimStart().startsWith('<') ? `<div class="trda">${s}</div>` : `<img src="${s}" alt="">`).join('');
  };
  removeEventListener('beforeprint', napIn);
  addEventListener('beforeprint', () => {
    if (!dangIn) return napIn();
    // Giữ nguyên ảnh đã nạp; chỉ dựng lại khi khung đã bị thay.
    if (khung.dataset.in !== dangIn.join()) { dung(); khung.dataset.in = dangIn.join(); }
  });
  addEventListener('afterprint', () => { if (tenCu !== null) { document.title = tenCu; tenCu = null; } });

  // Ảnh trang được nạp dần (tai:…, goi:…) nên phải chờ đủ rồi mới in.
  const du = () => [...khung.querySelectorAll('img')].every(a =>
    /^(blob:|data:|https?:)|\.(webp|png|jpe?g)(\?|$)/.test(a.getAttribute('src') || '') && a.complete && a.naturalWidth > 0);

  async function inRa(loai, nut) {
    const i = so();
    if (i === null) return alert('Lật tới một đề, hoặc chọn đề ở ô «Chọn đề», rồi bấm nút này nhé.');
    nut.disabled = true; nut.textContent = 'Đang chuẩn bị…';
    dangIn = [loai, i];
    dung(); khung.dataset.in = dangIn.join();
    const het = Date.now() + 60000;
    while (!du() && Date.now() < het) await new Promise(x => setTimeout(x, 150));
    nut.disabled = false; ghiNhan();
    if (!du()) { dangIn = null; return alert('Chưa tải đủ trang. Kiểm tra mạng rồi bấm lại nhé.'); }
    if (tenCu === null) tenCu = document.title; // tên gợi ý khi lưu thành PDF
    document.title = `${loai === 'de' ? 'De so' : 'Dap an de so'} ${String(i + 1).padStart(2, '0')} - ${tenCu}`;
    print();
  }
  nutDe.onclick = () => inRa('de', nutDe);
  nutDa.onclick = () => inRa('da', nutDa);
  // Bấm sang chỗ khác thì Ctrl+P trở lại in theo trang đang xem.
  addEventListener('click', e => {
    if (!e.target.closest('.indoc')) { dangIn = null; delete khung.dataset.in; }
  }, true);

  const veCu = render;
  render = () => { veCu(); ghiNhan(); };
  render();
  if (typeof fit === 'function') fit();
})();
