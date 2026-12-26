/* Nút «Chiếu đề» ở trang đầu mỗi đề trong sách lật: tải tệp PowerPoint có câu hỏi bấm được.
   <script src=".../chieu-de.js" data-ma="t9ck" data-ten="Toan 9 cuoi HKII"></script> (đặt sau đoạn mã chính của sách)
   Tệp được ghép ngay trên máy: phần riêng của đề (chieu-<mã>-<k>.bin) + hình, tiếng dùng chung (chieu-<mã>-chung.bin). */
(() => {
  const the = document.currentScript, MA = the.dataset.ma, TEN = the.dataset.ten, GOC = the.src;
  const PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

  const css = document.createElement('style');
  css.textContent = `
.page:has(>.chieu-de) .scan{height:calc(100% - 36px)}
.chieu-de{position:absolute;left:50%;bottom:5px;transform:translateX(-50%);z-index:4;white-space:nowrap;border:0;border-radius:20px;padding:6px 18px;cursor:pointer;color:#fff;background:#d9480f;font:700 13px "Segoe UI",Arial,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.25)}
.chieu-de[disabled]{opacity:.6;cursor:wait}
#modal .chieu-de{position:static;transform:none;display:block;margin:12px auto;font-size:17px;padding:11px 24px}
#baoChieu{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:60;width:min(92vw,440px);background:#14235c;color:#fff;border-radius:14px;padding:14px 16px;font:15px/1.5 "Segoe UI",Arial,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.4)}
#baoChieu button{margin-top:8px;border:0;border-radius:8px;padding:6px 18px;background:#fff;color:#14235c;font-weight:700;cursor:pointer}
@media print{.chieu-de,#baoChieu{display:none!important}}`;
  document.head.appendChild(css);

  const noiCu = noi;
  noi = p => {
    let h = noiCu(p);
    if (p && p.k === 'de' && p.j === 0)
      h += `<button type="button" class="chieu-de" data-chieu="${p.de}">▶ Chiếu đề ${p.de + 1} (PowerPoint)</button>`;
    return h;
  };

  const lay = async (ten, dau, dai) => {
    const r = await fetch(new URL(ten, GOC), dai === undefined ? {} : { headers: { Range: `bytes=${dau}-${dau + dai - 1}` } });
    if (!r.ok) throw 0;
    let b = await r.arrayBuffer();
    if (dai !== undefined && b.byteLength !== dai) b = b.slice(dau, dau + dai);
    if (dai !== undefined && b.byteLength !== dai) throw 0;
    return new Uint8Array(b);
  };

  const so = n => new Uint8Array([n & 255, n >>> 8 & 255]);
  const so4 = n => new Uint8Array([n & 255, n >>> 8 & 255, n >>> 16 & 255, n >>> 24 & 255]);
  const noiByte = ds => {
    const ra = new Uint8Array(ds.reduce((t, x) => t + x.length, 0));
    let i = 0;
    for (const x of ds) { ra.set(x, i); i += x.length; }
    return ra;
  };

  // Chèn thêm hình và tiếng (để nguyên, không nén) vào gói zip của đề.
  function ghep(zip, them, chung, kho) {
    const v = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    const e = zip.length - 22;
    if (v.getUint32(e, true) !== 0x06054b50) throw 0;
    const soMuc = v.getUint16(e + 10, true), dauDm = v.getUint32(e + 16, true);
    const than = [zip.subarray(0, dauDm)], dm = [zip.subarray(dauDm, e)];
    let vitri = dauDm;
    for (const [ten, khoa] of them) {
      const [dau, dai, crc] = chung[khoa], data = kho.subarray(dau, dau + dai), t = new TextEncoder().encode(ten);
      const phanChung = [so(0), so(0), so(0), so(0x21), so4(crc), so4(dai), so4(dai), so(t.length), so(0)];
      const dauMuc = noiByte([so4(0x04034b50), so(20), ...phanChung, t]);
      than.push(dauMuc, data);
      dm.push(noiByte([so4(0x02014b50), so(20), so(20), ...phanChung, so(0), so(0), so(0), so4(0), so4(vitri), t]));
      vitri += dauMuc.length + dai;
    }
    const dmMoi = noiByte(dm), n = soMuc + them.length;
    than.push(dmMoi, noiByte([so4(0x06054b50), so(0), so(0), so(n), so(n), so4(dmMoi.length), so4(vitri), so(0)]));
    return new Blob(than, { type: PPTX });
  }

  let mucLuc, kho;
  async function tao(i) {
    mucLuc ??= lay(`chieu-${MA}.json`).then(b => JSON.parse(new TextDecoder().decode(b)))
      .catch(e => { mucLuc = null; throw e; });
    const ml = await mucLuc;
    kho ??= lay(ml.khoChung).catch(e => { kho = null; throw e; });
    const [k, dau, dai, them] = ml.de[i];
    const [zip, chung] = await Promise.all([lay(`chieu-${MA}-${k}.bin`, dau, dai), kho]);
    return ghep(zip, them, ml.chung, chung);
  }

  function bao(ten) {
    document.getElementById('baoChieu')?.remove();
    const d = document.createElement('div');
    d.id = 'baoChieu';
    d.innerHTML = '<b></b><br>1. Mở tệp bằng PowerPoint trên máy tính.<br>2. Nếu có thanh vàng, bấm <b>Bật chỉnh sửa</b>.<br>'
      + '3. Bấm <b>F5</b> để chiếu, rồi bấm vào đáp án.<br><button type="button">Đã hiểu</button>';
    d.querySelector('b').textContent = '✓ Đã tải: ' + ten;
    d.querySelector('button').onclick = () => d.remove();
    ['touchstart', 'touchend', 'click'].forEach(s => d.addEventListener(s, e => e.stopPropagation()));
    document.body.appendChild(d);
  }

  addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-chieu]');
    if (!b) return;
    e.stopPropagation(); e.preventDefault();
    if (b.disabled) return;
    const i = +b.dataset.chieu, chu = b.textContent;
    b.disabled = true; b.textContent = 'Đang tạo tệp chiếu…';
    try {
      const ten = `Chieu De so ${String(i + 1).padStart(2, '0')} - ${TEN}.pptx`;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(await tao(i)); a.download = ten;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      bao(ten);
      b.textContent = chu;
    } catch (_) { b.textContent = 'Lỗi mạng, bấm lại'; setTimeout(() => { b.textContent = chu; }, 2500); }
    b.disabled = false;
  }, true);

  render();
})();
