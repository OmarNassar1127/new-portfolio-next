// Where everything is at time t: the hammer, the train of invoices, the shards and the coins. Pure functions of t and of how
// often the customer paid late, so any moment can be drawn on its own.
import * as THREE from 'three';
import {clamp, easeInOut, easeOut, mix, rng, smooth} from '../shared-cards/util.js';
import {jump, landed, lastFall} from '../shared-cards/number.js';
import {T} from './film.js';
import {DEEP, HISTORY, LAST, LEVELS, NEXT, NUMBER, PITCH, SLAB, STRIKES, landsAt, piecesFor} from './model.js';

export const ARM = 2.1, PIVOT = SLAB.y + ARM; // the hammer turns round x = 0, y = PIVOT, z = 0
export const REST = 0.185; // leaning against the back of the invoice
export const notch = (late) => REST + (late / HISTORY) * 1.54;
export const FRONT = 3.3; // z of the number
const THICK = 0.088, SPLIT = 0.36; // of a coin; and how long the hammer creeps before it touches, in film seconds
export const COINS = 30 + NUMBER.length;

// ── the swing: a real pendulum, worked out in small steps ──────────────────────────────────────────────────────────────
const swings = new Map();
function swing(from) {
  const key = Math.round(from * 1000);
  if (!swings.has(key)) {
    const out = [], G = 7.6, dt = 1 / 480;
    let a = from, v = 0;
    while (a > REST && out.length < 900) { out.push(a); v -= G * Math.sin(a) * dt; a += v * dt; }
    out.push(REST);
    swings.set(key, out);
  }
  return swings.get(key);
}
const NEAR = 0.05; // seconds of swing that are stretched to SPLIT
/** When the hammer is let go, so that it touches at T.hit. */
export const releaseAt = (from) => T.hit - SPLIT - Math.max(0, swing(from).length / 480 - NEAR);
/** How far the burst is: 0 at contact, 1 frozen. A blow first, then time runs out. */
export const burst = (s) => (s <= 0 ? 0 : 0.74 * (1 - Math.exp(-s / 0.065)) + 0.26 * (1 - Math.exp(-s / 0.5)) + 0.006 * s);

const beat = (t) => ((t - STRIKES[0].at) / T.beat) * Math.PI;
/** The angle of the hammer; 0 hangs straight down, plus is pulled back. from: the angle it is let go at. */
export function hammer(t, from) {
  if (t <= T.hit) {
    const table = swing(from), u = t - releaseAt(from), a = table.length / 480 - NEAR;
    if (u <= 0) return from;
    const x = clamp((u - Math.max(0, a)) / SPLIT), s = u < a ? u : Math.max(0, a) + NEAR * (0.94 * (1 - (1 - x) ** (SPLIT / NEAR)) + 0.06 * x), i = Math.min(table.length - 1, s * 480), k = Math.floor(i);
    return mix(table[k], table[Math.min(table.length - 1, k + 1)], i - k);
  }
  const still = mix(REST, -0.13, Math.min(1.04, burst(t - T.hit)));
  if (t <= T.thaw) return still;
  const wide = 1.02, a = -wide * Math.sin(beat(t) + Math.PI); // goes on from where it stood, then to and fro
  if (t < LAST + T.beat) return mix(still, a, smooth(T.thaw, T.thaw + 0.12, t));
  const u = t - LAST - T.beat; // the last swing back, and it leans against its rest again
  return REST + (wide * Math.sin((Math.PI * u) / T.beat) * Math.exp(-0.5 * u) - REST * Math.exp(-3 * u)) * (u < T.beat ? 1 : 0) + (u >= T.beat ? 0.05 * Math.exp(-5 * (u - T.beat)) * Math.sin(22 * (u - T.beat)) : 0);
}

