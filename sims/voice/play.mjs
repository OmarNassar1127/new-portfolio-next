// Does what a visitor does, in Safari's engine, and checks it: ring, ring again, tap an hour, tap a question, drag, scroll,
// sound, leave, come back, no motion, sandboxed iframe.   node sims/voice/play.mjs <mockup.html> [folder for pictures]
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
  const st = () => p.evaluate(() => { const c = CARDS[0], h = c.show; return {t: h.time, guest: h.guest && {...h.guest}, hour: h.light.hour, run: c.running, caption: document.querySelector('.caption').textContent, press: document.querySelector('.press').textContent, n: +document.querySelector('[data-count=hours]').textContent}; });
  const box = await p.locator('.picture').boundingBox(), tap = (x, y) => (phone ? p.touchscreen.tap(box.x + box.width * x, box.y + box.height * y) : p.mouse.click(box.x + box.width * x, box.y + box.height * y));
  const film = async (t) => { await p.evaluate((t) => CARDS[0].show.at(t), t); await p.waitForTimeout(80); };
  const shot = (n) => p.screenshot({path: `${S}${kind}-${n}.png`});
  /** A point of the picture (0 to 1) where this lies: found by asking the film itself. */
  const find = (js) => p.evaluate((js) => { const s = CARDS[0].show, f = new Function('u', `return ${js}`); all = []; for (let y = 0.1; y < 0.85; y += 0.01) for (let x = 0.03; x < 0.97; x += 0.01) { const u = s.under(x, y); if (u && f(u)) all.push([x, y]); } return all[Math.floor(all.length / 2)] ?? null; }, js);
  console.log('--', kind);
  await film(3.5);
  await p.locator('.press').click(); await p.waitForTimeout(1000);
  let s = await st(); ok('the button rings', s.guest?.talk === 4, s.caption); ok('at another hour', Math.abs((s.hour % 24) - 23.3) < 0.5, s.hour.toFixed(1));
  await p.waitForTimeout(2900); await shot('ring'); s = await st(); ok('the answer can be read', /Never/.test(s.caption), s.caption);
  const t0 = s.t; await p.waitForTimeout(500); ok('the film waits', (await st()).t === t0);
  await p.locator('.press').click(); await p.waitForTimeout(1000); s = await st(); ok('ringing again brings somebody else', s.guest?.talk === 3, s.caption); ok('the button keeps its name', s.press === 'Ring the bell');
  for (let i = 0; i < 6; i++) { await p.locator('.press').click(); await p.waitForTimeout(120); }
  await p.waitForTimeout(3600); await shot('many'); ok('six quick rings', (await st()).run);
  await p.waitForTimeout(3400); s = await st(); ok('then the film goes on', !s.guest && s.t > t0, s.t.toFixed(2));
  await film(8.6);
  const hour = await find('u.hour === 5 * 24 + 12'); ok('an hour can be found', !!hour, String(hour));
  if (hour) { await tap(...hour); await p.waitForTimeout(1100); s = await st(); ok('a tap on an hour rings then', s.guest?.week === 5 * 24 + 12 && /^Saturday/.test(s.caption), s.caption); await shot('hour'); }
  await p.keyboard.press('Escape'); await p.waitForTimeout(100); ok('escape goes back', !(await st()).guest);
  await film(3.6);
  const ask = await find('u.talk === 0'); ok('a question can be found', !!ask);
  if (ask) { await tap(...ask); await p.waitForTimeout(150); ok('a tap on a question asks it', (await st()).guest?.talk === 0); }
  await film(22.5); await p.locator('.press').click(); await p.waitForTimeout(400); await shot('from-number'); s = await st(); ok('ringing during the number brings the week back', !!s.guest && s.t < 17, s.t.toFixed(1));
  await film(24.6); await p.waitForTimeout(700); s = await st(); ok('end of the film: 168', s.n === 168, s.n);
  // sound: nothing until asked
  ok('no sound at first', await p.evaluate(() => !CARDS[0].show.sound.on));
  const b = p.locator('button[aria-label=Sound]'); await b.click(); await p.waitForTimeout(100);
  ok('the button switches it on', (await p.evaluate(() => CARDS[0].show.sound.on)) && (await b.getAttribute('aria-pressed')) === 'true');
  const d = await p.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), a = r('button[aria-label=Sound]'), b = r('.press'); return [a.width, a.right < b.left || a.bottom < b.top]; }); ok('it is 48 wide and free of the other button', d[0] >= 44 && d[1], String(d));
  await b.click();
  ok('touch-action is pan-y', (await p.evaluate(() => getComputedStyle(document.querySelector('.film')).touchAction)) === 'pan-y');
  if (!phone) {
    await film(8.3); const cx = box.x + box.width / 2, cy = box.y + box.height * 0.6;
    await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx + 420, cy + 30, {steps: 10}); await shot('drag'); await p.mouse.up();
    ok('a drag is not a tap', !(await st()).guest);
    const y = await p.evaluate(() => scrollY); await p.mouse.wheel(0, 200); await p.waitForTimeout(300); ok('wheel over the picture scrolls the page', (await p.evaluate(() => scrollY)) > y);
  } else {
    const g = await p.evaluate(() => { const c = document.querySelector('.film'), r = c.getBoundingClientRect(), ev = (n, x) => c.dispatchEvent(new PointerEvent(n, {pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: x, clientY: r.top + 200, bubbles: true})); c.setPointerCapture = () => {}; ev('pointerdown', 100); for (let x = 100; x <= 260; x += 10) ev('pointermove', x); ev('pointerup', 260); return !!CARDS[0].show.guest; });
    ok('a finger drag is not a tap', !g);
  }
  ok('no sideways overflow', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.evaluate(() => { document.querySelector('main').style.paddingBottom = '4000px'; scrollTo(0, 1200); }); await p.waitForTimeout(400); ok('out of sight: stands still', !(await p.evaluate(() => CARDS[0].running)));
  await p.evaluate(() => scrollTo(0, 99999)); await p.waitForTimeout(400); ok('far away: memory and sound button are given back', await p.evaluate(() => !CARDS[0].show && !document.querySelector('button[aria-label=Sound]')));
  await p.evaluate(() => scrollTo(0, document.querySelector('.card').offsetTop - 14)); await p.waitForFunction(() => CARDS[0].running, null, {timeout: 15000}); ok('comes back', true);
  await browser.close();
}
{ const {browser, page: p} = await open(html, {quiet: true}); await p.waitForTimeout(300); const a = await p.evaluate(() => [CARDS[0].running, CARDS[0].show.time, document.querySelector('[data-count=hours]').textContent]); ok('no motion wanted: one still, true total', !a[0] && a[2] === '168', String(a)); await p.screenshot({path: S + 'quiet.png'}); await p.click('.press'); await p.waitForTimeout(500); ok('and it moves when asked', await p.evaluate(() => CARDS[0].running)); await browser.close(); }
{ // the way Mission Control shows it: a sandboxed iframe without same-origin
  const f = path.join(os.tmpdir(), 'voice-frame.html'); fs.writeFileSync(f, `<body style="margin:0"><iframe sandbox="allow-scripts" style="border:0;width:100vw;height:100vh" srcdoc="${fs.readFileSync(html, 'utf8').replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></iframe>`);
  const {webkit} = createRequire(path.join(os.homedir(), '.claude/skills/shot/shot.mjs'))('playwright');
  const b = await webkit.launch(), q = await b.newPage({viewport: {width: 1440, height: 900}}); q.on('pageerror', (e) => ok('iframe error', false, e.message)); await q.goto('file://' + f); await q.waitForTimeout(800); const fr = q.frames()[1]; await fr.evaluate(() => scrollTo(0, 230)); await q.waitForTimeout(2500); ok('runs in a sandboxed iframe', await fr.evaluate(() => CARDS[0].running)); await b.close(); fs.rmSync(f); }
console.log(bad ? `${bad} BAD` : 'all ok');
process.exit(bad ? 1 : 0);
