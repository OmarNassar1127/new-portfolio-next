#!/usr/bin/env node
// Exact moments of a film side by side, to really look at them.
//   node sims/shared-cards/tools/sheet.mjs <mockup.html> <out.png> <WxH> <t,t,t> [--cols 3] [--scale 1] [--dark] [--nl] [--page] [--card 0]
// --page shows the whole card with its words instead of only the picture.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {open} from './browser.mjs';

const [html, out, size, times] = process.argv.slice(2), has = (f) => process.argv.includes(f), opt = (f, d) => (has(f) ? process.argv[process.argv.indexOf(f) + 1] : d);
const [width, height] = size.split('x').map(Number), cols = +opt('--cols', 3), card = +opt('--card', 0), list = times.split(',').map(Number);
const {browser, page} = await open(html, {width, height, scale: +opt('--scale', 1), dark: has('--dark'), nl: has('--nl'), bare: !has('--page'), quiet: !has('--page'), card});
const dir = fs.mkdtempSync('/tmp/sheet-');
for (const [i, t] of list.entries()) {
  await page.evaluate(([i, t]) => window.CARDS[i].show.at(t), [card, t]);
  if (has('--page')) await page.waitForTimeout(350);
  await page.screenshot({path: `${dir}/${String(i).padStart(3, '0')}.png`});
}
await browser.close();
if (list.length === 1) fs.copyFileSync(`${dir}/000.png`, out);
else execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${dir}/%03d.png`, '-vf', `tile=${Math.min(cols, list.length)}x${Math.ceil(list.length / cols)}:padding=6:color=red`, '-frames:v', '1', out]);
fs.rmSync(dir, {recursive: true});
console.log(out);
