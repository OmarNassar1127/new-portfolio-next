// Where every ball is at every moment, as a pure function of time. Ball i is question i. A ball that misses hits the edge
// of its own block, bounces, and rolls out on the floor; when the balls fly back, the volley simply runs backwards.
import * as THREE from 'three';
import {T} from './film.js';
import {BALL, LET_GO, MOUTH, RING, ROW, STEP, cageAt, seat} from './machine.js';
import {FLIGHT, HITS, LOB, N, VOLLEYS, turned} from './model.js';
import {clamp, dent, easeInOut, mix, rng, smooth} from '../shared-cards/util.js';

const G = 10, LOB_G = 1.2, RUN = 0.1, NECKLACE = 1.62; // gravity, the gravity of the last ball, which flies in slow motion, the seconds from the cage to the mouth, and the circle where fifty balls just touch
const WIND = 1.15, BACK = [null, {from: T.back2, to: T.back2 + WIND}, {from: T.back3, to: T.back3 + WIND}]; // seconds in which the balls fly back
export const TURN2 = 100; // the wheel stands two whole turns further after the rebuild

/** Which volley the film is in, and its own time in it: while the balls fly back that time runs backwards. */
export function volleyAt(t) {
  const run = t < T.open ? 0 : t < BACK[1].to ? 1 : 2, b = BACK[run], v = VOLLEYS[run];
  if (b && t > b.from) { const end = Math.min(b.from, Math.max(...v.shots.map((s) => s.land)) + (run === 2 ? 9 : 0.6)); return {run, t: mix(end, v.fire - 0.02, smooth(b.from, b.to, t))}; }
  return {run, t};
}

/** How far the wheel has turned at t, in notches. */
export function wheelAt(t) {
  const now = volleyAt(t), run = now.run, base = run ? TURN2 : 0, shots = VOLLEYS[run].shots, u = now.t;
  let k;
  if (run === 1 && u > shots[48].at) { const s = u - shots[48].at; k = 48 + 0.6 * (1 - Math.exp(-s * 28)) + 0.4 * smooth(T.last - 0.45, T.last, u) + 0.8 * (1 - Math.exp(-3 * Math.max(0, u - T.last))); }
  else if (u > shots[49].at) { const r = VOLLEYS[run].rate, c = 11; k = 49 + c * (1 - Math.exp((-r * (u - shots[49].at)) / c)); }
  else k = turned(run, u);
  if (t >= T.open && t < T.fire2) k = mix(60 - TURN2, 0, smooth(T.open, T.shut, t));
  return base + k;
}

