// Counts what the film moves and looks for jumps in the motion. Exit code 1 if something is off.  node sims/fraud/check.mjs
import fs from 'node:fs';
import {T, film} from './film.js';
import {AMOUNT, FILM_LATE, HISTORY, LEVELS, NUMBER, SAVED, STRIKES, countsAt, euro, piecesFor} from './model.js';
import {createCoinMotion, createRail, hammer, notch, releaseAt, slabX} from './motion.js';

const rows = [], is = (what, got, want) => rows.push([got === want ? 'ok ' : 'OFF', what, got, want]), under = (what, got, max) => rows.push([got <= max ? 'ok ' : 'OFF', what, +got.toFixed(3), `<= ${max}`]);
const projects = fs.readFileSync(new URL('../../data/projects.ts', import.meta.url), 'utf8'), mine = projects.slice(projects.indexOf('invoice-fraud-prevention-platform')), card = JSON.parse(fs.readFileSync(new URL('card.json', import.meta.url)));
const metrics = [...mine.slice(0, mine.indexOf('slug:', 50)).matchAll(/value: "([^"]+)"/g)].map((m) => m[1]).sort().join(' ');
is('the three results are those of data/projects.ts', card.numbers.map((n) => n.value + (n.after ?? '')).sort().join(' '), metrics);
is('coins in the number', NUMBER.length, SAVED);
is('coins from the quick strikes', STRIKES.reduce((s, k) => s + piecesFor(k.late), 0), SAVED);
is('counter one before the end', countsAt(T.land - 0.01).less, SAVED - 1);
is('counter at the end', countsAt(T.land + 0.01).less, SAVED);
is('total before the film counts', film.totals.less, SAVED);
for (let k = 1; k <= HISTORY; k++) { const [n, c, r] = LEVELS[k]; is(`${k} late: whole euros, full rows, more pieces than ${k - 1} late`, Number.isInteger(euro(k)) && n * euro(k) === AMOUNT && c * r === n && n > LEVELS[k - 1][0], true); }

const dt = 1 / 240;
for (const narrow of [false, true]) {
  const m = createCoinMotion(narrow, createRail(narrow)), size = narrow ? 'narrow' : 'wide';
  let deep = 0, far = 0, crash = 0;
  for (let late = 1; late <= HISTORY; late++) {
    const list = m.crown(late);
    is(`${size}, ${late} late: one coin is lost`, list.filter((c) => c.lost).length, 1);
    for (const c of list) for (let t = T.hit + 0.5, was = null; t < T.thaw; t += dt) {
      const o = m.big(c, t), now = [o.x, o.y, o.z, o.r];
      if (was && was[3] && now[3]) far = Math.max(far, Math.hypot(now[0] - was[0], now[1] - was[1], now[2] - was[2]) / dt);
      was = now;
    }
    // coins on the rail keep apart
    for (let t = T.leave; t < T.gone; t += 0.05) { const on = list.filter((c) => !c.lost && t > c.exit + c.d).map((c) => ({...m.big(c, t)})).filter((o) => o.r); on.sort((a, b) => a.x - b.x); for (let i = 1; i < on.length; i++) { const gap = Math.hypot(on[i].x - on[i - 1].x, on[i].z - on[i - 1].z) - 2 * on[i].r; crash = Math.max(crash, -gap); } }
  }
  for (const f of m.flights) for (let t = f.s.at, was = null; t < T.open; t += dt) { const o = m.small(f, t), now = [o.x, o.y, o.z]; if (was) far = Math.max(far, Math.hypot(now[0] - was[0], now[1] - was[1], now[2] - was[2]) / dt); was = now; deep = Math.max(deep, -(o.y - 0.03)); }
  under(`${size}: fastest coin, units per second (a jump would be far more)`, far, 16);
  under(`${size}: a coin under the floor`, deep, 0.02);
  under(`${size}: coins that overlap on the rail`, crash, 0.03);
}
let swing = 0, close = 0;
for (let k = 1; k <= HISTORY; k++) for (let t = releaseAt(notch(k)), was = hammer(t, notch(k)); t < T.loop; t += dt) { const a = hammer(t, notch(k)); swing = Math.max(swing, Math.abs(a - was) / dt); was = a; }
under('fastest swing of the hammer, radians per second', swing, 14);
under('the hammer is back at rest when the film starts again', Math.abs(hammer(T.loop, notch(FILM_LATE)) - notch(0)), 0.01);
// invoices that are not struck pass while the hammer is out of the way
for (let m = 0; m <= 8; m++) for (let t = T.thaw; t < T.slide; t += dt) { const x = slabX(m, t); if (x !== null && Math.abs(x) < 0.8 && Math.abs(Math.sin(hammer(t, 1.6))) * 2.1 < 0.3 && !STRIKES.some((s) => s.slab === m && s.at - t < 0.08)) close++; }
is('moments in which the hammer touches an invoice that pays on time', close, 0);
for (const r of rows) if (r[0] === 'OFF' || !/^\d+ late|, \d+ late/.test(r[1])) console.log(...r);
console.log(rows.some((r) => r[0] === 'OFF') ? 'OFF' : `all ${rows.length} ok`);
process.exit(rows.some((r) => r[0] === 'OFF') ? 1 : 0);
