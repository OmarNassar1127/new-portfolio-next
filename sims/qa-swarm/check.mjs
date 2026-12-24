// Counts what the film moves and compares it with the measured totals in qa-rig-shared/model.js. Exit code 1 if one is off.
import fs from 'node:fs';
import {createSwarm} from './swarm.js';
import {BEADS, FINDINGS, PHONES, SLOTS, T, TOTAL, countsAt, layout} from './model.js';

const source = fs.readFileSync(new URL('../qa-rig-shared/model.js', import.meta.url), 'utf8'), measured = (k) => +source.match(new RegExp(`\\b${k}: (\\d+)`))[1];
const real = FINDINGS.filter((f) => f.real), end = countsAt(T.fixed), rows = [];
const is = (what, got, want) => rows.push([got === want ? 'ok ' : 'OFF', what, got, want]);
is('runs', TOTAL.runs, measured('runs'));
is('sessions = phones', PHONES, measured('agentRuns'));
is('steps = orange balls', BEADS, measured('steps'));
is('reports = cubes', FINDINGS.length, measured('flagged'));
is('real bugs = orange cubes', real.length, measured('confirmed'));
is('fixed = dark cubes', real.filter((f) => f.fix).length, measured('fixed'));
is('places in the number', SLOTS.length, TOTAL.real);
is('each real bug has its own place', new Set(real.map((f) => f.slot)).size, TOTAL.real);
is('counter: reports', end.flagged, TOTAL.flagged);
is('counter: real', end.real, TOTAL.real);
is('counter: fixed', end.fixed, TOTAL.fixed);
is('counter is 89 before the last one lands', countsAt(T.done - 0.01).real, TOTAL.real - 1);
for (const narrow of [false, true]) {
  const phones = layout(narrow), swarm = createSwarm(phones), size = narrow ? 'narrow' : 'wide';
  is(`${size}: phones in the theatre`, phones.length, PHONES);
  is(`${size}: balls`, swarm.beads.length, BEADS);
  // nobody shares a phone: at any moment every phone has at most one agent on it
  let crowd = 0;
  for (let t = T.landed; t < T.leave; t += 0.05) {
    const on = new Map();
    swarm.path.forEach((p, a) => { const k = Math.max(0, swarm.lastTap(p, t)), l = p[k], n = p[k + 1]; if (n && n.phone !== l.phone && t > n.t - n.fly) return; on.set(l.phone, (on.get(l.phone) ?? 0) + 1); });
    crowd = Math.max(crowd, ...on.values());
  }
  is(`${size}: most agents on one phone`, crowd, 1);
}
for (const r of rows) console.log(...r);
process.exit(rows.some((r) => r[0] === 'OFF') ? 1 : 0);
