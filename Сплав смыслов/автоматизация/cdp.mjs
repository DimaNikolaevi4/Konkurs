import fs from 'node:fs';

const [,, cmd, arg] = process.argv;
const targets = await (await fetch('http://127.0.0.1:9222/json')).json();
const page = targets.find(t => t.type === 'page' && t.url.includes('forms.yandex.ru')) || targets.find(t => t.type === 'page');
if (!page) { console.error('NO_PAGE'); process.exit(1); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
});
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
function send(method, params = {}) {
  return new Promise((resolve) => {
    const i = ++id;
    pending.set(i, resolve);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
}
if (cmd === 'eval' || cmd === 'evalfile') {
  const expr = cmd === 'evalfile' ? fs.readFileSync(arg, 'utf8') : arg;
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) { console.error(JSON.stringify(r.result.exceptionDetails)); process.exit(1); }
  const v = r.result?.result?.value;
  console.log(typeof v === 'string' ? v : JSON.stringify(v, null, 2));
} else if (cmd === 'shot') {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(arg, Buffer.from(r.result.data, 'base64'));
  console.log('SAVED ' + arg);
} else if (cmd === 'fullshot') {
  const metrics = await send('Page.getLayoutMetrics');
  const w = Math.ceil(metrics.result.cssContentSize.width);
  const h = Math.ceil(metrics.result.cssContentSize.height);
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
  fs.writeFileSync(arg, Buffer.from(r.result.data, 'base64'));
  console.log('SAVED ' + arg + ' ' + w + 'x' + h);
} else if (cmd === 'goto') {
  const r = await send('Page.navigate', { url: arg });
  console.log(JSON.stringify(r));
} else if (cmd === 'text') {
  const r = await send('Runtime.evaluate', { expression: 'document.body.innerText', returnByValue: true });
  console.log(r.result?.result?.value || '');
} else if (cmd === 'raw') {
  const r = await send(arg);
  console.log(JSON.stringify(r));
}
ws.close();
