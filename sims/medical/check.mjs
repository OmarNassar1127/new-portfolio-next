// Checks what the film claims, on both screen shapes: no sheet ever leaves the glass room, nothing jumps from one frame to
// the next, the loop closes, and every right sheet has its own line in the number.  node sims/medical/check.mjs
import * as THREE from 'three';
import {T} from './film.js';
import {H, RIGHT, W, createSheets} from './model.js';

let bad = 0;
const ok = (what, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok ' : 'BAD', what, more); };
for (const [name, narrow, coarse] of [['laptop', false, false], ['phone', true, true]]) {
  const m = createSheets(narrow, coarse), {sheets, room, N} = m, P = new Float32Array(11), last = new Float32Array(N * 11), q = new THREE.Quaternion(), v = new THREE.Vector3(), STEP = 1 / 60;
  let out = 0, worst = [0, 0], under = 0, jump = [0, 0, 0], spin = [0, 0, 0];
  for (let f = 0; f <= Math.round(T.loop / STEP); f++) {
    const t = Math.min(T.loop - 1e-4, f * STEP);
    for (const p of sheets) {
      m.pose(p, t, P);
      q.fromArray(P, 3);
      const k = P[7], b = (k * H) / 2, s = Math.abs(k) < 0.01 ? H / 2 : Math.sin(b) / k, c = Math.abs(k) < 0.01 ? 0 : (1 - Math.cos(b)) / k;
      for (const [x, y] of [[-W / 2, -s], [W / 2, -s], [-W / 2, s], [W / 2, s]]) {
        v.set(x, y, c).applyQuaternion(q);
        const o = Math.max(Math.abs(P[0] + v.x) - room.x, Math.abs(P[2] + v.z) - room.z, P[1] + v.y - room.y);
        if (o > 0) { out++; if (o > worst[0]) worst = [o, t, p.i]; }
        under = Math.min(under, P[1] + v.y);
      }
      const j = p.i * 11;
      if (f) {
        const d = Math.hypot(P[0] - last[j], P[1] - last[j + 1], P[2] - last[j + 2]), a = 2 * Math.acos(Math.min(1, Math.abs(P[3] * last[j + 3] + P[4] * last[j + 4] + P[5] * last[j + 5] + P[6] * last[j + 6])));
        if (d > jump[0]) jump = [d, t, p.i];
        if (a > spin[0]) spin = [a, t, p.i];
      }
      last.set(P, j);
    }
  }
  if (spin[0] >= 0.6) { const p = sheets[spin[2]]; console.log(p.right ? `right, lies ${p.lies.toFixed(2)}` : `let ${p.let.toFixed(2)} fall ${p.fall.toFixed(2)}`); }
  let gap = 0;
  for (const p of sheets) { m.pose(p, 0, P); gap = Math.max(gap, Math.hypot(P[0] - last[p.i * 11], P[1] - last[p.i * 11 + 1], P[2] - last[p.i * 11 + 2])); }
  ok(`${name}: ${N} sheets, corners outside the glass`, out === 0, `${out}, worst ${worst.map((x) => +x.toFixed(3))}`);
  ok(`${name}: lowest corner`, under > -0.12, under.toFixed(3));
  ok(`${name}: biggest step in one frame`, jump[0] < 0.18, jump.map((x) => +x.toFixed(3)).join());
  ok(`${name}: biggest turn in one frame`, spin[0] < 0.6, spin.map((x) => +x.toFixed(3)).join());
  ok(`${name}: the loop closes`, gap < 0.05, gap.toFixed(3));
  ok(`${name}: ${RIGHT} lines, each on one sheet`, new Set(sheets.filter((p) => p.right).map((p) => p.leaf)).size === RIGHT);
}
console.log(bad ? `${bad} BAD` : 'all ok');
process.exit(bad ? 1 : 0);
