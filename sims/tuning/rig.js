// Where the machine stands, how it turns towards its target, how it floats when it is apart, and where the disc shows its
// face. Only maths, so the balls can ask for any moment.
import * as THREE from 'three';
import {T} from './film.js';
import {AXLE} from './machine.js';
import {CELLS, N} from './model.js';
import {volleyAt, wheelAt, TURN2} from './balls.js';
import {CELL} from './wall.js';
import {clamp, dent, easeInOut, easeOut, mix, smooth} from '../shared-cards/util.js';

export function createRig(narrow, wallZ) {
  const C = narrow ? [-0.6, AXLE, 2.9] : [-2.35, AXLE, 2.05];
  const yawTo = (x) => Math.atan2(C[2] - wallZ, x - C[0]); // the face looks along (sin, cos); the throw goes to local +x
  const home = yawTo(0), aim = CELLS.map((c) => yawTo((c.c - 6) * CELL));
  /** The machine swings along with the stroke it writes, slowly, because it is heavy. */
  const pan = (t) => {
    const v = volleyAt(t), k = wheelAt(t) - (v.run ? TURN2 : 0);
    if (t > T.open && t < T.fire2 - 0.4) return 0;
    let sum = 0, all = 0;
    for (let j = -9; j <= 9; j++) { const w = 1 - Math.abs(j) / 10, i = k + j; sum += w * (aimAt(i) - home); all += w; }
    return (sum / all) * smooth(-7, 2, k) * (1 - smooth(50, 58, k)) * (v.run === 0 ? 1 - smooth(T.open - 1.2, T.open - 0.4, t) : 1);
  };
  const aimAt = (i) => { i = clamp(i, 0, N - 1); const a = Math.floor(i), b = Math.min(N - 1, a + 1); return mix(aim[a], aim[b], i - a); };

  const Y = new THREE.Vector3(0, 1, 0), stood = new THREE.Quaternion(), hung = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const FLOAT = narrow ? {p: [0, 2.05, 0.6], yaw: 0.35, tip: -0.95, roll: 0.0} : {p: [0.1, 1.86, 0.7], yaw: 0.98, tip: -0.1, roll: -0.05};
  /** 0 on its stand, 1 in the air. */
  const loose = (t) => easeInOut((t - T.open) / 1.5) * (1 - clamp((t - (T.shut - 0.95)) / 0.95) ** 2.2);
  /** For the ending the floor takes the whole machine, so the number stands alone. */
  const sink = (t) => 3.4 * easeInOut((t - T.last - 0.3) / 1.0) * (1 - easeInOut((t - T.back2 + 0.8) / 0.75));
  function frameAt(t, m = new THREE.Matrix4()) {
    const k = loose(t);
    stood.setFromAxisAngle(Y, home + pan(t));
    if (k > 0) stood.slerp(hung.setFromEuler(e.set(FLOAT.tip + 0.02 * Math.sin(t * 1.3), FLOAT.yaw + 0.05 * Math.sin(t * 0.9), FLOAT.roll)), k);
    return m.compose(p.set(mix(C[0], FLOAT.p[0], k), mix(C[1], FLOAT.p[1], k) + 0.03 * k * Math.sin(t * 1.7) - sink(t), mix(C[2], FLOAT.p[2], k)), stood, one);
  }
  // the disc comes forward to be read
  const READ = narrow ? {p: [0, 1.72, 3.6], yaw: 0.05, tip: -0.1} : {p: [0, 1.5, 3.7], yaw: 0.12, tip: -0.1};
  const reading = (t) => easeInOut((t - T.hit + 1.5) / 1.15) * (1 - easeInOut((t - T.close + 0.2) / 0.95));
  const a = new THREE.Vector3(), b = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), m1 = new THREE.Matrix4(), spin = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), s = new THREE.Vector3();
  /** The disc in the world, when its place in the machine at t is `own` (a matrix in the frame of the machine). hits: knocks since each mistake. */
  function discAt(t, own, hits, m = new THREE.Matrix4()) {
    const k = reading(t);
    frameAt(t, m1).multiply(own);
    if (k <= 0) return m.copy(m1);
    m1.decompose(a, qa, s);
    let knock = 0;
    for (const h of hits) knock += dent(t - h, 9, 16);
    qb.setFromEuler(e.set(READ.tip - 0.05 * knock, READ.yaw, 0)).multiply(spin.setFromAxisAngle(Z, 1.6 * (1 - easeOut((t - T.hit + 1.5) / 1.6)) - 0.05 * Math.sin((t - T.hit) * 0.9)));
    b.set(READ.p[0], READ.p[1], READ.p[2] - 0.07 * knock);
    const high = 4 * k * (1 - k);
    a.lerp(b, k); a.y += 0.25 * high;
    return m.compose(a, qa.slerp(qb, k), one);
  }
  return {home, stand: C, pan, frameAt, discAt, loose, sink, reading, FLOAT, READ};
}
