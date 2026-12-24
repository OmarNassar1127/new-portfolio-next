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
  const up = smooth(T.scan, T.read, t), down = easeInOut((t - T.open) / 2.2);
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
  const room = roomOf(narrow), wrong = coarse ? 104 : narrow ? 114 : 150, N = RIGHT + wrong, R = rng(41), sheets = [];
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
  /** The film opens in the eye of the storm: 1 while there is only air in front of the scanner, 0 when the storm has closed in. */
  const eye = (t) => (t > T.open ? smooth(T.open + 0.8, T.open + 2.2, t) : 1 - smooth(2.3, 4.3, t));
  /** While you look at the scanner from close by, the wind keeps a clear way between it and you. */
  function clearWay(p, t, o) {
    const s = t > T.open ? smooth(T.open + 0.8, T.open + 2, t) : 1 - smooth(T.freeze - 1.3, T.freeze - 0.1, t); // where the storm stops they hang clear by themselves
    if (s <= 0) return;
    const k = t > T.open ? t - T.loop : t, turned = narrow ? 0.7 : 1, az = mix(mix(0.34, 0.1, smooth(0.4, T.slap + 0.4, k)), -0.36 * turned, smooth(T.peel - 0.2, 4.9, k)), dx = sin(az), dz = cos(az), dy = 0.08 + 0.09 * smooth(T.peel, 4.9, k);
    const x = o[0], y = o[1] - 1.26, z = o[2], along = x * dx + y * dy + z * dz;
    if (along < 0.05) return;
    // it goes over or under your line of sight, always on its own side
    const aside = x * dz - z * dx, side = p.y > 1.3 ? 1 : -1, R = mix(0.62, 0.5, clamp(along / 1.8)) * s * smooth(0.05, 0.6, along) + 0.85 * eye(t) * smooth(0.1, 0.8, along);
    const need = R - (aside * aside * 1.25) / (R + 0.05), is = side * (y - dy * along), more = need - is, soft = 0.5 * (more + Math.sqrt(more * more + 0.05 * R));
    if (R > 0.001) o[1] += side * soft * min(1, R * 4);
  }
  const o = new Float32Array(11);
  // when the storm stops, nothing hangs between the scanner and the way the camera goes
  const inTheWay = () => { const r = hypot(o[0], o[2]), az = Math.atan2(o[0], o[2]); return (r < 0.66 && o[1] < 1.85) || (az > -0.62 && az < 0.86 && abs(o[1] - 1.3) < 0.36 + 0.14 * r); };
  for (let i = 0; i < N; i++) {
    const right = i < RIGHT;
    let p, tries = 0;
    do {
      p = seed();
      storm(p, T.freeze, o);
      p.fx = o[0]; p.fy = o[1]; p.fz = o[2];
    } while (tries++ < 90 && (inTheWay() || sheets.some((q) => hypot(q.fx - p.fx, q.fy - p.fy, q.fz - p.fz) < (right ? 0.34 : 0.27))));
    p.i = i; p.right = right;
    p.cell = !right && R() < 0.3 ? FILM + Math.floor(R() * 5) : i % KINDS;
    p.back = p.cell >= FILM ? p.cell : p.r3 < 0.55 ? (p.cell + 3) % KINDS : 15; // about half is printed on both sides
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
    const cy = abs(cos(p.r2 * TAU)), sy = abs(sin(p.r2 * TAU)), ex = room.x - 0.05 - (cy * W + sy * H) / 2, ez = room.z - 0.05 - (sy * W + cy * H) / 2;
    x = clamp(x, -ex, ex); z = clamp(z, -ez, ez);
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
    // how far it lies from its place until the pile is knocked straight
    p.jx = (p.r2 - 0.5) * 0.13; p.jz = (p.r3 - 0.5) * 0.09; p.jr = (p.r - 0.5) * 0.3;
  });
  const lastSheet = order[RIGHT - 1];

  /** How crooked the pile still is: 1, after the first knock a bit less, after the second not at all. */
  const crooked = (t) => (t < T.tap1 ? 1 : t < T.tap2 ? mix(1, 0.42, spring(t - T.tap1, 16, 26)) : 0.42 * (1 - spring(t - T.tap2, 15, 24)));
  /** Loose paper is thicker than pressed paper. */
  const loose = (t) => 1 + 0.2 * (1 - spring(t - T.land, 9, 22)) - 0.04 * smooth(T.tap2, T.tap2 + 0.1, t) * (t < T.land ? 1 : 0);
  const leafY = (k, t) => PILE + (k + 1) * LEAF * loose(t);

  const A = new Float32Array(11), B = new Float32Array(11), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), C = new Float32Array(11);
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
    out[0] = x; out[1] = y + h * 0.8; out[2] = z;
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
  const facing = turn(X, -0.3), tiny = new THREE.Quaternion();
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

  // one sheet flies at the visitor and hits the glass: nothing gets out
  const slapped = sheets[2], pane = {x: narrow ? 0.5 : 0.6, y: 1.36, z: room.z - 0.03};
  function slap(p, t, out) {
    const on = clamp((t - T.slap + 0.75) / 0.75), off = clamp((t - T.peel) / 0.95);
    if (on <= 0 || off >= 1) return out;
    const s = t - T.slap, slide = 0.05 * smooth(0, 1.5, s) + 0.012 * sin(9 * s) * Math.exp(-3 * max(0, s));
    B.set([pane.x + 0.02 * sin(3 * s), pane.y - slide, pane.z]); q1.setFromAxisAngle(Z, -0.13 + 0.05 * Math.exp(-4 * max(0, s)) * cos(16 * s)).toArray(B, 3);
    B[7] = s < 0 ? 1.6 : 1.6 * Math.exp(-14 * s) + 0.16 * (1 + sin(8 * s)); B[8] = PI / 2; B[9] = 0.004 + 0.02 * smooth(0.6, 1.5, s); B[10] = t * 20;
    A.set(out);
    if (off === 0) { storm(p, T.slap - 0.75, C); for (let j = 3; j < 7; j++) A[j] = C[j]; } // it stops tumbling and comes straight at you
    const k = on < 1 ? on ** 2.2 : 1 - smooth(0, 1, off);
    blend(A, B, k, out);
    if (off > 0) { storm(p, T.peel, C); q3.fromArray(C, 3).invert().premultiply(q2.fromArray(B, 3)).slerp(q1.identity(), 1 - k).multiply(q2.fromArray(A, 3)).toArray(out, 3); out[7] += 3.4 * sin(PI * off); out[2] = min(out[2], pane.z - 0.2 * sin(PI * min(1, off * 1.6))); }
    return out;
  }

  const corner = new THREE.Vector3();
  /** Pushes a sheet back until all of it is inside the glass. */
  function inside(o) {
    const k = o[7], b = (k * H) / 2, s = abs(k) < 0.01 ? H / 2 : sin(b) / k, c = abs(k) < 0.01 ? 0 : (1 - cos(b)) / k;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0;
    q1.fromArray(o, 3);
    for (let i = 0; i < 4; i++) { corner.set(i & 1 ? W / 2 : -W / 2, i & 2 ? s : -s, c).applyQuaternion(q1); x1 = min(x1, corner.x); x2 = max(x2, corner.x); y1 = min(y1, corner.y); y2 = max(y2, corner.y); z1 = min(z1, corner.z); z2 = max(z2, corner.z); }
    o[0] = clamp(o[0], -room.x + 0.03 - x1, room.x - 0.03 - x2); o[1] = clamp(o[1], 0.004 - y1, room.y - 0.05 - y2); o[2] = clamp(o[2], -room.z + 0.03 - z1, room.z - 0.03 - z2);
    return o;
  }
  /** Where sheet p is at t. Writes a pose. */
  const pose = (p, t, out) => (inRoom(p, t) ? inside(where(p, t, out)) : where(p, t, out));
  const inRoom = (p, t) => t < T.freeze || t > T.open || (p.right ? t < p.lies - 0.6 : t < p.let + p.fall);
  function where(p, t, out) {
    if (t < T.freeze) {
      storm(p, t, out);
      clearWay(p, t, out);
      return p === slapped ? slap(p, t, out) : out;
    }
    if (t > T.open) { // the wind takes everything up again, into the storm the loop starts with
      const from = p.right ? piled(p, T.open, A) : lying(p, T.open, A), wait = p.right ? 0.5 * (1 - p.leaf / RIGHT) : 0.12 + 0.5 * p.r;
      const u = clamp((t - T.open - wait) / 1.7), k = smooth(0, 1, u) * u ** 0.4;
      if (u <= 0) return p.right ? piled(p, t, out) : lying(p, t, out);
      storm(p, T.open + wait - T.loop, C); q1.fromArray(C, 3).invert().premultiply(q2.fromArray(from, 3)); q3.copy(q1); // the turn between them at the start
      storm(p, t - T.loop, B); clearWay(p, t, B);
      blend(from, B, k, out);
      q3.slerp(q1.identity(), k).multiply(q2.fromArray(B, 3)).toArray(out, 3);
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
    const u = 1 - (p.lies - t) / FLY; // 0 to 1: its time on the ribbon
    if (u <= -JOIN) return showing(p, t, out);
    if (u >= 1) return piled(p, t, out);
    ribbon(p, u, t, out);
    if (u < 0.12) { showing(p, t, A); C.set(out); const k = smooth(-JOIN, 0.12, u); blend(A, C, k, out); out[7] += 1.6 * sin(PI * k); out[9] = 0.012; out[10] = t * 15 + p.p3; }
    const land = smooth(0.84, 1, u);
    if (land > 0) { piled(p, t, B); C.set(out); blend(C, B, land, out); out[1] = mix(C[1], B[1], 1 - (1 - clamp((u - 0.84) / 0.16)) ** 1.7); }
    return out;
  }
  // the right sheets find each other: one long ribbon that winds down round the plinth and closes on the pile
  const FLY = 2.12, JOIN = 0.3, TURNS = 2.2;
  function ribbon(p, u, t, out) {
    const v = max(0, u), a = -TAU * TURNS * (1 - v) + TAU * 0.25, r = mix(narrow ? 1.12 : 1.32, 0.2, v ** 1.5), top = piledTop(t);
    out[0] = cos(a) * r; out[2] = sin(a) * r;
    out[1] = mix(room.y - 0.5, top + 0.2, 1 - (1 - v) ** 1.35) + 0.02 * sin(t * 7 + p.leaf * 0.5);
    // face up, the head of the sheet to the middle, banked like something in a curve
    q1.setFromAxisAngle(Y, TAU * TURNS * (1 - v)).multiply(q2.setFromAxisAngle(X, 0.62 * (1 - v ** 3))).multiply(FLAT).toArray(out, 3);
    out[7] = -0.9 * (1 - v) + 0.5 * sin(p.leaf * 0.35 + t * 5); out[8] = PI / 2 + 0.2; out[9] = 0.008; out[10] = t * 13 + p.leaf * 0.4;
    return out;
  }
  const piledTop = (t) => { let k = 0; while (k < RIGHT && order[k].lies < t) k++; return PILE + k * LEAF * 1.2; };
  const tiny2 = new THREE.Vector3();

  /** The last sheet comes to the front, waits for the pen, and lies down on top. */
  const desk = {x: 0, y: PILE + THICK + 0.36, z: 0.5, tilt: -0.36};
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
  return {pane, eye, inside, sheets, N, room, pose, storm, crooked, loose, leafY, lastSheet, order, inX, inZ, desk};
}
