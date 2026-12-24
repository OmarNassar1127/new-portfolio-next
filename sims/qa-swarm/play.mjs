// Does what a visitor does, in Safari's engine, and checks it: tap, dive, back, send, drag, scroll, leave, come back, no
// motion, sandboxed iframe.  node sims/qa-swarm/play.mjs <mockup.html> [folder for pictures]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {open} from '../shared-cards/tools/browser.mjs';

const [html, folder] = process.argv.slice(2), S = (folder ?? os.tmpdir()) + '/';
let bad = 0;
const ok = (what, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok ' : 'BAD', what, more); };
for (const kind of ['laptop', 'phone']) {
  const phone = kind === 'phone';
  const {browser, page: p} = await open(html, phone ? {width: 393, height: 740, scale: 2, phone} : {});
  const st = () => p.evaluate(() => { const c = CARDS[0], h = c.show; return {t: h.time, inside: h.inside, run: c.running, caption: document.querySelector('.caption').textContent, press: document.querySelector('.press').textContent, n: ['flagged', 'real', 'fixed'].map((k) => +document.querySelector(`[data-count=${k}]`).textContent)}; });
  const box = await p.locator('.picture').boundingBox(), tap = (x, y) => (phone ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
  const shot = (n) => p.screenshot({path: `${S}${kind}-${n}.png`});
  console.log('--', kind);
  await p.evaluate(() => CARDS[0].show.at(10)); await p.waitForTimeout(100);
  await tap(box.x + box.width * 0.3, box.y + box.height * 0.45); await p.waitForTimeout(1700);
  let s = await st(); ok('tap a phone goes in', s.inside && s.press === 'Back to the swarm', s.caption); await shot('dive');
  const t0 = s.t; await p.waitForTimeout(1000); s = await st(); ok('the world slows down', s.t - t0 < 0.12, (s.t - t0).toFixed(3) + ' s in 1 s');
  await p.locator('.press').click(); await p.waitForTimeout(400); s = await st(); ok('back', !s.inside && s.press === 'Send the swarm');
  await p.evaluate(() => CARDS[0].show.at(16)); await p.waitForTimeout(300);
  await p.locator('.press').click(); await p.waitForTimeout(150); s = await st(); ok('send: the film starts at the ball at once', s.t > 4.4 && s.t < 5.2, s.t.toFixed(2)); await shot('send');
  await p.waitForTimeout(900); s = await st(); ok('send: numbers start at zero', s.n.join() === '0,0,0', s.n.join());
  await p.evaluate(() => CARDS[0].show.at(21)); await p.waitForTimeout(700); s = await st(); ok('end of the film: 301, 90, 55', s.n.join() === '301,90,55', s.n.join());
  await p.keyboard.press('Escape');
  // drag: sideways turns; the canvas leaves up-and-down to the page
  const turn = () => p.evaluate(() => { const m = document.querySelector('.film'); return getComputedStyle(m).touchAction; });
  ok('touch-action is pan-y', (await turn()) === 'pan-y');
  if (!phone) {
    await p.evaluate(() => CARDS[0].show.at(8.3));
    await shot('still'); const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx + 420, cy + 30, {steps: 10}); await shot('drag'); await p.mouse.up();
    s = await st(); ok('a drag is not a tap', !s.inside);
    const y = await p.evaluate(() => scrollY); await p.mouse.wheel(0, 200); await p.waitForTimeout(300); ok('wheel over the picture scrolls the page', (await p.evaluate(() => scrollY)) > y);
    const h = await p.evaluate(() => { const a = document.querySelector('.hint').getBoundingClientRect(), b = document.querySelector('.press').getBoundingClientRect(); return b.left - a.right; }); ok('hint is clear of the button', h > 8, h.toFixed(0) + ' px');
  } else {
    // a finger, as pointer events: sideways drag turns and does not tap
    const d = await p.evaluate(() => { const c = document.querySelector('.film'), r = c.getBoundingClientRect(), ev = (n, x) => c.dispatchEvent(new PointerEvent(n, {pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: x, clientY: r.top + 200, bubbles: true})); c.setPointerCapture = () => {}; const cam = () => CARDS[0].show.over(0.5, 0.5); ev('pointerdown', 100); for (let x = 100; x <= 260; x += 10) ev('pointermove', x); ev('pointerup', 260); return CARDS[0].show.inside; });
    ok('a finger drag is not a tap', !d);
  }
  ok('no sideways overflow', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.evaluate(() => { document.querySelector('main').style.paddingBottom = '4000px'; scrollTo(0, 1200); }); await p.waitForTimeout(400); s = await p.evaluate(() => [CARDS[0].running, !!CARDS[0].show]); ok('out of sight: stands still', s[0] === false, String(s));
  await p.evaluate(() => scrollTo(0, 99999)); await p.waitForTimeout(400); ok('far away: memory is given back', !(await p.evaluate(() => !!CARDS[0].show)));
  await p.evaluate(() => scrollTo(0, document.querySelector('.card').offsetTop - 14)); await p.waitForFunction(() => CARDS[0].running, null, {timeout: 15000}); ok('comes back', true);
  await browser.close();
}
{ const {browser, page: p} = await open(html, {quiet: true}); await p.waitForTimeout(300); const a = await p.evaluate(() => [CARDS[0].running, CARDS[0].show.time, document.querySelector('[data-count=real]').textContent]); ok('no motion wanted: one still, true totals', !a[0] && a[2] === '90', String(a)); await p.click('.press'); await p.waitForTimeout(500); ok('and it moves when asked', await p.evaluate(() => CARDS[0].running)); await browser.close(); }
{ // the way Mission Control shows it: a sandboxed iframe without same-origin
  const {browser, page: p} = await open(html, {quiet: true}); await browser.close();
  const f = path.join(os.tmpdir(), 'frame.html'); fs.writeFileSync(f, `<body style="margin:0"><iframe sandbox="allow-scripts" style="border:0;width:100vw;height:100vh" srcdoc="${fs.readFileSync(html, 'utf8').replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></iframe>`);
  const {webkit} = createRequire(path.join(os.homedir(), '.claude/skills/shot/shot.mjs'))('playwright');
  const b = await webkit.launch(), q = await b.newPage({viewport: {width: 1440, height: 900}}); q.on('pageerror', (e) => ok('iframe error', false, e.message)); await q.goto('file://' + f); await q.waitForTimeout(800); const fr = q.frames()[1]; await fr.evaluate(() => scrollTo(0, 230)); await q.waitForTimeout(2500); ok('runs in a sandboxed iframe', await fr.evaluate(() => CARDS[0].running)); await q.screenshot({path: S + 'iframe.png'}); await b.close(); fs.rmSync(f); }
console.log(bad ? `${bad} BAD` : 'all ok');
process.exit(bad ? 1 : 0);
