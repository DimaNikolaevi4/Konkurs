import { connect } from './cdp-lib.mjs';
import fs from 'node:fs';
const c = await connect();
await c.send('Network.enable');
await c.send('Page.enable');
c.events.length = 0;
const r = await c.evaluate(`(()=>{const btns=[...document.querySelectorAll('button')]; const b=btns.find(x=>x.innerText.trim()==='Завершить тест'); if(!b) return 'NO_BTN'; b.click(); return 'clicked';})()`);
console.log('click:', r);
await c.sleep(3500);
console.log('TEXT_START>>>');
console.log((await c.evaluate('document.body.innerText')).slice(0,3000));
console.log('<<<TEXT_END');
console.log('URL:', await c.evaluate('location.href'));
await c.screenshot('C:/Users/Бардаковы/AppData/Local/Temp/opencode/result.png');
const resps = c.events.filter(e => e.method === 'Network.responseReceived').map(e => ({url: e.params.response.url, status: e.params.response.status, mime: e.params.response.mimeType, id: e.params.requestId}));
console.log('RESPONSES:');
for (const x of resps) {
  if (x.url.includes('gateway') || x.url.includes('forms.yandex')) {
    console.log(x.status, x.url);
    try {
      const b = await c.send('Network.getResponseBody', { requestId: x.id });
      const body = b.result?.body || '';
      console.log('  BODY:', body.slice(0, 1500));
      fs.appendFileSync('C:/Users/Бардаковы/AppData/Local/Temp/opencode/submit-bodies.txt', x.url + '\n' + body + '\n\n');
    } catch (e) { console.log('  no body:', String(e).slice(0,100)); }
  }
}
fs.writeFileSync('C:/Users/Бардаковы/AppData/Local/Temp/opencode/after-submit.svg.txt', await c.evaluate('document.documentElement.outerHTML.slice(0,20000)'));
c.close();