// ── the train ─────────────────────────────────────────────────────────────────────────────────────────────────────────
/** x of invoice m (0 to NEXT + 5), or null when it is not there. */
export function slabX(m, t) {
  if (m >= NEXT) return t < T.slide - 1.4 ? null : -(m - NEXT) * PITCH - 13 * (1 - easeOut((t - T.slide) / (T.home - T.slide)));
  if (m > 8 || (m === 0 && t >= T.hit)) return null;
  if (m === 0) return 0;
  const u = t - T.thaw, go = STRIKES[0].at - T.thaw, x = -m * PITCH + (u <= 0 ? 0 : u < go ? PITCH * (u / go) ** 2 : PITCH + ((u - go) / (T.beat / 2)) * PITCH);
  const s = STRIKES.find((q) => q.slab === m);
  return x > 14 || (s && t >= s.at) ? null : x;
}
/** The hop of an invoice at a blow. */
export const hop = (m, t) => { const s = t - T.hit - 0.03 * m; return s > 0 && s < 0.32 ? 0.05 * Math.sin((Math.PI * s) / 0.32) / m : 0; };

// ── the rail: the coins roll away on it, towards the viewer ────────────────────────────────────────────────────────────
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function createRail(narrow) {
  const curve = new THREE.CatmullRomCurve3(narrow
    ? [V(-1.25, 0.46, 1.1), V(-0.3, 0.4, 1.1), V(0.55, 0.34, 1.2), V(1.15, 0.28, 1.75), V(1.35, 0.22, 2.7), V(1.3, 0.16, 3.9), V(1.2, 0.1, 5.4)]
    : [V(-1.4, 0.46, 1.1), V(-0.3, 0.4, 1.1), V(0.8, 0.34, 1.15), V(1.9, 0.28, 1.45), V(3, 0.22, 2.1), V(3.9, 0.16, 3.1), V(4.8, 0.1, 4.6)]);
  const n = 400, points = curve.getSpacedPoints(n), length = curve.getLength(), out = V(), tan = V();
  return {
    curve, length,
    /** The place s along the rail. */
    at(s) { const k = clamp(s / length) * n, i = Math.min(n - 1, Math.floor(k)); out.lerpVectors(points[i], points[i + 1], k - i); return out; },
    dir(s) { const i = Math.min(n - 1, Math.floor(clamp(s / length) * n)); return tan.subVectors(points[i + 1], points[i]).normalize(); },
    sAt(x) { let i = 0; while (i < n && points[i].x < x) i++; return (i / n) * length; },
  };
}

// ── the coins ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const Y = V(0, 1, 0), X = V(1, 0, 0), Z = V(0, 0, 1);
const radius = (n) => Math.sqrt((SLAB.w * SLAB.h * 0.74) / (Math.PI * n)); // together they weigh what the invoice weighed
/** The middle of piece i on the sheet. */
export function pieceAt(i, late) { const [, cols, rows] = LEVELS[late], cw = (SLAB.w * 0.93) / cols, ch = (SLAB.h * 0.95) / rows; return [((i % cols) - (cols - 1) / 2) * cw, ((rows - 1) / 2 - Math.floor(i / cols)) * ch]; }

