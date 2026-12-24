// Does what a visitor does, in Safari's engine, and checks it: blow, tap, stop the storm, pull the pile, open the file, turn
// a page, close it, scroll over it, leave, come back, no motion, sandboxed iframe.
//   node sims/medical/play.mjs <mockup.html> [folder for pictures]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {open} from '../shared-cards/tools/browser.mjs';
import {T} from './film.js';

const [html, folder] = process.argv.slice(2), S = (folder ?? os.tmpdir()) + '/';
let bad = 0;
const ok = (what, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok ' : 'BAD', what, more); };
for (const kind of ['laptop', 'phone']) {
  const phone = kind === 'phone', {browser, page: p} = await open(html, phone ? {width: 393, height: 740, scale: 2, phone} : {});
  const st = () => p.evaluate(() => { const c = CARDS[0], h = c.show; return {t: h.time, inside: h.inside, caption: h.caption, press: document.querySelector('.press').textContent}; });
  const box = await p.locator('.picture').boundingBox(), X = (x) => box.x + box.width * x, Y = (y) => box.y + box.height * y, tap = (x, y) => (phone ? p.touchscreen.tap(X(x), Y(y)) : p.mouse.click(X(x), Y(y)));
  const at = async (t) => { await p.evaluate((t) => CARDS[0].show.at(t), t); await p.waitForTimeout(60); }, shot = (n) => p.screenshot({path: `${S}${kind}-${n}.png`});
  // a finger or a mouse, as pointer events, because the test browser cannot swipe
  const swipe = (x1, x2, y, up = true) => p.evaluate(async ([x1, x2, y, up, type]) => {
    const c = document.querySelector('.film'), r = c.getBoundingClientRect(), ev = (n, x) => c.dispatchEvent(new PointerEvent(n, {pointerId: 7, pointerType: type, isPrimary: true, button: 0, clientX: r.left + r.width * x, clientY: r.top + r.height * y, bubbles: true}));
    c.setPointerCapture = () => {};
    ev('pointerdown', x1);
    for (let i = 1; i <= 14; i++) { ev('pointermove', x1 + ((x2 - x1) * i) / 14); await new Promise((f) => requestAnimationFrame(f)); }
    if (up) ev('pointerup', x2);
    return c.toDataURL().length;
  }, [x1, x2, y, up, phone ? 'touch' : 'mouse']);
  console.log('--', kind);
  await at(4.4); await shot('before'); await swipe(0.25, 0.8, 0.5); await p.waitForTimeout(180); await shot('wind'); let s = await st(); ok('blowing does not open anything', !s.inside);
  await at(4.4); await tap(0.4, 0.4); await p.waitForTimeout(250); await shot('tap'); s = await st(); ok('a tap in the storm is a gust', !s.inside && s.t > 4.4);
  await at(2); await p.locator('.press').click(); await p.waitForTimeout(100); s = await st(); ok('stop the storm: to the stop at once', s.t > T.freeze - 0.6 && s.t < T.freeze + 0.2, s.t.toFixed(2)); await p.waitForTimeout(1600); s = await st(); ok('and it stands still', s.t > T.freeze, s.t.toFixed(2)); await shot('stop');
  await at(T.land + 0.8); await swipe(0.5, phone ? 0.68 : 0.6, phone ? 0.52 : 0.55, false); await p.waitForTimeout(200); await shot('pull'); const t0 = (await st()).t; await p.waitForTimeout(500); s = await st(); ok('the film waits while you hold the pile', Math.abs(s.t - t0) < 0.02, (s.t - t0).toFixed(3));
  await p.evaluate(() => document.querySelector('.film').dispatchEvent(new PointerEvent('pointerup', {pointerId: 7, bubbles: true}))); await p.waitForTimeout(800); await shot('straight'); s = await st(); ok('pulling is not opening', !s.inside);
  await at(T.back + 1.2); await tap(0.5, 0.6); await p.waitForTimeout(400); s = await st(); ok('a tap on the file opens it', s.inside && s.press === 'Close the file', s.press);
  await p.waitForTimeout(2900); await shot('open'); await tap(0.72, 0.55); await p.waitForTimeout(1000); await shot('next'); const t1 = (await st()).t;
  await p.waitForTimeout(500); s = await st(); ok('the film waits while you read', s.t === t1, s.caption);
  await p.locator('.press').click(); await p.waitForTimeout(2300); s = await st(); ok('it closes again', !s.inside && s.press === 'Stop the storm', s.press); await shot('closed');
  await at(T.back + 1.2); await tap(0.5, 0.6); await p.waitForTimeout(200); await p.keyboard.press('Escape'); await p.waitForTimeout(3600); s = await st(); ok('Escape right after opening closes it too', !s.inside);
  await at(T.loop - 0.3); await p.waitForTimeout(800); s = await st(); ok('the loop starts again', s.t < 1.5, s.t.toFixed(2));
  ok('touch-action is pan-y', await p.evaluate(() => getComputedStyle(document.querySelector('.film')).touchAction === 'pan-y'));
  if (!phone) {
    await p.mouse.move(X(0.5), Y(0.5)); const y = await p.evaluate(() => scrollY); await p.mouse.wheel(0, 200); await p.waitForTimeout(300); ok('wheel over the picture scrolls the page', (await p.evaluate(() => scrollY)) > y);
    const h = await p.evaluate(() => document.querySelector('.press').getBoundingClientRect().left - document.querySelector('.hint').getBoundingClientRect().right); ok('hint is clear of the button', h > 8, h.toFixed(0) + ' px');
  }
  const lines = await p.evaluate(() => [...document.querySelectorAll('dd')].map((d) => Math.round(d.getBoundingClientRect().height / parseFloat(getComputedStyle(d).lineHeight)))); ok('the numbers stand on one line', lines.every((n) => n === 1), lines.join());
  ok('no sideways overflow', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.evaluate(() => { document.querySelector('main').style.paddingBottom = '4000px'; scrollTo(0, 1200); }); await p.waitForTimeout(400); s = await p.evaluate(() => [CARDS[0].running, !!CARDS[0].show]); ok('out of sight: stands still', s[0] === false, String(s));
  await p.evaluate(() => scrollTo(0, 99999)); await p.waitForTimeout(400); ok('far away: memory is given back', !(await p.evaluate(() => !!CARDS[0].show)));
  await p.evaluate(() => scrollTo(0, document.querySelector('.card').offsetTop - 14)); await p.waitForFunction(() => CARDS[0].running, null, {timeout: 15000}); ok('comes back', true);
  await browser.close();
}
{ const {browser, page: p} = await open(html, {quiet: true}); await p.waitForTimeout(300); const a = await p.evaluate(() => [CARDS[0].running, CARDS[0].show.time]); ok('no motion wanted: one still', !a[0] && a[1] > T.scan && a[1] < T.read, String(a)); await p.screenshot({path: S + 'quiet.png'}); await p.click('.press'); await p.waitForTimeout(500); ok('and it moves when asked', await p.evaluate(() => CARDS[0].running)); await browser.close(); }
{ // the way Mission Control shows it: a sandboxed iframe without same-origin
  const f = path.join(os.tmpdir(), 'medical-frame.html'); fs.writeFileSync(f, `<body style="margin:0"><iframe sandbox="allow-scripts" style="border:0;width:100vw;height:100vh" srcdoc="${fs.readFileSync(html, 'utf8').replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></iframe>`);
  const {webkit} = createRequire(path.join(os.homedir(), '.claude/skills/shot/shot.mjs'))('playwright'), b = await webkit.launch(), q = await b.newPage({viewport: {width: 1440, height: 900}});
  q.on('pageerror', (e) => ok('iframe error', false, e.message)); await q.goto('file://' + f); await q.waitForTimeout(800); const fr = q.frames()[1]; await fr.evaluate(() => scrollTo(0, 230)); await q.waitForTimeout(2500); ok('runs in a sandboxed iframe', await fr.evaluate(() => CARDS[0].running)); await b.close(); fs.rmSync(f); }
console.log(bad ? `${bad} BAD` : 'all ok');
process.exit(bad ? 1 : 0);
