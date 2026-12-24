// Counts what the film shows and compares it with the facts. Exit code 1 if one is off.   node sims/voice/check.mjs
import fs from 'node:fs';
import {cells} from './hours.js';
import {ASKS, DAYS, FIRST, HOURS, SPEECH, T, TALK, VISITS, WEEK, countsAt, heaven, hourAt, hourPlace, place, speech} from './model.js';

const rows = [], is = (what, got, want) => rows.push([got === want ? 'ok ' : 'OFF', what, got, want]);
const facts = fs.readFileSync(new URL('../../data/projects.ts', import.meta.url), 'utf8').split('slug: "ai-customer-support"')[1].split('slug: "')[0];
is('the number in projects.ts', facts.match(/value: "([^"]+)"/)[1], '24/7');
is('it talks, chats, answers and books, says projects.ts', /voice and chat front desk that answers questions about the services and books meetings/.test(facts), true);
is('hours in a week', WEEK, HOURS * DAYS);
is('blocks in "24/7", three deep', cells().length, WEEK);
is('each block has its own place in the number', new Set(cells().map((c) => [c.x, c.y, c.z].join())).size, WEEK);
is('the film lasts one week', hourAt(T.week) - hourAt(0), WEEK);
is('starts on Monday 09:00', hourAt(0), FIRST);
is('counter at the start', countsAt(0).hours, 0);
is('counter at the end', countsAt(T.land).hours, WEEK);
is('it is three at night when the last question falls', Math.floor(hourAt(ASKS[2].hit) % 24), 3);
let back = 0;
for (let t = 0; t < T.loop; t += 0.01) if (hourAt(t + 0.01) < hourAt(t) - 1e-6) back++;
is('moments at which the clock runs backwards', back, 0);
for (const narrow of [false, true]) {
  const P = place(narrow), at = Array.from({length: WEEK}, (_, i) => hourPlace(i, P));
  let near = 9;
  for (let i = 0; i < WEEK; i++) for (let j = 0; j < i; j++) near = Math.min(near, Math.hypot(at[i].x - at[j].x, at[i].z - at[j].z));
  is(`${narrow ? 'narrow' : 'wide'}: blocks do not touch`, near > P.cube, true);
  is(`${narrow ? 'narrow' : 'wide'}: the first ring is outside the beads`, P.ring - P.cube / 2 > P.sea * 1.02, true);
  const s = [0, 0, 0], sun = (h) => heaven(h, P, s)[1];
  is(`${narrow ? 'narrow' : 'wide'}: sun up at noon, down at midnight`, sun(12) > 1 && sun(0) < -1, true);
}
for (const q of TALK) { const v = speech(q.say, 3); is(`"${q.word}": the wave fits`, v.long < SPEECH && Math.max(...v.wave) > 0.5, true); if (q.meet !== undefined) is(`"${q.word}" is that hour of the week`, q.word, `${['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'][Math.floor(q.meet / 24)]} ${String(q.meet % 24).padStart(2, '0')}:00`); }
for (const q of TALK) if (q.meet !== undefined) is(`"${q.nl.word}" is that hour of the week, in Dutch`, q.nl.word, `${['MA', 'DI', 'WO', 'DO', 'VR', 'ZA', 'ZO'][Math.floor(q.meet / 24)]} ${String(q.meet % 24).padStart(2, '0')}:00`);
is('the button knows every question', new Set(VISITS.map((v) => v.talk)).size, TALK.length);
for (const r of rows) console.log(...r);
process.exit(rows.some((r) => r[0] === 'OFF') ? 1 : 0);