export function createBalls(wall, frameAt, narrow) {
  const R = rng(4050), v3 = new THREE.Vector3(), L = [], stand = frameAt(0).elements;
  const world = (m, p) => { v3.set(p[0], p[1], p[2]).applyMatrix4(m); return [v3.x, v3.y, v3.z]; };
  // ── one flight per ball and volley ──────────────────────────────────────────────────────────────────────────────
  const lying = [];
  const flights = VOLLEYS.map((v) => v.shots.map((s) => {
    const m = frameAt(s.at), from = world(m, seat(s.i, s.i, L)), mouth = world(m, MOUTH), to = wall.place(s.i), solo = v.run === 1 && s.i === N - 1, time = (solo ? LOB : FLIGHT) - RUN;
    const f = {g: solo ? LOB_G : G, from, mouth, time, right: s.right, at: s.at, land: s.land, solo};
    if (!s.right) { // it meets the edge of the socket
      const a = mix(0.35, 2.8, R()), e = 0.1; // on the upper side, so it jumps up
      to[0] += e * Math.cos(a); to[1] += e * Math.sin(a) * 0.8; to[2] += BALL * 0.86;
      f.bounce = bounce(to, a, lying, v.run === 0 ? 0 : 1);
    } else to[2] += 0.012;
    f.to = to;
    f.v = [0, 1, 2].map((k) => (to[k] - mouth[k]) / time + (k === 1 ? 0.5 * f.g * time : 0));
    return f;
  }));
  /** From the wall to the floor, three jumps, and a roll that ends where nobody else lies. */
  function bounce(p, a, others, set) {
    for (let tries = 0; ; tries++) {
      const legs = [];
      let q = [...p], v = [Math.cos(a) * mix(0.2, 0.9, R()) + (R() - 0.5) * 0.8, mix(1.2, 2.4, R()), mix(1.0, narrow ? 1.7 : 2.1, R())], t = 0;
      for (let k = 0; k < 4; k++) { const drop = (v[1] + Math.sqrt(v[1] * v[1] + 2 * G * (q[1] - BALL))) / G; legs.push({t, p: q, v}); q = [q[0] + v[0] * drop, BALL, q[2] + v[2] * drop]; v = [v[0] * 0.72, (G * drop - v[1]) * 0.46, v[2] * 0.72]; t += drop; }
      const slow = 0.55, rest = [q[0] + v[0] * slow, BALL, q[2] + v[2] * slow], roll = {t, p: q, v, slow};
      const inWay = Math.hypot(rest[0] - stand[12], rest[2] - stand[14]) < 1.15, crowded = others.some((o) => o.set === set && Math.hypot(o.p[0] - rest[0], o.p[2] - rest[2]) < 0.36);
      if (tries > 60 || (!inWay && !crowded && Math.abs(rest[0]) < (narrow ? 1.5 : 2.3) && rest[2] > wall.z + 0.45)) { others.push({set, p: rest}); return {legs, roll}; }
    }
  }
  const fly = (f, s, out) => { for (let k = 0; k < 3; k++) out[k] = f.mouth[k] + f.v[k] * s - (k === 1 ? 0.5 * f.g * s * s : 0); };
  function after(b, s, out) {
    const r = b.roll;
    if (s >= r.t) { const e = r.slow * (1 - Math.exp(-(s - r.t) / r.slow)); out[0] = r.p[0] + r.v[0] * e; out[1] = BALL; out[2] = r.p[2] + r.v[2] * e; return; }
    let l = b.legs[0];
    for (const x of b.legs) if (s >= x.t) l = x;
    const u = s - l.t;
    out[0] = l.p[0] + l.v[0] * u; out[1] = Math.max(BALL, l.p[1] + l.v[1] * u - 0.5 * G * u * u); out[2] = l.p[2] + l.v[2] * u;
  }
  /** Ball i in volley `run` at time t of that volley; turn: the wheel, m: the frame of the machine. */
  function inVolley(run, i, t, turn, m, out) {
    const f = flights[run][i], s = t - f.at;
    if (s <= 0) { const p = world(m, seat(i, turn, L)); out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; return; }
    if (s < RUN) { const k = (s / RUN) ** 1.4; for (let j = 0; j < 3; j++) out[j] = mix(f.from[j], f.mouth[j], k); return; }
    if (t < f.land) {
      let u = (s - RUN) / f.time;
      if (f.solo) u = u + 0.13 * Math.sin(2 * Math.PI * u) * (1 - u); // it hangs at the top of its curve
      return fly(f, u * f.time, out);
    }
    if (f.right) { out[0] = f.to[0]; out[1] = f.to[1]; out[2] = f.to[2] - push(run, i, t); return; }
    after(f.bounce, t - f.land, out);
  }
  /** How far block i is pushed back at time t of a volley. */
  const push = (run, i, t) => { const f = flights[run][i], s = t - f.land; return 0.06 * dent(s, f.right ? 9 : 13, f.right ? 20 : 34) * (f.right ? 1 : 0.7); };

  // ── apart: the balls hang round the machine like a necklace with ten gaps, which the mistakes fill after they hit the disc
  const hitOf = new Map(HITS.map((h) => [h.i, h]));
  function orbit(i, t, m, out) {
    // at the end the necklace slides off the ring, closes round the cage and rides in with it
    const a = seatAngle(i, t), r = mix(NECKLACE, RING, easeInOut((t - T.close) / 0.46)), z = mix(0.42, cageAt(t, narrow) + (i % 2 ? -ROW : ROW), easeInOut((t - T.close + 0.3) / 0.34));
    const p = world(m, [r * Math.cos(a), r * Math.sin(a), z]);
    out[0] = p[0]; out[1] = p[1]; out[2] = p[2];
  }
  const seatAngle = (i, t) => LET_GO + (i - (wheelAt(t) - TURN2)) * STEP - 4 * Math.PI * smooth(T.open + 0.3, T.shut, t);
  const A = [0, 0, 0], B = [0, 0, 0];
  const arc = (a, b, k, high, out) => { for (let j = 0; j < 3; j++) out[j] = mix(a[j], b[j], k) + (j === 1 ? high * 4 * k * (1 - k) : 0); };
  function apart(i, t, m, spot, out) {
    const h = hitOf.get(i), leave = h ? h.at - 0.55 : T.open + 0.25 + 0.5 * (i / N);
    inVolley(0, i, Math.min(t, leave), 0, m, A); // a ball that still rolls, rolls on
    if (h) {
      const jump = 0.55, go = leave;
      if (t < go) { out[0] = A[0]; out[1] = A[1] + 0.02 * Math.max(0, dent(t - go + 0.3, 3, 20)); out[2] = A[2]; return; }
      if (t < h.at) { const k = (t - go) / jump; spot(h, h.at, B); arc(A, B, k ** 1.25, 0.35, out); return; }
      const k = clamp((t - h.at) / 0.8); spot(h, h.at, A); orbit(i, t, m, B); arc(A, B, easeInOut(k), 0.9, out); return;
    }
    const k = clamp((t - leave) / 1.15);
    orbit(i, t, m, B); arc(A, B, easeInOut(k), 0.5, out);
  }
  return {
    flights, push,
    at(i, t, m, spot, out) {
      if (t >= T.open && t < T.shut) return apart(i, t, m, spot, out);
      const now = volleyAt(t);
      inVolley(now.run, i, now.t, wheelAt(t) - (now.run ? TURN2 : 0), m, out);
    },
  };
}
