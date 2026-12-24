// Where every message and every drop is at the moment t. Pure functions of t, of the camera's direction (messages turn to
// whoever looks) and of `mine`: the message the visitor sent or follows.
import * as THREE from 'three';
import {CELL, CUBE, jump, lastFall} from '../shared-cards/number.js';
import {clamp, easeInOut, easeOut, mix, rng, smooth, spring} from '../shared-cards/util.js';
import {T} from './model.js';
import {DESK, PLATE, TURN, place} from './town.js';

export const FLIGHT = 1.4, FIELDS = 16, DROPS = 300, NUMBER_Z = 4.55, BRAKE = 0.13;
export const SEND = T.stop - 2.1, STAY = 2.1, RISE = 1.5; // a message from the visitor leaves; how long the camera stays when it is done; seconds from the button to its place
const P = PLATE.h, Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), E = new THREE.Euler(0, 0, 0, 'YXZ');
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), qd = new THREE.Quaternion();
const yaw = (q, a) => q.setFromAxisAngle(Y, a);
/** How far something with speed 1 still slides after the brake at 0. */
const slide = (s) => (s < 0 ? s : BRAKE * (1 - Math.exp(-s / BRAKE)));

const [DX, DZ] = place(DESK.x, DESK.z);
/** The way to the desk, through the air: from the left over the town, round, and down to the table. */
export const lane = new THREE.CatmullRomCurve3([[-2.9, 2.5, 1.0], [-1.7, 2.95, 0.2], [0, 3.05, -0.3], [1.7, 2.75, -0.2], [2.9, 2.1, 0.5], [2.95, 1.45, 1.35], [DX + 0.35, 1.02, DZ + 0.72], [DX - 0.02, 0.78, DZ + 0.55]].map((p) => new THREE.Vector3(...p)));
/** Where card k lies on the table. */
export const pile = (k) => { const p = k % 3, [x, z] = place(DESK.x + [-0.27, 0.2, 0.36][p], DESK.z + [0.17, 0.2, 0.12][p]); return [x, P + 0.06 + 0.253 + Math.floor(k / 3) * 0.0135, z, [0.12, -0.1, 0.3][p] + (((k * 0.618) % 1) - 0.5) * 0.24]; };

/** Order out of the rain: when the messages turn to you they also glide into rows, so that every one can be read. */
function rows(list, widths, big, narrow) {
  const wide = (m) => 2 * Math.max(...widths[m.i]) * big + 0.075 * big, pitch = 0.425 * big, all = list.filter((m) => m.i), n = narrow ? 19 : 9, share = all.reduce((a, m) => a + wide(m), 0) / n, r = rng(12);
  const up = [...all].sort((a, b) => a.hang[1] - b.hang[1]), out = [];
  for (let j = 0; up.length; j++) {
    const line = [];
    for (let w = 0; up.length && (w < share - 0.3 || j === n - 1);) { const m = up.shift(); line.push(m); w += wide(m); }
    line.sort((a, b) => a.hang[0] - b.hang[0]);
    let x = -line.reduce((a, m) => a + wide(m), 0) / 2;
    for (const m of line) { const w = wide(m), c = x + w / 2; x += w; m.spot = [c, (narrow ? 1.35 : 1.42) + j * pitch, 0.5 + 0.035 * c * c + (r() - 0.5) * 0.12]; out.push(m); }
  }
  for (const m of all) if (m.solved) m.go = m.land - 0.42 - 0.06 * m.spot[1] - 0.1 * m.r3; // from higher up it takes longer
  return {width: Math.max(...out.map((m) => 2 * Math.abs(m.spot[0]) + wide(m))), top: Math.max(...out.map((m) => m.spot[1]))};
}

