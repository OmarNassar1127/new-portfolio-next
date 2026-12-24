// The sheets of paper and where each one is at any moment: whirling in the storm, hanging still, falling to the floor, or
// flying to the pile. Everything here is a pure function of the time of the film; what the visitor blows about is added
// in wind.js.
import * as THREE from 'three';
import {clamp, easeInOut, mix, rng, smooth, spring} from '../shared-cards/util.js';
import {T} from './film.js';
import {FILM, KINDS} from './pages.js';

export const W = 0.46, H = 0.65; // a sheet
export const RIGHT = 96; // the sheets that belong in the file: each one is one line of the number on its edge
export const LEAF = 0.0027; // the thickness of a sheet in the pile
export const TABLE = 1.02; // the top of the plinth
export const COVER = 0.03; // a cover of the file
export const PILE = TABLE + COVER; // where the pile starts
export const THICK = RIGHT * LEAF;

const {sin, cos, PI, abs, min, max, hypot} = Math, TAU = PI * 2;

/** The inside of the glass room: half its width, half its depth, its height. */
export const roomOf = (narrow) => (narrow ? {x: 1.72, z: 1.62, y: 3.5} : {x: 2.75, z: 1.8, y: 2.95});

/** When the reading frame is at height y, and how high it is at t. */
export const frameAt = (t, room) => {
  const up = smooth(T.scan, T.read, t), down = easeInOut((t - T.last) / 2.4);
  return mix(0.1, room.y - 0.1, up * (1 - down));
};
const readAt = (y, room) => { // the inverse of smooth()
  let a = T.scan, b = T.read;
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (mix(0.1, room.y - 0.1, smooth(T.scan, T.read, m)) < y) a = m; else b = m; }
  return a;
};

const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const turn = (axis, a) => new THREE.Quaternion().setFromAxisAngle(axis, a);
export const FLAT = turn(X, -PI / 2); // face up, the bottom edge towards the visitor

