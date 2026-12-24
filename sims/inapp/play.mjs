// Does what a visitor does, in Safari's engine, and checks it: send, follow, tap a message, tap a car, drag, scroll,
// leave, come back, no motion, sandboxed iframe.  node sims/inapp/play.mjs <mockup.html> [folder for pictures]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {open} from '../shared-cards/tools/browser.mjs';
import {T} from './model.js';
import {SEND} from './story.js';

const [html, folder] = process.argv.slice(2), S = (folder ?? os.tmpdir()) + '/';
let bad = 0;
const ok = (what, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok ' : 'BAD', what, more); };
for (const kind of ['laptop', 'phone']) {
  const phone = kind === 'phone';
  const {browser, page: p} = await open(html, phone ? {width: 393, height: 740, scale: 2, phone} : {});
  const st = () => p.evaluate(() => { const c = CARDS[0], h = c.show; return {t: h.time, run: c.running, caption: document.querySelector('.caption').textContent, press: document.querySelector('.press').textContent, n: ['solved', 'person'].map((k) => document.querySelector(`[data-count=${k}]`).textContent)}; });
  const box = await p.locator('.picture').boundingBox(), tap = (x, y) => (phone ? p.touchscreen.tap(x, y) : p.mouse.click(x, y)), at = (t) => p.evaluate((t) => CARDS[0].show.at(t), t), shot = (n) => p.screenshot({path: `${S}${kind}-${n}.png`});
  console.log('--', kind);
  let s = await st();
  ok('starts with the totals', s.n.join() === '73%,27%', s.n.join());
  // the button: four times, each time another message
  const said = [];
  for (let i = 0; i < 4; i++) {
    await p.locator('.press').click(); await p.waitForTimeout(160); s = await st();
    if (!i) ok('send: at once in the rain', s.t > SEND && s.t < SEND + 0.6, s.t.toFixed(2));
    await p.waitForTimeout(700); s = await st(); ok('says that it goes', s.caption === 'There goes your question.', s.caption);
    await p.waitForFunction((t) => CARDS[0].show.time > t, T.flipped + 0.3, {timeout: 9000}); await p.waitForTimeout(500); s = await st(); said.push(s.caption);
    if (i < 2) await shot(`send-${i}`);
  }
  ok('answers differ', new Set(said).size > 2, said.join(' | '));
  await p.waitForFunction((t) => CARDS[0].show.time > t, T.done + 0.6, {timeout: 20000}); await p.waitForTimeout(700); s = await st();
  ok('the end: 73 and 27', s.n.join() === '73%,27%', s.n.join()); ok('the last block is the visitor\'s', s.caption === 'The last block is your question.', s.caption); await shot('end');
  // tap a message that hangs, and a car
  await at(T.dots - 0.5); await p.waitForTimeout(120);
  let hit = null;
  for (let y = 0.3; y < 0.75 && !hit; y += 0.03) for (let x = 0.3; x < 0.7 && !hit; x += 0.04) if (await p.evaluate(([x, y]) => CARDS[0].show.over(x, y), [x, y])) hit = [x, y];
  await tap(box.x + box.width * hit[0], box.y + box.height * hit[1]); await p.waitForTimeout(1300); s = await st(); ok('tap a message follows it', /follow|typing|reads/.test(s.caption) && !/all at once/.test(s.caption), s.caption); await shot('tap');
  if (!phone) { await p.keyboard.press('Escape'); await p.waitForTimeout(500); s = await st(); ok('escape goes back to the film', !/follow|typing|reads/.test(s.caption), s.caption); }
  await at(T.set + 1.2); await p.waitForTimeout(80);
  hit = null; for (let y = 0.9; y > 0.4 && !hit; y -= 0.03) for (let x = 0.2; x < 0.8 && !hit; x += 0.04) if (await p.evaluate(([x, y]) => CARDS[0].show.over(x, y), [x, y])) hit = [x, y];
  if (hit && !(phone && hit[1] > 0.8)) { await tap(box.x + box.width * hit[0], box.y + box.height * hit[1]); await p.waitForTimeout(400); s = await st(); ok('tap a car sends its message', (s.t > SEND && s.t < SEND + 1) || s.t < 1, s.t.toFixed(2)); }
  ok('touch-action is pan-y', (await p.evaluate(() => getComputedStyle(document.querySelector('.film')).touchAction)) === 'pan-y');
  if (!phone) {
    await at(T.dots); const cx = box.x + box.width / 2, cy = box.y + box.height / 2, before = await p.evaluate(() => CARDS[0].show.time);
    await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx + 420, cy + 30, {steps: 10}); await p.waitForTimeout(80); await shot('drag'); await p.mouse.up(); s = await st(); ok('a drag is not a tap', s.t >= before && !/follow/.test(s.caption));
    const y = await p.evaluate(() => scrollY); await p.mouse.wheel(0, 200); await p.waitForTimeout(300); ok('wheel over the picture scrolls the page', (await p.evaluate(() => scrollY)) > y);
  } else {
    const d = await p.evaluate(() => { const c = document.querySelector('.film'), r = c.getBoundingClientRect(), ev = (n, x) => c.dispatchEvent(new PointerEvent(n, {pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: x, clientY: r.top + 200, bubbles: true})); c.setPointerCapture = () => {}; const t = CARDS[0].show.time; ev('pointerdown', 100); for (let x = 100; x <= 260; x += 10) ev('pointermove', x); ev('pointerup', 260); return Math.abs(CARDS[0].show.time - t); });
    ok('a finger drag is not a tap', d < 0.5);
  }
  ok('no sideways overflow', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.evaluate(() => { document.querySelector('main').style.paddingBottom = '4000px'; scrollTo(0, 1200); }); await p.waitForTimeout(400); ok('out of sight: stands still', !(await p.evaluate(() => CARDS[0].running)));
  await p.evaluate(() => scrollTo(0, 99999)); await p.waitForTimeout(400); ok('far away: memory is given back', !(await p.evaluate(() => !!CARDS[0].show)));
  await p.evaluate(() => scrollTo(0, document.querySelector('.card').offsetTop - 14)); await p.waitForFunction(() => CARDS[0].running, null, {timeout: 15000}); ok('comes back', true);
  await p.evaluate(() => document.querySelector('.theme').click()); await p.waitForTimeout(400); await shot('dark'); ok('switch to dark while it runs', await p.evaluate(() => CARDS[0].running));
  await browser.close();
}
{ const {browser, page: p} = await open(html, {quiet: true}); await p.waitForTimeout(300); const a = await p.evaluate(() => [CARDS[0].running, CARDS[0].show.time, document.querySelector('[data-count=solved]').textContent]); ok('no motion wanted: one still, true totals', !a[0] && a[2] === '73%', String(a)); await p.click('.press'); await p.waitForTimeout(500); ok('and it moves when asked', await p.evaluate(() => CARDS[0].running)); await browser.close(); }
{ // the way Mission Control shows it: a sandboxed iframe without same-origin
  const f = path.join(os.tmpdir(), 'inapp-frame.html'); fs.writeFileSync(f, `<body style="margin:0"><iframe sandbox="allow-scripts" style="border:0;width:100vw;height:100vh" srcdoc="${fs.readFileSync(html, 'utf8').replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></iframe>`);
  const {webkit} = createRequire(path.join(os.homedir(), '.claude/skills/shot/shot.mjs'))('playwright');
  const b = await webkit.launch(), q = await b.newPage({viewport: {width: 1440, height: 900}}); q.on('pageerror', (e) => ok('iframe error', false, e.message)); await q.goto('file://' + f); await q.waitForTimeout(800); const fr = q.frames()[1]; await fr.evaluate(() => scrollTo(0, 230)); await q.waitForTimeout(3000); ok('runs in a sandboxed iframe', await fr.evaluate(() => CARDS[0].running)); await b.close(); fs.rmSync(f); }
console.log(bad ? `${bad} BAD` : 'all ok');
process.exit(bad ? 1 : 0);
