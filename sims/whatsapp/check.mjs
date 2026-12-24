// Counts what the film moves and compares it with the facts in data/projects.ts, and looks for things that jump from one
// frame to the next.  node sims/whatsapp/check.mjs   Exit code 1 if one is off.
import fs from 'node:fs';
import {T, TOTAL, cells55, countsAt, createMessages} from './model.js';
import {DROPS, FIELDS, createStory} from './story.js';
import {film} from './film.js';

const data = fs.readFileSync(new URL('../../data/projects.ts', import.meta.url), 'utf8'), own = data.slice(data.indexOf('id: "ai-whatsapp-agent"'), data.indexOf('id: "ai-whatsapp-agent"') + 5000), card = JSON.parse(fs.readFileSync(new URL('./card.json', import.meta.url)));
let bad = 0;
const is = (what, got, want) => { const ok = got === want; if (!ok) bad++; console.log(ok ? 'ok ' : 'OFF', what, got, ok ? '' : `(should be ${want})`); };
const fact = own.match(/value: "(\d+)%"/)[1], next = own.match(/value: "(\d+%\+)"/)[1];
is('solved, as in data/projects.ts', TOTAL.solved, +fact);
is('on the card: solved', `${card.numbers[0].value}${card.numbers[0].after}`, `${fact}%`);
is('on the card: person', card.numbers[1].value, 100 - fact);
is('on the card: the in-app agent', card.numbers[2].value, next);
is('places in the number 55%', cells55().length, TOTAL.solved);
for (const narrow of [false, true]) {
  const model = createMessages(narrow), {list, solved, others} = model, size = narrow ? 'narrow:' : 'wide:';
  is(`${size} messages`, list.length, TOTAL.all);
  is(`${size} all different`, new Set(list.map((m) => m.q)).size, TOTAL.all);
  is(`${size} solved`, solved.length, TOTAL.solved);
  is(`${size} for a person`, others.length, TOTAL.person);
  is(`${size} each solved one has its own place in the number`, new Set(solved.map((m) => `${m.cell.x},${m.cell.y}`)).size, TOTAL.solved);
  is(`${size} each solved one does its own thing`, new Set(solved.map((m) => `${m.goal.x.toFixed(3)},${m.goal.y.toFixed(3)},${m.goal.z.toFixed(3)}`)).size, TOTAL.solved);
  const end = countsAt(list, T.done);
  is(`${size} counter at the end`, `${end.solved} ${end.person}`, `${film.totals.solved} ${film.totals.person}`);
  // nothing jumps: the biggest step of any message in one sixtieth of a second, and where
  const story = createStory(model, list.map(() => [0.4, 0.3]), 1, narrow), a = new Float32Array(100 * FIELDS), b = new Float32Array(100 * FIELDS), D = new Float32Array(6), da = new Float32Array(DROPS * 6), db = new Float32Array(DROPS * 6);
  const fill = (t, out, drops) => { list.forEach((m, i) => story.message(m, t, 0, 0.2, null, out, i * FIELDS)); for (let k = 0; k < DROPS; k++) { story.drop(k, t, 0, 0.2, out, D); drops.set(D, k * 6); } };
  let step = [0], turn = [1], grow = [0], dstep = [0];
  fill(0, a, da);
  for (let f = 1; f <= T.loop * 60; f++) {
    const t = (f / 60) % T.loop;
    fill(t, b, db);
    for (let i = 0; i < 100; i++) {
      const o = i * FIELDS;
      if (Math.abs(a[o + 14] - b[o + 14]) > grow[0] && a[o + 1] < 5.5) grow = [Math.abs(a[o + 14] - b[o + 14]), t, i];
      if (a[o + 14] < 0.05 || b[o + 14] < 0.05) continue;
      const d = Math.hypot(a[o] - b[o], a[o + 1] - b[o + 1], a[o + 2] - b[o + 2]), q = Math.abs(a[o + 3] * b[o + 3] + a[o + 4] * b[o + 4] + a[o + 5] * b[o + 5] + a[o + 6] * b[o + 6]);
      if (d > step[0]) step = [d, t, i];
      if (q < turn[0]) turn = [q, t, i];
    }
    for (let k = 0; k < DROPS; k++) { const o = k * 6; if (da[o + 3] < 1e-3 || db[o + 3] < 1e-3) continue; const d = Math.hypot(da[o] - db[o], da[o + 1] - db[o + 1], da[o + 2] - db[o + 2]); if (d > dstep[0] && d < 4) dstep = [d, t, k]; }
    a.set(b); da.set(db);
  }
  const say = (r) => r.map((v) => +v.toFixed(3)).join(' at ');
  is(`${size} no message jumps (${say(step)})`, step[0] < 0.5, true);
  is(`${size} no message flips in one frame (${say(turn)})`, turn[0] > 0.94, true);
  is(`${size} no message pops (${say(grow)})`, grow[0] < 0.35, true);
  is(`${size} no drop jumps (${say(dstep)})`, dstep[0] < 0.55, true);
}
process.exit(bad ? 1 : 0);