export function createCoinMotion(narrow, rail) {
  const crowns = new Map(), FALL = {x: narrow ? 0.05 : 0.15, z: 2.05}, WOBBLE = 1.35, SKIP = 0.44;
  /** Where each payment of the big strike stands in the frozen burst, and when it leaves. */
  function crown(late) {
    if (crowns.has(late)) return crowns.get(late);
    const n = piecesFor(late), R = rng(40 + late), r = radius(n), power = mix(0.72, 1, clamp(n / 20)), list = [];
    for (let i = 0; i < n; i++) {
      const [ox, oy] = pieceAt(i, late), far = Math.hypot(ox, oy), a = far > 0.01 ? Math.atan2(oy, ox) : 1.2, k = far / 0.8, wide = (0.24 + r * 0.7 + far * 1.42) * power;
      const near = R(), p = V(ox, SLAB.y + oy, 0), q = V(Math.cos(a) * wide * (narrow ? 0.9 : 1.5) + (R() - 0.5) * 0.2, SLAB.y + 0.32 + Math.sin(a) * wide * 0.95 + (R() - 0.5) * 0.14, (0.35 + 1.5 * Math.exp(-((k / 0.6) ** 2)) + 1.7 * near * near) * power);
      q.y = Math.max(q.y, r + 0.12);
      const out = V(q.x, (q.y - SLAB.y - 0.2) * 0.8, 1.15).normalize(), face = new THREE.Quaternion().setFromUnitVectors(Z, out);
      face.multiply(new THREE.Quaternion().setFromAxisAngle(V(R() - 0.5, R() - 0.5, 0).normalize(), (R() - 0.5) * 1.7)).multiply(new THREE.Quaternion().setFromAxisAngle(Z, (R() - 0.5) * 0.9));
      list.push({i, p, q, face, r, drift: V(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), delay: far * 0.035, tone: R() * 2 - 1, turns: R() < 0.5 ? 1 : -1, late});
    }
    // the last one is high up, near the middle: everybody sees it fall
    const last = list.reduce((b, c) => (c.q.y - Math.abs(c.q.x) * 1.3 > b.q.y - Math.abs(b.q.x) * 1.3 ? c : b)), rest = list.filter((c) => c !== last).sort((a, b) => b.q.x - a.q.x + (R() - 0.5) * 0.2);
    const end = T.gone - 0.7, gap = Math.min(0.34, (end - T.leave) / Math.max(1, n - 2));
    let x = rail.length * 0.5;
    rest.forEach((c, k) => { c.lands = end + 0.5 - (rest.length - 1 - k) * gap; x = Math.min(x, rail.sAt(clamp(c.q.x, -1.1, 0.7))); c.s0 = x; });
    last.exit = T.gone; last.lost = true;
    for (const c of rest) { const l = rail.at(c.s0); c.to = V(l.x, l.y + c.r, l.z); c.d = clamp(Math.sqrt(Math.max(0, c.q.y - c.to.y) / 5.2), 0.34, 0.8); c.exit = c.lands - c.d; }
    last.to = V(FALL.x, rail.at(rail.sAt(FALL.x)).y + last.r + 0.05, 1.16); last.d = clamp(Math.sqrt(Math.max(0, last.q.y - last.to.y) / 4.6), 0.4, 0.8);
    list.first = Math.min(...rest.map((c) => c.exit), T.gone);
    crowns.set(late, list);
    return list;
  }

  const flat = new THREE.Quaternion().setFromAxisAngle(X, -Math.PI / 2);

  // the coins of the number: which strike they come from, and the way they take
  const R = rng(77), flights = NUMBER.map((c, i) => {
    let k = 0, j = i;
    while (j >= piecesFor(STRIKES[k].late)) j -= piecesFor(STRIKES[k++].late);
    const s = STRIKES[k], [ox, oy] = pieceAt(j, s.late), n = piecesFor(s.late);
    return {c, i, s, late: c.lean === null ? HISTORY + 1 : s.late, r: radius(n), p: V(ox, SLAB.y + oy, 0), v: V(ox * 5 + 1.8 + (R() - 0.5) * 2, 3.4 + oy * 3.4 + R() * 2.2, s.dir > 0 ? 3.4 + R() * 3 : -2 - R() * 2.2), axis: V(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), spin: (R() < 0.5 ? -1 : 1) * (7 + 6 * R()), at: landsAt[i], home: V(c.x + c.slip[0], c.y, FRONT + c.z + c.slip[1]), stand: c.lean === null ? new THREE.Quaternion().setFromAxisAngle(Z, (c.k - 0.5) * 0.3) : new THREE.Quaternion().setFromAxisAngle(Z, -c.lean).multiply(flat).multiply(new THREE.Quaternion().setFromAxisAngle(Z, c.turn))};
  });

  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), side = V(), up = V(), fwd = V();
  const o = {x: 0, y: 0, z: 0, r: 0, d: THICK, q: new THREE.Quaternion(), late: 1, tone: 0, lost: 0};

  /** How a coin stands that rolls s along the rail, turned by a. */
  function rolling(s, a, out) {
    fwd.copy(rail.dir(s)); side.crossVectors(fwd, Y).normalize(); up.crossVectors(side, fwd);
    return out.setFromRotationMatrix(m4.makeBasis(fwd, up, side)).multiply(q2.setFromAxisAngle(Z, -a));
  }
  const drift = (c, t, out) => { const b = burst(t - T.hit - c.delay); return out.slerpQuaternions(q1.identity(), c.face, Math.min(1, b)).premultiply(q1.setFromAxisAngle(c.drift, (1 - Math.min(1, b)) * b * 9 * c.turns + 0.05 * Math.max(0, t - T.frozen) * c.turns)); };

  function big(c, t) {
    o.late = c.late; o.tone = c.tone; o.lost = 0; o.r = 0; o.d = THICK;
    if (t < T.hit || t > T.thaw + 2) return o;
    o.r = c.r;
    const b = burst(Math.min(t, c.exit) - T.hit - c.delay), x = mix(c.p.x, c.q.x, b), y = mix(c.p.y, c.q.y, b), z = mix(c.p.z, c.q.z, b), u = t - c.exit;
    if (u <= 0) { o.x = x; o.y = y; o.z = z; drift(c, t, o.q); return o; }
    drift(c, c.exit, q0);
    if (u < c.d) {
      const k = u / c.d, g = 10.4, v = (c.to.y - y + 0.5 * g * c.d * c.d) / c.d;
      o.x = mix(x, c.to.x, smooth(0, 1, k)); o.z = mix(z, c.to.z, smooth(0, 1, k)); o.y = y + v * u - 0.5 * g * u * u;
      if (c.lost) disk(0, q1); else rolling(c.s0, 0, q1);
      o.q.slerpQuaternions(q0, q1, easeInOut(k));
      return o;
    }
    const w = u - c.d;
    if (!c.lost) {
      const s = c.s0 + 1.75 * w + 0.62 * w * w, l = rail.at(s);
      if (s >= rail.length) { o.r = 0; return o; }
      o.x = l.x; o.z = l.z; o.y = l.y + c.r + 0.07 * Math.abs(Math.sin(w * 15)) * Math.exp(-9 * w);
      rolling(s, (s - c.s0) / c.r, o.q);
      return o;
    }
    // it hits the edge of the rail, hops off and spins down flat on the floor
    const k = clamp(w / SKIP), a = disk(Math.max(0, w - SKIP), o.q), low = c.r * Math.sin(a) + (THICK / 2) * Math.cos(a);
    o.x = mix(c.to.x, FALL.x + 0.1, k); o.z = mix(c.to.z, FALL.z, k); o.y = w < SKIP ? mix(c.to.y, low, k) + 4 * k * (1 - k) * 0.34 : low;
    if (w >= SKIP) { const f = Math.sin(a) * c.r * 0.35, h = spinAt(w - SKIP); o.x += Math.sin(h) * f - Math.sin(spinAt(0)) * 0; o.z += Math.cos(h) * f; }
    else { const f = Math.sin(a) * c.r * 0.35 * k; o.x += Math.sin(spinAt(0)) * f; o.z += Math.cos(spinAt(0)) * f; }
    o.lost = smooth(SKIP + WOBBLE * 0.55, SKIP + WOBBLE * 1.02, w);
    const sink = t - T.thaw;
    if (sink > 0) o.y -= 0.6 * smooth(0.2, 0.9, sink);
    return o;
  }
  // a coin that spins down: the lower it gets, the faster it goes round
  const spinAt = (w) => 0.5 - 27 * Math.sqrt(1 - clamp(w / WOBBLE));
  function disk(w, out) {
    const a = 1.12 * (1 - clamp(w / WOBBLE)) ** 0.62, f = spinAt(w), end = 0.6;
    out.setFromAxisAngle(Y, f).multiply(q2.setFromAxisAngle(X, a)).multiply(q2.setFromAxisAngle(Y, -f + end + 1.6 * (1 - clamp(w / WOBBLE)))).multiply(flat);
    return a;
  }

  function small(f, t) {
    o.late = f.late; o.tone = f.c.tone; o.lost = 0; o.r = 0; o.d = THICK;
    if (t < f.s.at || t > T.open + 2) return o;
    const d = f.at - f.s.at, u = t - f.s.at, k = clamp(u / d), last = f.i === NUMBER.length - 1, h = f.home;
    if (last) { // it rises over its place, hangs there, and drops
      const rise = clamp(k / 0.62), e = easeInOut(rise), top = h.y + 0.62;
      o.x = mix(f.p.x, h.x, e); o.z = mix(f.p.z, h.z, e); o.y = k < 0.62 ? mix(f.p.y, top, e) + 0.7 * Math.sin(Math.PI * rise) : mix(top, h.y, lastFall((k - 0.62) / 0.38));
    } else {
      const k2 = k * k, k3 = k2 * k, a = 2 * k3 - 3 * k2 + 1, b = (k3 - 2 * k2 + k) * d, c = 3 * k2 - 2 * k3, e = (k3 - k2) * d;
      o.x = a * f.p.x + b * f.v.x + c * h.x; o.y = a * f.p.y + b * f.v.y + c * h.y - e * 4.2; o.z = a * f.p.z + b * f.v.z + c * h.z;
    }
    const s = t - f.at, left = 1 - k;
    o.r = mix(f.r, f.c.r, smooth(0.1, 0.9, k)) * landed(s);
    o.d = mix(THICK, DEEP, k);
    o.q.setFromAxisAngle(f.axis, f.spin * left * (last ? left : 1) * d).multiply(f.stand);
    if (s > 0) o.y += jump(t - T.land, f.c.y / 0.225);
    const gone = clamp((t - T.open - 0.25 * (0.5 + f.c.x / 4)) / 0.75);
    if (gone > 0) { o.y -= 4.2 * gone * gone; if (gone >= 1) o.r = 0; }
    return o;
  }
  return {crown, flights, FALL, big, small};
}

