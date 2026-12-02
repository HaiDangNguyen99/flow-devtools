// Điều khiển Google Flow trong Chrome của bạn qua cổng CDP (Chrome mở bằng mau/mo-chrome-flow.cmd).
// Cần Node 22+ (có sẵn fetch và WebSocket). Cổng: biến CDP_PORT, mặc định 9500.
//
// node cdp.js eval "<biểu thức JS>"         in kết quả (await được)
// node cdp.js shot <tệp.png>                chụp màn hình tab Flow
// node cdp.js key <Enter|Escape>            bấm phím
// node cdp.js type "<chữ>"                  chèn cả đoạn vào ô đang chọn bằng một lệnh (Input.insertText)
// node cdp.js click <x> <y>                 bấm chuột thật tại tọa độ
// node cdp.js tap "<css>" | "/chữ/"         tìm phần tử (CSS hoặc chữ hiện trên nút), tự lấy tọa độ rồi bấm chuột thật
// node cdp.js download <thư mục> [thứ tự] [video]
//                                           tải kết quả thứ N (0 = mới nhất) qua menu Tải xuống,
//                                           ảnh lấy mức cao nhất (4K > 2K > 1K), clip lấy kích thước gốc;
//                                           bỏ qua mục nào có chữ "tín dụng" hay "credit"
// node cdp.js status                        kiểm tra phiên: đang ở trang nào, đã đăng nhập chưa, số dư tín dụng đọc được
// node cdp.js credit [--max-credits N]      đọc giá Flow báo ("tốn N tín dụng"); N > mức cho phép (mặc định 0) thì báo LOI, thoát mã 2
const fs = require('fs');
const path = require('path');
const PORT = process.env.CDP_PORT || 9500;
const [cmd, ...args] = process.argv.slice(2);
// Mã thoát: 0 xong, 1 lỗi khác (Chrome, kết nối), 2 chặn vì tín dụng, 3 giao diện Flow khác dự kiến (sửa bộ chọn).
// Mỗi lỗi ghi "da ton tin dung: khong" hoặc "co the" (chỉ khi lỗi xảy ra sau lúc đã bấm chuột hay phím).
const loi = (ma, msg) => Object.assign(new Error(msg), { ma });
let daBam = false;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const VIS = '(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=="hidden"})';
const byText = (css, re) => `[...document.querySelectorAll(${JSON.stringify(css)})].filter(${VIS}).find(x=>new RegExp(${JSON.stringify(re)},'i').test((x.innerText||'').normalize('NFC').trim().replace(/\\s+/g,' ')))`;
const MORE = `[...document.querySelectorAll('button[aria-label="Tuỳ chọn khác"],button[aria-label="Tùy chọn khác"],button[aria-label="More options"]')].filter(${VIS})`;
const RESULTS = `[...document.querySelectorAll('img')].filter(i=>${VIS}(i)&&i.naturalWidth>=200&&!/gstatic\\.com|\\/ogw\\//.test(i.src))`;

