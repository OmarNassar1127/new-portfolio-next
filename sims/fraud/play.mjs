// Does what a visitor does, in Safari's engine, and checks it: pull, let go, tap, button, scroll, leave, come back, no
// motion, sandboxed iframe.  node sims/fraud/play.mjs <mockup.html> [folder for pictures]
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
  const phone = kind === 'phone';
  const {browser, page: p} = await open(html, phone ? {width: 393, height: 740, scale: 2, phone} : {});
  const st = () => p.evaluate(() => ({...CARDS[0].show.state, t: CARDS[0].show.time, caption: document.querySelector('.caption').textContent, n: document.querySelector('[data-count=less]').textContent, y: scrollY}));
  const at = (t) => p.evaluate((t) => CARDS[0].show.at(t), t), wait = (ms) => p.waitForTimeout(ms);
  const box = await p.locator('.picture').boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height * 0.45;
  // a finger as pointer events: Playwright has no touch drag in WebKit
  const finger = (x0, x1, up = true) => p.evaluate(async ([x0, x1, up]) => { const c = document.querySelector('.film'), y = c.getBoundingClientRect().top + 200, ev = (n, x) => c.dispatchEvent(new PointerEvent(n, {pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: x, clientY: y, bubbles: true})); c.setPointerCapture = () => {}; ev('pointerdown', x0); for (let k = 1; k <= 12; k++) { ev('pointermove', x0 + ((x1 - x0) * k) / 12); await new Promise((r) => setTimeout(r, 16)); } if (up) ev('pointerup', x1); }, [x0, x1, up]);
  const pull = async (share, up = true) => { const d = box.width * share; if (phone) return finger(cx - d / 2, cx + d / 2, up); await p.mouse.move(cx - d / 2, cy); await p.mouse.down(); await p.mouse.move(cx + d / 2, cy + 10, {steps: 14}); if (up) await p.mouse.up(); };
  console.log('--', kind);
  for (const [name, t] of [['in the first second', 0.4], ['during the burst', 8], ['at the number', 20.5]]) {
    await at(t); await wait(80); await pull(0.12, false); await wait(620); let s = await st(); const few = s.hand?.pull;
    ok(`${name}: a pull lifts the hammer`, few > 1 && s.angle > 0.3, `${few?.toFixed(1)} late, "${s.caption}"`);
    await p.screenshot({path: `${S}${kind}-pull-${t}.png`});
    if (phone) await p.evaluate(() => document.querySelector('.film').dispatchEvent(new PointerEvent('pointerup', {pointerId: 7, pointerType: 'touch', button: 0, bubbles: true}))); else await p.mouse.up();
    await wait(60); s = await st(); ok('letting go strikes', !s.hand && s.t > 3.5 && s.t < 5.2 && s.late === Math.max(1, Math.round(few)), `${s.late} late`);
  }
  await at(20.5); await pull(0.05); await wait(100); const little = (await st()).late; await at(20.5); await pull(0.36); await wait(100); const much = (await st()).late;
  ok('a longer pull is a riskier customer', much > little + 4, `${little} and ${much}`);
  await wait(3200); let s = await st(); ok('few payments do not make you wait', s.t > 6, s.t.toFixed(1)); await p.screenshot({path: `${S}${kind}-burst.png`});
  await at(20.5); await p.locator('.press').click(); await wait(1500); s = await st(); ok('the button strikes by itself', !s.hand && s.t > 3.5 && s.t < 5.3, `${s.late} late at ${s.t.toFixed(1)}`); ok('the result stays up during the strike', s.n === '73%', s.n);
  await p.locator('.press').click(); await wait(1500); const second = (await st()).late; ok('and the next time another customer', second !== s.late, `${second}`);
  if (phone) await p.touchscreen.tap(cx, cy); else await p.mouse.click(cx, cy); await wait(200); ok('a tap strikes too', (await st()).hand?.auto === true);
  await at(T.land - 2.6); await wait(500); s = await st(); ok('the number counts the coins that lie in place', parseInt(s.n) > 0 && parseInt(s.n) < 73, s.n);
  await at(T.land + 0.05); await wait(700); s = await st(); ok('end of the film: 73%', s.n === '73%', s.n);
  await at(T.loop - 0.1); await wait(600); s = await st(); ok('the next round starts with the first customer', s.late === 11 && s.t < 1, `${s.late} at ${s.t.toFixed(2)}`);
  ok('up and down belongs to the page', (await p.evaluate(() => getComputedStyle(document.querySelector('.film')).touchAction)) === 'pan-y');
  if (!phone) {
    await p.mouse.move(cx, cy); const y = (await st()).y; await p.mouse.wheel(0, 200); await wait(300); ok('the wheel over the picture scrolls the page', (await st()).y > y);
    const h = await p.evaluate(() => document.querySelector('.press').getBoundingClientRect().left - document.querySelector('.hint').getBoundingClientRect().right); ok('hint is clear of the button', h > 8, h.toFixed(0) + ' px');
  }
  const wide = await p.evaluate(() => { const a = document.querySelector('.caption'), b = document.querySelector('.hint').getBoundingClientRect(); a.classList.remove('gone'); a.textContent = 'Paid late 12 of 12 times: 30 payments of €40.'; return [a.getBoundingClientRect().right, b.left, innerWidth]; }); ok('the longest caption fits', phone ? wide[0] < wide[2] : wide[0] < wide[1], wide.map(Math.round).join());
  ok('no sideways overflow', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.evaluate(() => { document.querySelector('main').style.paddingBottom = '4000px'; scrollTo(0, 1300); }); await wait(400); ok('out of sight: stands still', !(await p.evaluate(() => CARDS[0].running)));
  await p.evaluate(() => scrollTo(0, 99999)); await wait(400); ok('far away: memory is given back', !(await p.evaluate(() => !!CARDS[0].show)));
  await p.evaluate(() => scrollTo(0, document.querySelector('.card').offsetTop - 14)); await p.waitForFunction(() => CARDS[0].running, null, {timeout: 15000}); ok('comes back', true);
  await browser.close();
}
{ const {browser, page: p} = await open(html, {quiet: true}); const look = () => p.evaluate(() => [CARDS[0].running, CARDS[0].show.time, document.querySelector('[data-count=less]').textContent]);
  let a = await look(); ok('no motion wanted: one still, true total', !a[0] && a[2] === '73%', String(a)); await p.screenshot({path: S + 'quiet.png'});
  await p.click('.press'); await p.waitForTimeout(600); ok('and it moves when asked', (await look())[0]); await browser.close(); }
{ // the way Mission Control shows it: a sandboxed iframe without same-origin
  const f = path.join(os.tmpdir(), 'fraud-frame.html'); fs.writeFileSync(f, `<body style="margin:0"><iframe sandbox="allow-scripts" style="border:0;width:100vw;height:100vh" srcdoc="${fs.readFileSync(html, 'utf8').replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></iframe>`);
  const {webkit} = createRequire(path.join(os.homedir(), '.claude/skills/shot/shot.mjs'))('playwright');
  const b = await webkit.launch(), q = await b.newPage({viewport: {width: 1440, height: 900}}); q.on('pageerror', (e) => ok('iframe error', false, e.message)); await q.goto('file://' + f); await q.waitForTimeout(800); const fr = q.frames()[1]; await fr.evaluate(() => scrollTo(0, 230)); await q.waitForTimeout(2500); ok('runs in a sandboxed iframe', await fr.evaluate(() => CARDS[0].running)); await b.close(); fs.rmSync(f); }
console.log(bad ? `${bad} BAD` : 'all ok');
process.exit(bad ? 1 : 0);