// ── the shards ────────────────────────────────────────────────────────────────────────────────────────────────────────
/** One shard of the sheet: s from slab.js, o gets x, y, z, turn, size. across: how much wider than high the burst is. */
export function shardAt(s, t, o, across = 1) {
  if (s.k > 1) return quick(s, t, o);
  const fade = smooth(0, 0.7, t - T.leave - 2.6 * s.c);
  if (t < T.hit || fade >= 1) return;
  const b = burst(t - T.hit - s.r * 0.035), a = Math.atan2(s.y, s.x), back = s.side < 0;
  const wide = back ? s.r * (1.1 + 1.1 * s.a) + 0.24 : s.r * (1.3 + 1.6 * s.a) + 0.18 + 0.3 * s.b, far = back ? -0.15 - 0.7 * s.b * s.c : 0.1 + 2.1 * s.b * s.b * (1.15 - 0.6 * s.r) + 0.5 * s.c;
  const x = Math.cos(a) * wide * across, y = SLAB.y + 0.22 + Math.sin(a) * wide * 0.95, turn = (s.e - 0.5) * 5.4;
  o.x = mix(s.x, x, b); o.y = Math.max(0.05, mix(SLAB.y + s.y, y, b)); o.z = mix(s.side * 0.055, far, b);
  o.turn = turn * b + 0.03 * Math.max(0, t - T.frozen) * (s.a - 0.5) * 4; o.size = 1 - fade;
}
function fall(o, u, vx, vy, vz, s) { // real time again: down, one bounce, gone
  const g = 11, h = Math.max(0, o.y - 0.03), down = (vy + Math.sqrt(vy * vy + 2 * g * h)) / g, w = Math.max(0, u - down), slow = Math.min(u, down) + 0.3 * (1 - Math.exp(-3 * w));
  o.x += vx * slow; o.z += vz * slow;
  o.y = w > 0 ? 0.03 + 0.16 * Math.abs(Math.sin(w * 11)) * Math.exp(-6 * w) : o.y + vy * u - 0.5 * g * u * u;
  o.turn += (s.a - 0.5) * 26 * slow;
  o.size *= 1 - smooth(0.15, 0.65, w);
}
function quick(s, t, o) {
  const k = STRIKES[s.k - 2], u = t - k.at;
  if (u < 0 || u > 1.5) return;
  o.x = s.x; o.y = SLAB.y + s.y; o.z = 0.05; o.turn = 0; o.size = 1;
  fall(o, u, s.x * 6 + 3 + (s.a - 0.5) * 3, 1.6 + s.y * 4 + 1.6 * s.b, k.dir * (1.2 + 3 * s.c), s);
}