(async () => {
  const pages = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = pages.find((p) => p.type === 'page' && /flow\.google\.com|labs\.google/.test(p.url)) || pages.find((p) => p.type === 'page');
  if (!page) throw new Error('Không thấy tab nào. Mở Chrome bằng mo-chrome-flow.cmd trước.');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const wait = {}, events = [];
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && wait[m.id]) { wait[m.id](m); delete wait[m.id]; } else if (m.method) events.push(m); };
  await new Promise((r) => (ws.onopen = r));
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true })).result?.result?.value;
  const mouse = async (x, y, press = true) => {
    if (press) daBam = true;
    for (const type of press ? ['mouseMoved', 'mousePressed', 'mouseReleased'] : ['mouseMoved'])
      await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  };
  // Tọa độ giữa phần tử (cuộn vào tầm nhìn trước), null nếu không có
  const at = (el) => js(`(()=>{const b=${el};if(!b)return null;b.scrollIntoView({block:'nearest'});const q=b.getBoundingClientRect();return [q.x+q.width/2,q.y+q.height/2]})()`);
  const tap = async (el, press = true) => { const p = await at(el); if (p) await mouse(p[0], p[1], press); return !!p; };
  const menuText = () => js(`[...document.querySelectorAll('[role=menuitem]')].filter(${VIS}).map(x=>(x.innerText||'').trim().replace(/\\s+/g,' '))`);
  const esc = () => send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });

  if (cmd === 'eval') {
    const m = await send('Runtime.evaluate', { expression: args[0], awaitPromise: true, returnByValue: true, userGesture: true });
    const v = m.result?.result?.value;
    console.log(m.result?.exceptionDetails ? 'LOI: ' + m.result.exceptionDetails.exception?.description : typeof v === 'string' ? v : JSON.stringify(v, null, 1));
  } else if (cmd === 'shot') {
    const m = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(args[0], Buffer.from(m.result.data, 'base64'));
    console.log('da luu ' + args[0]);
  } else if (cmd === 'key') {
    const code = { Enter: 13, Escape: 27 }[args[0]] || 0;
    daBam = true;
    for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: args[0], code: args[0], windowsVirtualKeyCode: code });
    console.log('da bam ' + args[0]);
  } else if (cmd === 'type') {
    await send('Input.insertText', { text: args[0] });
    console.log('da chen ' + args[0].length + ' ky tu');
  } else if (cmd === 'click') {
    await mouse(Number(args[0]), Number(args[1]));
    console.log(`da bam ${args[0]},${args[1]}`);
  } else if (cmd === 'tap') {
    const q = args[0];
    const el = q.startsWith('/') && q.endsWith('/') ? byText('button,[role=button],[role=menuitem],[role=option],[role=tab]', q.slice(1, -1)) : `document.querySelector(${JSON.stringify(q)})`;
    if (!(await tap(el))) throw loi(3, 'khong thay ' + q);
    console.log('da bam ' + q);
  } else if (cmd === 'status') {
    const st = await js(`(()=>{const t=document.body.innerText.normalize('NFC');const c=t.match(/([\\d.,]+)\\s*(tín dụng|AI credits|credits)/i);return {url:location.href,dangNhap:!/\\/about|accounts\\.google/.test(location.href),soDu:c?c[0]:null}})()`);
    console.log(st.dangNhap ? 'Da dang nhap: ' + st.url : 'CHUA dang nhap (dang o ' + st.url + '): tu dang nhap Google trong cua so Chrome nay');
    console.log('So du tin dung: ' + (st.soDu || 'khong doc duoc tren trang nay (mo bang tai khoan/goi de xem)'));
  } else if (cmd === 'credit') {
    const i = args.indexOf('--max-credits');
    const max = i >= 0 ? Number(args[i + 1]) : 0;
    const n = await js(`(()=>{const m=document.body.innerText.normalize('NFC').match(/tốn\\s*([\\d.,]+)\\s*tín dụng|([\\d.,]+)\\s*credits?\\b/i);return m?Number((m[1]||m[2]).replace(/[.,]/g,'')):null})()`);
    if (n === null) { throw loi(2, 'khong thay dong gia tin dung (mo bang chon model truoc). Sua video va Agent mode KHONG bao gia: dung lai, hoi nguoi dung.'); }
    if (n > max) { throw loi(2, `Flow bao ${n} tin dung, vuot muc cho phep ${max}. Khong gui.`); }
    console.log(`OK: ${n} tin dung (cho phep toi ${max})`);
  } else if (cmd === 'download') {
    const dir = path.resolve(args[0] || '.');
    const idx = Number(args[1] || 0);
    const video = args[2] === 'video';
    fs.mkdirSync(dir, { recursive: true });
    await send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: dir });
    await send('Page.enable');
    const card = video ? `[...document.querySelectorAll('video')].filter(${VIS})[${idx}]` : `${RESULTS}[${idx}]`;
    const box = await js(`(()=>{const e=${card};if(!e)return null;e.scrollIntoView({block:'nearest'});const q=e.getBoundingClientRect();return {l:q.left,r:q.right,t:q.top,b:q.bottom}})()`);
    if (!box) throw loi(3, 'Không thấy kết quả thứ ' + idx);
    await mouse((box.l + box.r) / 2, (box.t + box.b) / 2, false); // rê chuột lên thẻ để hiện nút
    await sleep(1500);
    const more = `${MORE}.find(b=>{const q=b.getBoundingClientRect();const r=${JSON.stringify(box)};return q.x>=r.l-4&&q.right<=r.r+4&&q.y>=r.t-4&&q.bottom<=r.b+4})`;
    if (!(await tap(more))) {
      const nut = await js(`[...document.querySelectorAll('button[aria-label]')].filter(${VIS}).map(b=>b.getAttribute('aria-label')).slice(0,30)`);
      throw loi(3, 'Không thấy nút "Tuỳ chọn khác" trên thẻ. Các nút có nhãn đang hiện: ' + JSON.stringify(nut));
    }
    await sleep(1200);
    if (!(await tap(byText('[role=menuitem]', '(tải xuống|download)$'), false))) { const m = await menuText(); await esc(); throw loi(3, m.length ? 'Menu không có "Tải xuống", Flow đang có: ' + JSON.stringify(m) : 'Menu không mở ra'); }
    await sleep(2000);
    const items = await menuText();
    const free = items.filter((t) => !/tín dụng|credit/i.test(t));
    const want = video ? [/gốc|original/i] : [/\b4K\b/, /\b2K\b/, /\b1K\b/];
    const label = want.map((re) => free.find((t) => re.test(t))).find(Boolean);
    if (!label) { await esc(); throw loi(3, 'Menu không có mức tải miễn phí phù hợp: ' + JSON.stringify(items)); }
    await tap(byText('[role=menuitem]', '^' + label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
    // chờ tệp tải xong: bản nâng cấp 2K/4K được dựng lúc bấm, có khi mất vài phút
    const t0 = Date.now();
    let name = '';
    while (Date.now() - t0 < 600_000) {
      for (const e of events.splice(0)) {
        if (e.method === 'Page.downloadWillBegin') name = e.params.suggestedFilename;
        if (e.method === 'Page.downloadProgress' && e.params.state === 'completed') {
          await esc();
          console.log(`da tai ${path.join(dir, name)} (muc "${label}", ${Math.round((Date.now() - t0) / 1000)} giay)`);
          return ws.close();
        }
        if (e.method === 'Page.downloadProgress' && e.params.state === 'canceled') throw new Error('Tải bị hủy');
      }
      await sleep(500);
    }
    throw new Error('Quá 10 phút chưa tải xong');
  } else {
    console.log('Lenh: status | credit | eval | shot | key | type | click | tap | download (xem dau tep)');
  }
  ws.close();
})().catch((e) => {
  const coThe = daBam && ['click', 'tap', 'key'].includes(cmd);
  console.error(`LOI: ${e.message} (da ton tin dung: ${coThe ? 'co the, xem thu vien Flow truoc khi gui lai' : 'khong'})`);
  process.exit(e.ma || 1);
});