export function createStory(model, widths, big, narrow = false) {
  const wall = rows(model.list, widths, big, narrow);
  const {list} = model, last = list[0], u = new THREE.Vector3(), w = new THREE.Vector3();
  const R = rng(300), drops = Array.from({length: DROPS}, (_, k) => { const a = R() * 6.283, r = 3.5 * Math.sqrt(R()); return {x: r * Math.cos(a), z: r * Math.sin(a), v: 4.6 + 2.2 * R(), f: R(), s: 0.7 + 0.6 * R(), r: R(), m: Math.floor(k / 3), k: k % 3}; });

  /** Where a message hangs: first where the rain left it, then in its row. */
  function hangs(m, t, out) {
    const k = m.spot ? easeInOut((t - T.face - 0.5 * m.r2) / 1.05) : 0;
    for (let i = 0; i < 3; i++) out[i] = k ? mix(m.hang[i], m.spot[i], k) : m.hang[i];
    if (k > 0 && k < 1) out[2] += 0.5 * (m.r3 - 0.4) * Math.sin(Math.PI * k); // they pass in front of each other, not through
    return out;
  }
  const H = [0, 0, 0];

  /** Fills out[o..o+15]; see bubbles.set for the order. */
  function message(m, t, az, tip, mine, out, o) {
    const [hx, hy, hz] = hangs(m, t, H), W = widths[m.i], own = mine === m && m !== last, first = m === last;
    // the last block of the number is the visitor's, if the agent solved it; it changes places with the one of the opening
    const closer = mine?.solved ? mine : last, final = m === closer, {cell, end} = final ? last : first ? closer : m;
    if (first && t > T.loop - 1.1) t -= T.loop;
    const stop = first ? 0 : T.stop, face = first ? -0.35 : T.face + 0.35 * m.r2, s = t - stop;
    let x = hx, y = hy, z = hz, size = 1, done = 0, letters = 1, tail = 1, glow = 0;
    // in the rain, and hanging
    if (own && m.sent && t < T.stop) { // from the button, past the camera, up into the rain
      // m.from goes up through the picture, wherever the camera flies (show.js); at the end it is the place where the message hangs
      const go = smooth(0.5, 1, clamp((t - SEND) / RISE)), [fx, fy, fz] = m.from;
      x = mix(fx, hx, go); y = mix(fy, hy, go); z = mix(fz, hz, go); size = mix(0.4, 1, smooth(0, 0.3, t - SEND)) * mix(m.near, 1, go);
    }
    else { y = hy - m.speed * (slide(s) - BRAKE); if (s < 0 && y > (first ? 3.2 : 7.4)) size = 0; }
    if (!first && t < T.rain) size = 0;
    const bob = s > 0 ? 0.014 * Math.sin(t * 1.7 + m.r * 6) * smooth(0, 1.2, s) : 0;
    y += bob;
    const spun = 1 - spring(t - face, 6.5, 8.5), a = m.spin, still = (own && m.sent) || first ? 0.12 : 1, sway = still * (s < 0 ? s * 0.9 : slide(s) * 0.9);
    E.set((a[0] + sway * a[1] * 0.5) * spun * still - tip * 0.75, (a[1] + sway * a[0]) * spun * still + az, a[2] * spun * still);
    qa.setFromEuler(E);
    // the flip: half a turn, a little too far, back
    const f = t - m.flip, k = f <= 0 ? 0 : 1 - Math.exp(-7.5 * f) * Math.cos(8.5 * f) * (1 - smooth(1, 1.4, f)), turn = clamp(f / 0.2);
    qa.multiply(yaw(qb, Math.PI * k));
    if (f > 0) y += 0.09 * Math.sin(Math.PI * clamp(f / 0.45));
    done = smooth(0.35, 0.62, k);
    let bx = mix(W[0], W[1], smooth(0.3, 0.75, k)) * big, by = 0.152 * big, bz = 0.034 * big, corner = 0.085 * big;
    if (m.solved) {
      const g = m.goal, fall = clamp((t - m.go) / (m.land - m.go)), after = t - m.land;
      if (t > m.go) {
        // it hangs back for a moment, then drops, and on the way it folds into what it is for
        const down = fall < 0.18 ? -0.05 * Math.sin((fall / 0.18) * Math.PI / 2) : mix(-0.05, 1, ((fall - 0.18) / 0.82) ** 2.1), fold = easeInOut((fall - 0.3) / 0.62), into = g.what === 'answer' ? easeInOut((fall - 0.35) / 0.65) : smooth(0.1, 0.9, fall);
        x = mix(hx, g.x, into); z = mix(hz, g.z, into); y = mix(y, g.y, down);
        if (g.what === 'answer') yaw(qc, g.yaw + Math.PI); else yaw(qc, TURN + g.turn).multiply(qd.setFromAxisAngle(X, Math.PI / 2));
        qa.slerp(qc, fold);
        bx = mix(bx, g.box[0], fold); by = mix(by, g.box[1], fold); bz = mix(bz, g.box[2], fold); corner = mix(corner, 0.012, fold);
        letters = 1 - smooth(0.04, 0.28, fold); tail = letters;
        if (after > 0) { const hit = Math.exp(-9 * after) * Math.cos(22 * after); size = 1 + 0.3 * hit; if (g.what === 'answer') letters = -smooth(0, 0.12, after); glow = g.what === 'answer' ? 2.2 : 1.2 * Math.exp(-2 * after); }
      }
      // up again and into the number
      const leave = end - (final ? 1.7 : FLIGHT), n = clamp((t - leave) / (end - leave));
      if (n > 0) {
        const cx = cell.x * CELL, cy = CELL / 2 + cell.y * CELL, cz = NUMBER_Z, lift = final ? clamp(n / 0.5) : n, go = easeInOut(final ? clamp(n / 0.5) : n * 1.02);
        const top = Math.max(y, cy) + (final ? 0.8 : 0.9 + 0.5 * m.r3), arc = 4 * lift * (1 - lift);
        x = mix(x, cx, go); z = mix(z, cz, go);
        if (final) y = n < 0.5 ? mix(y, cy + 0.74, easeInOut(n / 0.5)) : mix(cy + 0.74, cy, lastFall((n - 0.5) / 0.5)); else { y = mix(y, cy, go) + (top - Math.max(y, cy)) * arc * (1 - 0.35 * go); }
        yaw(qc, Math.PI + cell.turn); if (cell.roll) qc.multiply(qd.setFromAxisAngle(Z, -cell.roll)); qa.slerp(qc, smooth(0, 0.7, lift));
        const b = smooth(0.05, 0.6, lift); bx = mix(bx, CUBE / 2, b); by = mix(by, CUBE / 2, b); bz = mix(bz, CUBE / 2, b); corner = mix(corner, 0.024, b); glow *= 1 - b; if (letters < 0) letters *= 1 - b;
        if (n >= 1) { const c = t - end; size = 1 + 0.32 * Math.exp(-8 * c) * Math.cos(20 * c); y = cy + jump(t - T.done, cell.y); }
        // and back into the sky, as the next rain
        const out = t - T.open - 0.35 * m.r - 0.03 * (7 - cell.y);
        if (out > 0) { y += 5.5 * out * out + 0.6 * out; x += (m.r2 - 0.5) * out * 1.4; qa.multiply(yaw(qb, out * 3 * (m.r3 - 0.5))); if (y > 6.5) size = 0; }
      }
    } else if (t > T.part) {
      // into the line, and with the line to the desk
      const join = clamp((t - T.part - 0.25 * m.r) / 0.95), clock = t < T.go + 0.6 ? T.go + 0.6 - (T.go + 0.6 - t) * 0.12 : t, left = Math.max(0, m.land - clock), [px, py, pz, pt] = pile(m.queue);
      const at = 1 - Math.min(left, 0.55) * 0.72 - Math.max(0, left - 0.55) * 0.142, on = clamp(at, 0, 1);
      lane.getPoint(on, u); lane.getTangent(on, w);
      const go = easeInOut(join);
      x = mix(x, u.x, go); y = mix(y, u.y, go) + 0.25 * Math.sin(Math.PI * go) * (m.r2 - 0.3); z = mix(z, u.z, go);
      // cards in a line: half turned to the way they go, half to whoever looks
      let along = Math.atan2(w.x, w.z) + Math.PI; const d = Math.atan2(Math.sin(along - az - Math.PI), Math.cos(along - az - Math.PI)); along = az + Math.PI + clamp(d, -0.95, 0.95);
      yaw(qc, along).multiply(qd.setFromAxisAngle(X, tip * 0.6)); qa.slerp(qc, go);
      const c = smooth(1.2, 0.3, left), f2 = clamp(1 - left / 0.3);
      if (c > 0) { x = mix(x, px, f2 ** 0.8); z = mix(z, pz, f2 ** 0.8); y = mix(y, py, f2 ** 1.4); yaw(qc, TURN + pt).multiply(qd.setFromAxisAngle(X, Math.PI / 2)); qa.slerp(qc, easeInOut(f2)); size = mix(1, 0.27 / big, c); tail = 1 - c; bz = mix(bz, 0.024 * big, c); if (left === 0) { x = px; y = py; z = pz; } }
      const gone = smooth(T.open, T.open + 0.9, t); if (gone > 0) size *= 1 - gone;
    }
    out[o] = x; out[o + 1] = y; out[o + 2] = z; out[o + 3] = qa.x; out[o + 4] = qa.y; out[o + 5] = qa.z; out[o + 6] = qa.w;
    out[o + 7] = bx; out[o + 8] = by; out[o + 9] = bz; out[o + 10] = corner; out[o + 11] = done; out[o + 12] = letters; out[o + 13] = tail * big; out[o + 14] = size; out[o + 15] = glow;
  }

  const right = new THREE.Vector3(), down = new THREE.Vector3(), q = new THREE.Quaternion();
  /** Drop k: out = x, y, z, size, stretch, orange. at: the messages as filled by message(). */
  function drop(k, t, az, tip, at, out) {
    const d = drops[k], m = list[d.m], first = m === last, stop = first ? 0 : T.stop, dots = first ? T.type : T.dots + 0.3 * m.r2 + 0.05 * d.k, end = m.flip + 0.12;
    if (first && t > T.loop - 1) t -= T.loop;
    out[3] = 0;
    if (t > end || (!first && t < T.rain)) return;
    const top = 5.6, span = top - P, s = t - stop, r = 0.021 * d.s;
    let x = d.x, z = d.z, y, v = 0;
    if (first) { x = m.hang[0] + [-0.55, 0.62, 0.3][d.k]; z = m.hang[2] + [0.25, 0.1, -0.5][d.k]; y = m.hang[1] + [0.05, -0.22, 0.3][d.k] - d.v * (slide(s) - BRAKE); }
    else {
      const run = d.f * span + d.v * (Math.min(t, stop) - T.rain);
      if (run < span) return;
      y = Math.max(P + 0.04, top - (run % span) - d.v * (s > 0 ? slide(s) : 0));
    }
    if (y > top + 1) return;
    v = s < 0 ? 1 : Math.exp(-s / BRAKE);
    const wobble = s > 0 ? 0.35 * Math.exp(-5 * s) * Math.sin(26 * s) : 0;
    let size = r * mix(1.45, 1, v), stretch = mix(1 + wobble, 6.5, v), hot = 0;
    const g = easeInOut((t - dots) / 0.9);
    if (g > 0) {
      const o = d.m * FIELDS, tb = t - dots - 0.62 - d.k * 0.13, beat = tb > 0 && t < m.flip ? Math.max(0, Math.sin(tb * 8.6)) ** 1.5 : 0, inn = easeInOut((t - m.flip + 0.16) / 0.26);
      q.set(at[o + 3], at[o + 4], at[o + 5], at[o + 6]); if (t > m.flip) q.setFromEuler(E.set(-tip * 0.75, az, 0));
      right.set(1, 0, 0).applyQuaternion(q); down.set(0, -1, 0).applyQuaternion(q);
      const b = at[o + 13] || 1, a = (d.k - 1) * 0.108 * b * (1 - inn), h = mix(at[o + 8] + 0.078 * b - 0.05 * b * beat, 0, inn);
      const tx = at[o] + right.x * a + down.x * h, ty = at[o + 1] + right.y * a + down.y * h, tz = at[o + 2] + right.z * a + down.z * h, up = 4 * g * (1 - g) * 0.12;
      x = mix(x, tx, g); y = mix(y, ty, g) + up; z = mix(z, tz, g);
      hot = smooth(0.35, 0.9, g); stretch = 1; size = mix(size, 0.038 * b, g) * (1 - 0.6 * inn);
    }
    out[0] = x; out[1] = y; out[2] = z; out[3] = size; out[4] = stretch; out[5] = hot;
  }
  return {message, drop, drops, hangs, wall};
}
