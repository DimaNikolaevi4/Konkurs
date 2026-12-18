import { connect } from './cdp-lib.mjs';
import fs from 'node:fs';
const file = process.argv[2] || 'ans.json';
const vals = JSON.parse(fs.readFileSync('C:/Users/Бардаковы/AppData/Local/Temp/opencode/' + file, 'utf8'));
const c = await connect();
const count = await c.evaluate(`document.querySelectorAll('input,textarea').length`);
console.log('inputs on page:', count, 'answers:', vals.length);
if (count !== vals.length) { console.log('COUNT MISMATCH'); c.close(); process.exit(1); }
for (let k = 0; k < vals.length; k++) {
  await c.evaluate(`(()=>{const ins=[...document.querySelectorAll('input,textarea')]; const el=ins[${k}]; el.focus(); el.select(); return el.id;})()`);
  await c.sleep(60);
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', modifiers: 2, windowsVirtualKeyCode: 65 });
  await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA', modifiers: 2, windowsVirtualKeyCode: 65 });
  await c.send('Input.insertText', { text: vals[k] });
  await c.sleep(60);
}
console.log(await c.evaluate(`JSON.stringify([...document.querySelectorAll('input,textarea')].map(i=>[i.id,i.value]))`));
c.close();
