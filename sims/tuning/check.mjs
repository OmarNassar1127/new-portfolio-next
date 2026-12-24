// Counts what the film moves and compares it with the recorded run in questions.json. Exit code 1 if one is off.
//   node sims/tuning/check.mjs
import fs from 'node:fs';
import * as THREE from 'three';
import {BALL} from './machine.js';
import {createBalls, volleyAt, wheelAt} from './balls.js';
import {T, film} from './film.js';
import {CELLS, HITS, N, NEW_LINES, OLD_LINES, OLD_RULES, RULES, RUNS, VOLLEYS, countsAt} from './model.js';
import {createRig} from './rig.js';
import {CELL} from './wall.js';

const data = JSON.parse(fs.readFileSync(new URL('questions.json', import.meta.url))), score = data.runs.map((r) => r.split('1').length - 1), rows = [];
const is = (what, got, want) => rows.push([got === want ? 'ok ' : 'OFF', what, got, want]);
is('questions = balls = places in the number', [data.questions.length, N, CELLS.length, new Set(CELLS.map((c) => `${c.c},${c.r}`)).size].join(), '50,50,50,50');
is('scores of the three runs', score.join(), '40,50,47');
is('totals on the card', Object.values(film.totals).join(), score.join());
const card = JSON.parse(fs.readFileSync(new URL('card.json', import.meta.url)));
is('numbers under the picture', card.numbers.map((n) => n.value).join(), score.join());
VOLLEYS.forEach((v, r) => is(`run ${r + 1}: a ball misses exactly where the grader said no`, v.shots.every((s) => s.right === (data.runs[r][s.i] === '1')), true));
is('counters just after the last landing', [T.open, T.back2, T.back3].map((t, r) => Object.values(countsAt(t))[r]).join(), score.join());
is('the counter is 49 before the last ball lands', countsAt(T.land - 0.01).after, 49);
is('mistakes that hit the disc = the misses of run 1', HITS.map((h) => h.i).sort((a, b) => a - b).join(), RUNS[0].flatMap((ok, i) => (ok ? [] : [i])).join());
is('every new line on the disc is word for word in the new instructions', RULES.every((r) => NEW_LINES.some((l) => l.toLowerCase().includes(r.text.toLowerCase()))), true);
is('every old line on the disc is word for word in the old instructions', OLD_RULES.every((r) => OLD_LINES.some((l) => l.includes(r.text))), true);
is('every wrong answer has the reason of the grader', data.questions.every((q, i) => RUNS.every((r, k) => r[i] || q.why[k])), true);

for (const narrow of [false, true]) {
  const wallZ = narrow ? -1.5 : -1.3, rig = createRig(narrow, wallZ), size = narrow ? 'narrow' : 'wide';
  const wall = {z: wallZ, place: (i, out = []) => { out[0] = (CELLS[i].c - 6) * CELL; out[1] = (CELLS[i].r + 0.5) * CELL; out[2] = wallZ; return out; }};
  const balls = createBalls(wall, rig.frameAt, narrow), m = new THREE.Matrix4(), spot = (h, t, out) => { out[0] = 0; out[1] = 1.7; out[2] = 3.6; }, at = (i, t) => { const p = [0, 0, 0]; balls.at(i, t, rig.frameAt(t, m), spot, p); return p; };
  for (const [run, t] of [[0, T.open + 0.7], [1, T.back2 - 0.01], [2, T.back3 - 0.01]]) {
    const all = [...Array(N).keys()].map((i) => at(i, run || !RUNS[0][i] ? t : T.open)), home = all.map((p, i) => Math.hypot(p[0] - (CELLS[i].c - 6) * CELL, p[1] - (CELLS[i].r + 0.5) * CELL, p[2] - wallZ) < 0.03);
    is(`${size}, run ${run + 1}: balls in their own socket`, home.filter(Boolean).length, score[run]);
    is(`${size}, run ${run + 1}: the others lie on the floor`, all.filter((p, i) => !home[i] && Math.abs(p[1] - BALL) < 0.06).length, N - score[run]);
    let near = 9;
    all.forEach((p, i) => all.forEach((q, j) => { if (j > i) near = Math.min(near, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); }));
    is(`${size}, run ${run + 1}: no two balls in one place`, near > 2 * BALL, true);
  }
  // nothing jumps: the longest step of a ball in one frame, over the whole loop
  let step = 0, when = 0;
  for (let i = 0; i < N; i++) { let p = at(i, 0); for (let t = 1 / 60; t < T.loop; t += 1 / 60) { const q = at(i, t), d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (d > step) { step = d; when = t; } p = q; } }
  is(`${size}: no ball jumps (longest step ${step.toFixed(2)} at ${when.toFixed(2)} s)`, step < 1.3, true);
  const a = [...Array(N).keys()].map((i) => at(i, 0)), b = [...Array(N).keys()].map((i) => at(i, T.loop - 1e-6));
  is(`${size}: the loop closes`, Math.max(...a.map((p, i) => Math.hypot(...p.map((x, k) => x - b[i][k])))) < 0.02, true);
}
is('the wheel stands the same at both ends of the loop', Math.abs((((wheelAt(T.loop - 1e-6) - wheelAt(0)) % N) + N + 0.01) % N) < 0.02, true);
is('volley times run in order', [0, T.open + 1, T.back2 + 2].map((t) => volleyAt(t).run).join(), '0,1,2');
for (const r of rows) console.log(...r);
process.exit(rows.some((r) => r[0] === 'OFF') ? 1 : 0);
