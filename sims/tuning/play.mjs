// Does what a visitor does, in Safari's engine, and checks it: catch a ball, read it, let go, fire, drag, scroll, leave,
// come back, no motion, sandboxed iframe.  node sims/tuning/play.mjs <mockup.html>
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {T, film} from './film.js';
import {open} from '../shared-cards/tools/browser.mjs';

const [html] = process.argv.slice(2);
let bad = 0;
const ok = (what, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok ' : 'BAD', what, more); };
const NUMBERS = ['first', 'after', 'again'];
for (const kind of ['laptop', 'phone']) {
  const phone = kind === 'phone', {browser, page: p} = await open(html, phone ? {width: 393, height: 740, scale: 2, phone} : {});
  const st = () => p.evaluate((keys) => { const c = CARDS[0], h = c.show; return {t: h.time, inside: h.inside, run: c.running, caption: document.querySelector('.caption').textContent, press: document.querySelector('.press').textContent, n: keys.map((k) => +document.querySelector(`[data-count=${k}]`).textContent)}; }, NUMBERS);
  const at = (t) => p.evaluate((t) => CARDS[0].show.at(t), t), box = await p.locator('.picture').boundingBox(), tap = (x, y) => (phone ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
  console.log('--', kind);
  // find a ball the way a visitor does: look where the pointer would change
  const find = () => p.evaluate(() => { const h = CARDS[0].show; for (let y = 0.2; y < 0.8; y += 0.02) for (let x = 0.3; x < 0.95; x += 0.02) if (h.over(x, y)) return [x, y]; return null; });
  await at(T.still + 0.1); const spot = await find(); ok('there is a ball to catch', !!spot);
  await tap(box.x + box.width * spot[0], box.y + box.height * spot[1]); await p.waitForTimeout(1600);
  let s = await st(); ok('a tap catches it', s.inside && s.press === 'Back to the machine', phone ? '' : s.caption);
  const t0 = s.t; await p.waitForTimeout(1000); s = await st(); ok('the world slows down', s.t - t0 < 0.08, `${(s.t - t0).toFixed(3)} s in 1 s`);
  await p.locator('.press').click(); await p.waitForTimeout(900); s = await st(); ok('the button lets go', !s.inside && s.press === 'Ask all 50');
  await at(T.still + 0.1); await tap(box.x + box.width * spot[0], box.y + box.height * spot[1]); await p.waitForTimeout(900); await tap(box.x + box.width * 0.5, box.y + box.height * 0.6); await p.waitForTimeout(900); ok('a second tap lets go too', !(await st()).inside);
  await at(T.back2 - 0.3); await p.waitForTimeout(200); await p.locator('.press').click(); await p.waitForTimeout(1500); s = await st(); ok('ask all 50: the film is back at the first volley', s.t > T.fire1 - 0.2 && s.t < T.fire1 + 0.8, s.t.toFixed(2));
  ok('ask all 50: the first number starts at zero', s.n[0] < 5, s.n.join());
  await at(T.back3 - 0.4); await p.waitForTimeout(700); s = await st(); ok('end of the film: 40, 50, 47', s.n.join() === '40,50,47', s.n.join());
  ok('touch-action is pan-y', (await p.evaluate(() => getComputedStyle(document.querySelector('.film')).touchAction)) === 'pan-y');
  if (!phone) {
    await at(T.still + 0.1); const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx + 420, cy + 30, {steps: 10}); await p.mouse.up(); ok('a drag is not a tap', !(await st()).inside);
    const y = await p.evaluate(() => scrollY); await p.mouse.wheel(0, 200); await p.waitForTimeout(300); ok('wheel over the picture scrolls the page', (await p.evaluate(() => scrollY)) > y);
    const h = await p.evaluate(() => { const a = document.querySelector('.hint').getBoundingClientRect(), b = document.querySelector('.press').getBoundingClientRect(); return b.left - a.right; }); ok('hint is clear of the button', h > 8, `${h.toFixed(0)} px`);
  } else {
    const d = await p.evaluate(() => { const c = document.querySelector('.film'), r = c.getBoundingClientRect(), ev = (n, x) => c.dispatchEvent(new PointerEvent(n, {pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: x, clientY: r.top + 200, bubbles: true})); c.setPointerCapture = () => {}; ev('pointerdown', 100); for (let x = 100; x <= 260; x += 10) ev('pointermove', x); ev('pointerup', 260); return CARDS[0].show.inside; });
    ok('a finger drag is not a tap', !d);
  }
  // every question can be read: no slab sticks out of the picture or lies under the button
  const out = await p.evaluate(async () => { const h = CARDS[0].show, bad = []; h.at(8.1); for (let i = 0; i < 50; i++) { h.take(i); const e = h.edges(); if (e.top < 4 || e.left < 4 || e.right < 4 || e.bottom < (innerWidth < 900 ? 64 : 4)) bad.push([i + 1, e]); h.at(8.1); } return bad; });
  ok('all 50 questions fit in the picture', !out.length, JSON.stringify(out.slice(0, 4)));
  await p.evaluate(() => CARDS[0].show.leave()); await p.waitForTimeout(900);
  ok('no sideways overflow', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.evaluate(() => { document.querySelector('main').style.paddingBottom = '4000px'; scrollTo(0, 1200); }); await p.waitForTimeout(400); s = await p.evaluate(() => [CARDS[0].running, !!CARDS[0].show]); ok('out of sight: stands still', s[0] === false, String(s));
  await p.evaluate(() => scrollTo(0, 99999)); await p.waitForTimeout(400); ok('far away: memory is given back', !(await p.evaluate(() => !!CARDS[0].show)));
  await p.evaluate(() => scrollTo(0, document.querySelector('.card').offsetTop - 14)); await p.waitForFunction(() => CARDS[0].running, null, {timeout: 15000}); ok('comes back', true);
  await browser.close();
}
{ const {browser, page: p} = await open(html, {quiet: true}); await p.waitForTimeout(300); const a = await p.evaluate((keys) => [CARDS[0].running, ...keys.map((k) => document.querySelector(`[data-count=${k}]`).textContent)], NUMBERS); ok('no motion wanted: one still, true totals', a.join() === 'false,40,50,47', a.join()); await p.click('.press'); await p.waitForTimeout(500); ok('and it moves when asked', await p.evaluate(() => CARDS[0].running)); await browser.close(); }
{ // the question that opens the film can be read: on phones while it hangs there, and in the still, of which a phone shows only the middle
  for (const [name, width, height, seen] of [['phone 361x458', 361, 458, 361], ['phone 361x528', 361, 528, 361], ['phone 288x400', 288, 400, 288], ['still on a phone', 1560, 600, 410]]) {
    const {browser, page: p} = await open(html, {width, height, bare: true, quiet: true}), e = await p.evaluate(([from, to]) => { const h = CARDS[0].show, all = []; for (let t = from; t <= to; t += 0.1) { h.at(t); all.push(h.greeting()); } return {side: Math.max(...all.map((q) => Math.max(-q.left, q.right))), high: Math.max(...all.map((q) => Math.max(-q.down, q.up)))}; }, width > 900 ? [film.first, film.first] : [0, T.ball]);
    ok(`${name}: the first question is whole`, e.side * width < seen / 2 - 4 && e.high < 0.5, `${(seen / 2 - e.side * width).toFixed(0)} px left at the side`);
    await browser.close();
  }
}
{ // the way Mission Control shows it: a sandboxed iframe without same-origin
  const f = path.join(os.tmpdir(), 'tuning-frame.html'); fs.writeFileSync(f, `<body style="margin:0"><iframe sandbox="allow-scripts" style="border:0;width:100vw;height:100vh" srcdoc="${fs.readFileSync(html, 'utf8').replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></iframe>`);
  const {webkit} = createRequire(path.join(os.homedir(), '.claude/skills/shot/shot.mjs'))('playwright');
  const b = await webkit.launch(), q = await b.newPage({viewport: {width: 1440, height: 900}}); q.on('pageerror', (e) => ok('iframe error', false, e.message)); await q.goto('file://' + f); await q.waitForTimeout(800); const fr = q.frames()[1]; await fr.evaluate(() => scrollTo(0, 230)); await q.waitForTimeout(2500); ok('runs in a sandboxed iframe', await fr.evaluate(() => CARDS[0].running)); await b.close(); fs.rmSync(f); }
console.log(bad ? `${bad} BAD` : 'all ok');
process.exit(bad ? 1 : 0);