export function createSheets(narrow, coarse) {
  const room = roomOf(narrow), wrong = coarse ? 130 : narrow ? 150 : 190, N = RIGHT + wrong, R = rng(41), sheets = [];
  const inX = room.x - 0.3, inZ = room.z - 0.3;

  // ── the storm ───────────────────────────────────────────────────────────────────────────────────────────────────
  const seed = () => ({a: R() * TAU, rho: 0.42 + 0.5 * R() ** 0.8, y: mix(0.4, room.y - 0.42, R()), p1: R() * TAU, p2: R() * TAU, p3: R() * TAU, p4: R() * TAU, spin: (R() < 0.5 ? -1 : 1) * mix(1.6, 4.6, R()), yaw: (R() - 0.5) * 1.5, lean: (R() - 0.5) * 0.9, bend: mix(1.1, 2.7, R()), dir: (R() - 0.5) * 1.1, r: R(), r2: R(), r3: R()});
  /** o: x, y, z, qx, qy, qz, qw, bend, direction of the bend, flutter, phase of the flutter */
  function storm(p, s, o) {
    const rho = clamp(p.rho + 0.1 * sin(1.3 * s + p.p2) + 0.05 * sin(2.9 * s + p.p3), 0.4, 0.95);
    const a = p.a - s * 1.02 / (0.35 + rho) + 0.22 * sin(0.9 * s + p.p1), c = cos(a), d = sin(a), m = (c ** 4 + d ** 4) ** -0.25; // a round wind in a square room
    o[0] = inX * rho * c * m;
    o[1] = clamp(p.y + 0.3 * sin(0.8 * s + p.p4) + 0.12 * sin(2.3 * s + p.p1), 0.32, room.y - 0.34);
    o[2] = inZ * rho * d * m;
    const roll = p.p2 + p.spin * s + 0.7 * sin(1.7 * s + p.p3);
    qa.setFromAxisAngle(Y, -a + p.yaw + 0.4 * sin(1.1 * s + p.p4)); qb.setFromAxisAngle(Z, p.lean + 0.35 * sin(1.4 * s + p.p1)); qc.setFromAxisAngle(X, roll);
    qa.multiply(qb).multiply(qc).toArray(o, 3);
    o[7] = p.bend * (0.35 + 0.65 * sin(2.2 * s + p.p1)) * (p.r2 < 0.5 ? -1 : 1);
    o[8] = PI / 2 + p.dir;
    o[9] = 0.016 + 0.016 * p.r;
    o[10] = p.p3 + s * 11;
    return o;
  }
  const o = new Float32Array(11);
  for (let i = 0; i < N; i++) {
    const right = i < RIGHT;
    let p, tries = 0;
    do { // when the storm stops, nothing may hang right in front of the scanner, and no two right ones at one place
      p = seed();
      storm(p, T.freeze, o);
      p.fx = o[0]; p.fy = o[1]; p.fz = o[2];
    } while (tries++ < 60 && ((o[2] > 0 && abs(o[0]) < 0.42 && abs(o[1] - 1.2) < 0.5) || (hypot(o[0], o[2]) < 0.62 && o[1] < 1.75) || sheets.some((q) => hypot(q.fx - p.fx, q.fy - p.fy, q.fz - p.fz) < (right ? 0.34 : 0.27))));
    p.i = i; p.right = right;
    p.cell = !right && R() < 0.3 ? FILM + Math.floor(R() * 5) : i % KINDS;
    p.back = p.cell >= FILM ? p.cell : 15;
    p.read = readAt(p.fy, room);
    sheets.push(p);
  }

  // ── the wrong ones let go when they have been read, and lie down on the floor ───────────────────────────────────
  const fallen = [];
  for (const p of sheets.filter((q) => !q.right).sort((a, b) => a.read - b.read)) {
    p.let = p.read + 0.08 + 0.12 * p.r;
    p.fall = 0.75 + 0.42 * p.fy + 0.25 * p.r2;
    let x = clamp(p.fx + (p.r - 0.5) * 1.1, -inX, inX), z = clamp(p.fz + (p.r3 - 0.5) * 0.9, -inZ, inZ);
    const far = max(abs(x) / 0.74, abs(z) / 0.8); // not inside the plinth
    if (far < 1) { const k = 1 / max(far, 0.05); x = clamp(x * k, -inX, inX); z = clamp(z * k, -inZ, inZ); }
    let y = 0.006;
    for (const q of fallen) if (hypot(q.x - x, q.z - z) < 0.62) y = max(y, q.y + 0.0045);
    p.rest = {x, y, z, yaw: p.r2 * TAU, curl: 0.15 + 0.5 * p.r};
    p.rest.q = turn(Y, p.rest.yaw).multiply(turn(X, (p.r2 < 0.75 ? -1 : 1) * PI / 2)); // some lie face down
    fallen.push(p.rest);
  }

  // ── the right ones go to the pile, first one by one, then in a rush ─────────────────────────────────────────────
  const order = sheets.slice(0, RIGHT).sort((a, b) => (a.fy + a.r * 1.2) - (b.fy + b.r * 1.2));
  order.forEach((p, k) => {
    p.leaf = k; // its place in the pile, from the bottom
    p.lies = k === RIGHT - 1 ? T.last : T.stack + (T.stacked - T.stack) * (1 - (1 - k / (RIGHT - 2)) ** 1.55);
    p.fly = k === RIGHT - 1 ? 1 : 1.25 + 0.15 * p.r;
    // how far it lies from its place until the pile is knocked straight
    p.jx = (p.r2 - 0.5) * 0.13; p.jz = (p.r3 - 0.5) * 0.09; p.jr = (p.r - 0.5) * 0.3;
  });
  const lastSheet = order[RIGHT - 1];

  /** How crooked the pile still is: 1, after the first knock a bit less, after the second not at all. */
  const crooked = (t) => (t < T.tap1 ? 1 : t < T.tap2 ? mix(1, 0.42, spring(t - T.tap1, 16, 26)) : 0.42 * (1 - spring(t - T.tap2, 15, 24)));
  /** Loose paper is thicker than pressed paper. */
  const loose = (t) => 1 + 0.2 * (1 - spring(t - T.land, 9, 22)) - 0.04 * smooth(T.tap2, T.tap2 + 0.1, t) * (t < T.land ? 1 : 0);
  const leafY = (k, t) => PILE + (k + 1) * LEAF * loose(t);

  const A = new Float32Array(11), B = new Float32Array(11), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  /** Mixes two poses. */
  function blend(a, b, k, out) {
    for (let j = 0; j < 3; j++) out[j] = mix(a[j], b[j], k);
    q1.fromArray(a, 3).slerp(q2.fromArray(b, 3), k).toArray(out, 3);
    for (let j = 7; j < 10; j++) out[j] = mix(a[j], b[j], k);
    out[10] = k < 0.5 ? a[10] : b[10];
    return out;
  }
  const lying = (p, t, out) => { // on the floor
    const {x, y, z, q, curl} = p.rest, puff = t - T.land - hypot(x, z) * 0.13, h = puff > 0 && puff < 0.9 ? sin((puff / 0.9) * PI) ** 2 * 0.1 * max(0, 1.5 - hypot(x, z) * 0.4) : 0; // the air from under the cover
    out[0] = x * (1 + h * 0.5); out[1] = y + h * 0.8; out[2] = z * (1 + h * 0.5);
    q.toArray(out, 3); out[7] = curl + h * 9; out[8] = p.dir * 2; out[9] = h * 0.12; out[10] = t * 14 + p.p1;
    return out;
  };
  const piled = (p, t, out) => { // in the pile
    const k = crooked(t);
    out[0] = p.jx * k; out[1] = leafY(p.leaf, t) + 0.0006; out[2] = p.jz * k;
    q1.setFromAxisAngle(Y, p.jr * k).multiply(FLAT).toArray(out, 3);
    out[7] = 0; out[8] = PI / 2; out[9] = 0; out[10] = 0;
    return out;
  };
  const still = (p, t, out) => { // hanging in the air: it runs on a little and is pulled back
    const s = t - T.freeze;
    storm(p, s < 0 ? t : T.freeze + 0.075 * Math.exp(-5.5 * s) * sin(17 * s), out);
    out[9] *= 1; out[10] = p.p3 + T.freeze * 11;
    return out;
  };
  const facing = turn(Y, 0), tiny = new THREE.Quaternion();
  const showing = (p, t, out) => { // turned to the visitor
    still(p, t, out);
    const d = t - T.face - 0.1 * p.r - 0.05 * hypot(p.fx, p.fz), k = d <= 0 ? 0 : 1 - Math.exp(-9 * d) * cos(13 * d);
    if (k) {
      q1.fromArray(out, 3); q2.copy(facing).multiply(tiny.setFromAxisAngle(Z, (p.r2 - 0.5) * 0.2)).multiply(tiny.setFromAxisAngle(Y, (p.r - 0.5) * 0.35 - p.fx * 0.05));
      q1.slerp(q2, min(1.12, k)).toArray(out, 3);
      out[7] *= 1 - 0.86 * min(1, k); out[9] *= 1 - min(1, k);
      out[1] += 0.02 * sin(t * 1.6 + p.p1) * min(1, k);
    }
    return out;
  };

  /** Where sheet p is at t. Writes a pose. */
  function pose(p, t, out) {
    if (t < T.freeze) return storm(p, t, out);
    if (t > T.open) { // the wind takes everything up again, into the storm the loop starts with
      const from = p.right ? piled(p, T.open, A) : lying(p, T.open, A), wait = p.right ? 0.5 * (1 - p.leaf / RIGHT) : 0.12 + 0.5 * p.r;
      const u = clamp((t - T.open - wait) / 1.7), k = smooth(0, 1, u) * u ** 0.4;
      if (u <= 0) return p.right ? piled(p, t, out) : lying(p, t, out);
      storm(p, t - T.loop, B);
      blend(from, B, k, out);
      out[1] += (p.right ? 0.95 : 0.3) * sin(PI * min(1, u * 1.15)) * (1 - u) * (p.right ? 1 : p.r2);
      out[7] = mix(out[7], 2.6 * (p.r2 < 0.5 ? -1 : 1), 4 * u * (1 - u));
      return out;
    }
    if (!p.right) {
      const u = (t - p.let) / p.fall;
      if (u <= 0) return still(p, t, out);
      if (u >= 1) return lying(p, t, out);
      // a falling sheet swings from side to side and rides on the air
      still(p, T.scan, A); lying(p, t, B);
      const k = u * u * (2.2 - 1.2 * u), side = smooth(0, 1, u);
      blend(A, B, side, out);
      out[1] = mix(A[1], B[1], k);
      const swing = sin(u * (4 + 3.4 * p.r) + p.p1) * sin(PI * u), ax = cos(p.p2), az = sin(p.p2);
      out[0] = clamp(out[0] + swing * 0.2 * ax, -inX - 0.05, inX + 0.05); out[2] = clamp(out[2] + swing * 0.2 * az, -inZ - 0.05, inZ + 0.05);
      q1.setFromAxisAngle(tiny2.set(az, 0, -ax), swing * 0.75).multiply(q2.fromArray(out, 3)).toArray(out, 3);
      out[7] += 1.5 * sin(PI * u) * cos(u * 9 + p.p3); out[9] = 0.02 * sin(PI * u); out[10] = t * 15 + p.p3;
      return out;
    }
    if (p === lastSheet && t > T.stacked - 1.3) return signing(p, t, out);
    const u = (t - p.lies + p.fly) / p.fly;
    if (u <= 0) return showing(p, t, out);
    if (u >= 1) return piled(p, t, out);
    // round the plinth once, closer and closer, and down on the pile like a leaf
    showing(p, t, A); piled(p, t, B);
    const e = easeInOut(u), a0 = Math.atan2(A[2], A[0]), r0 = hypot(A[0], A[2]), a = a0 - 2.5 * e, r = r0 * (1 - e) + 0.32 * sin(PI * min(1, u * 1.1)) * (1 - u);
    q1.fromArray(A, 3).slerp(q2.fromArray(B, 3), smooth(0.12, 0.86, u)).toArray(out, 3);
    const land = smooth(0.72, 1, u);
    out[0] = mix(r * cos(a), B[0] + 0.12 * (1 - u) * cos(p.p1), land);
    out[2] = mix(r * sin(a), B[2] + 0.12 * (1 - u) * sin(p.p1), land);
    const over = B[1] + 0.42 + 0.2 * p.r;
    out[1] = u < 0.62 ? mix(A[1], over, smooth(0, 0.62, u)) : mix(over, B[1], 1 - (1 - (u - 0.62) / 0.38) ** 1.8);
    q2.setFromAxisAngle(Z, -0.7 * sin(PI * u) * (0.6 + 0.4 * p.r)); q1.fromArray(out, 3).premultiply(q2).toArray(out, 3);
    out[7] = 2.1 * sin(PI * u) * (p.r2 < 0.5 ? -1 : 1) - 1.5 * smooth(0.7, 0.9, u) * (1 - u) * 4;
    out[8] = PI / 2 + p.dir; out[9] = 0.02 * sin(PI * u); out[10] = t * 16 + p.p3;
    return out;
  }
  const tiny2 = new THREE.Vector3();

  /** The last sheet comes to the front, waits for the pen, and lies down on top. */
  const desk = {x: 0, y: PILE + THICK + 0.36, z: 0.62, tilt: -0.12};
  function signing(p, t, out) {
    const go = easeInOut((t - T.stacked + 1.3) / 1.6), u = clamp((t - T.last + 0.72) / 0.72);
    showing(p, t, A);
    B.set([desk.x, desk.y + 0.006 * sin(t * 2), desk.z]); q1.setFromAxisAngle(X, desk.tilt).toArray(B, 3); B[7] = 0.18; B[8] = PI / 2; B[9] = 0; B[10] = 0;
    blend(A, B, go, out);
    out[7] += 1.2 * sin(PI * go);
    if (u > 0) {
      B.set(out); piled(p, t, A);
      const k = easeInOut(u);
      blend(B, A, k, out);
      out[1] = mix(B[1], A[1], u ** 2.2) + 0.24 * sin(PI * u);
      out[7] = -1.9 * sin(PI * u) + 0.18 * (1 - u);
    }
    return out;
  }
  return {sheets, N, room, pose, storm, crooked, loose, leafY, lastSheet, order, inX, inZ, desk};
}
