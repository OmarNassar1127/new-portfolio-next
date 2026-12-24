// The reports and the checker. Every flagged problem is one cube: it shoots out of a phone, circles the checker, and is
// thrown away (211) or put in its place in the number 90 (90). Pure functions of the story time.
import {FINDINGS, SLOTS, T, TOTAL, countsAt} from './model.js';
import {clamp, dent, easeInOut, mix, rng, smooth, spring} from '../shared-cards/util.js';
import {CELL, CUBE, jump, landed, lastFall} from '../shared-cards/number.js';

export const EYEBEADS = 330; // the dark balls of the checker: with the 1,270 of the swarm these are the 1,600 of the hero
const HEAD = 0.5;

export function createCubes(narrow) {
  const R = rng(55);
  const home = {x: 0, z: narrow ? 1.3 : 0.55}; // the middle of the number
  // where the rejected ones come to rest: two heaps, stacked by dropping them one by one
  const rest = [];
  for (const f of [...FINDINGS].sort((a, b) => a.end - b.end)) if (!f.real) {
    const side = f.r2 < 0.5 ? -1 : 1, n = () => (R() + R() + R()) / 1.5 - 1;
    let best = null;
    for (let k = 0; k < 5; k++) {
      const x = narrow ? side * 1.75 + n() * 1.1 : side * 3.15 + n() * 1.25, z = narrow ? -0.15 + n() * 0.8 : 1.1 + n() * 1.15;
      let y = CUBE / 2;
      for (const q of rest) if (Math.abs(q.x - x) < CUBE * 1.12 && Math.abs(q.z - z) < CUBE * 1.12) y = Math.max(y, q.y + CUBE * 1.02);
      if (!best || y < best.y - 0.01) best = {x, y, z};
    }
    f.rest = best;
    rest.push(best);
    f.yaw = R() * 6.28;
  }
  for (const f of FINDINGS) {
    f.axis = [R() - 0.5, R() - 0.5, R() - 0.5];
    const l = Math.hypot(...f.axis);
    f.axis = f.axis.map((v) => v / l);
    // every verdict falls in front of the lens: the way round starts where it must to end there
    f.phi = Math.PI / 2 + (f.r - 0.5) * 1.9 - 6.4 * (f.verdict - f.reach);
    f.tone = f.real ? SLOTS[f.slot].tone : f.r3 * 2 - 1;
  }
  const slotAt = (f, out) => { const s = SLOTS[f.slot]; out[0] = home.x + s.x * CELL; out[1] = CELL / 2 + s.y * CELL; out[2] = home.z + s.z * CELL; return out; };

  // ── the checker: a ball of dark beads with one lens, on top of the number it is building ────────────────────────
  const head = {x: 0, y: 0, z: 0, r: HEAD, yaw: 0, tilt: 0, up: 0, iris: 0.5};
  const kicks = [...FINDINGS].sort((a, b) => a.verdict - b.verdict);
  // it cannot look at 20 cubes a second: it takes one, judges it, and turns to the next it can reach in time
  const watched = [];
  for (const f of kicks) if (!watched.length || f.verdict > watched.at(-1).verdict + 0.42) watched.push(f);
  const last = FINDINGS.find((f) => f.last), P = [0, 0, 0], STEP = 1 / 60;
  const gaze = (() => { // where it looks, worked out once with weight, then only read
    const n = Math.ceil(T.loop / STEP) + 2, out = new Float32Array(n * 2);
    let yaw = 0, tilt = 0, vy = 0, vt = 0;
    for (let i = 0; i < n; i++) {
      const t = i * STEP, f = watched.find((q) => q.verdict > t - 0.07);
      let wy = 0, wt = 0;
      if (t > T.flag + 0.3 && t < T.done + 0.15) {
        if (f && t < last.verdict - 0.05) { orbit(f, Math.max(0, t - f.reach), P, 0); wy = Math.atan2(P[0], P[2]); wt = Math.atan2(P[1], Math.hypot(P[0], P[2])); }
        else { wy = 0.52; wt = t < T.done - 0.12 ? 0.3 : -0.25; } // the last cube, over the right end of the number
        wy = clamp(wy, -1, 1); wt = clamp(wt, -0.55, 0.45);
      }
      vy += ((wy - yaw) * 420 - vy * 34) * STEP; vt += ((wt - tilt) * 420 - vt * 34) * STEP;
      yaw += vy * STEP; tilt += vt * STEP;
      out[i * 2] = yaw; out[i * 2 + 1] = tilt;
    }
    return out;
  })();
  function poseHead(t) {
    let built = 0;
    for (let k = -2; k <= 2; k++) built += countsAt(t + k * 0.16).real;
    built /= 5 * TOTAL.real;
    const up = spring(t - T.wave - 1.05, 5, 9), out = clamp((t - T.gather + 0.3) / 0.7) ** 2;
    head.up = up * (1 - out);
    head.y = mix(-0.8, Math.max(1.45, 0.76 + 8 * CELL * Math.min(1, built * 1.04)), up) - out * 4.5 + 0.03 * Math.sin(t * 2.5);
    head.x = home.x;
    head.z = home.z;
    let kx = 0, ky = 0;
    for (const f of kicks) { // a verdict has a recoil, like a shutter
      const d = t - f.verdict;
      if (d < 0) break;
      if (d > 0.9) continue;
      const w = dent(d, 9, 18) * (f.real ? 0.035 : 0.05);
      if (f.real) ky -= w; else kx -= w * Math.sign(f.rest.x);
    }
    head.x += clamp(kx, -0.07, 0.07);
    head.y += clamp(ky, -0.06, 0.06) + 0.3 * Math.sin(Math.PI * clamp((t - T.done - 0.06) / 0.5)) + 0.16 * Math.sin(Math.PI * clamp((t - T.done - 0.6) / 0.4));
    // at the end it steps behind the number and looks over it
    const hide = smooth(T.done - 1.25, T.done - 0.75, t) * (1 - out);
    head.y -= 0.36 * hide;
    head.z -= 0.8 * hide;
    const i = clamp(t, 0, T.loop) / STEP, a = Math.floor(i), k = i - a;
    head.yaw = mix(gaze[a * 2], gaze[a * 2 + 2], k);
    head.tilt = mix(gaze[a * 2 + 1], gaze[a * 2 + 3], k);
    // the iris: wide open for what it judges, shut on the verdict
    let iris = 0.52;
    for (const f of watched) {
      const d = t - f.verdict;
      if (d < -0.4) break;
      if (d < 0) iris += 0.42 * smooth(-0.36, -0.08, d);
      else if (d < 0.7) iris -= 0.46 * smooth(0, 0.05, d) * Math.exp(-7 * Math.max(0, d - 0.05));
    }
    for (const b of [9.0, 20.5, 21.6]) iris -= 0.4 * Math.max(0, 1 - Math.abs(t - b) / 0.11);
    if (t > last.verdict + 0.2 && t < T.done + 0.6) iris += 0.42 * smooth(last.verdict + 0.2, last.verdict + 0.6, t) - 0.85 * smooth(T.done, T.done + 0.05, t) * Math.exp(-6 * Math.max(0, t - T.done - 0.05));
    head.iris = clamp(iris);
    return head;
  }
  // beads all over, except where the barrel comes out
  const FRONT = 0.79, ball = Array.from({length: EYEBEADS}, (_, i) => { const z = FRONT - ((1 + FRONT) * (i + 0.5)) / EYEBEADS, q = Math.sqrt(1 - z * z), a = i * 2.39996; return [q * Math.cos(a), q * Math.sin(a), z]; });
  /** Writes x, y, z, size of the checker's balls after `from`. */
  function poseChecker(out, from) {
    const {x, y, z, r, yaw, tilt, up} = head, c = Math.cos(yaw), s = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
    for (let i = 0; i < EYEBEADS; i++) {
      const b = ball[i], k = (from + i) * 4, by = b[1] * ct + b[2] * st, bz = -b[1] * st + b[2] * ct;
      out[k] = x + (b[0] * c + bz * s) * r;
      out[k + 1] = y + by * r;
      out[k + 2] = z + (-b[0] * s + bz * c) * r;
      out[k + 3] = up > 0.02 ? 1.12 : 0;
    }
  }

  // ── the cubes ───────────────────────────────────────────────────────────────────────────────────────────────────
  const A = [0, 0, 0], B = [0, 0, 0];
  /** The way round the checker, u seconds after a cube arrived. A flat, calm ring. at = 0: seen from its middle. */
  function orbit(f, u, out, at = 1) {
    const a = f.phi + 6.4 * u, r = 1.04 + 0.26 * f.r2;
    out[0] = head.x * at + Math.cos(a) * r;
    out[1] = head.y * at - Math.sin(a) * 0.54 + 0.1 * (f.r3 - 0.5) - 0.04; // the ring hangs low in front, so the lens stays free
    out[2] = head.z * at + Math.sin(a) * r;
    return out;
  }
  /**
   * One cube at time t. out: x, y, z, size, turn (radians round f.axis), yaw, flip, tone.
   * tone: 0 a report, 1 thrown away, 2 a real bug, 3 fixed.
   */
  function cubeAt(f, t, swarm, out) {
    out[3] = 0; out[4] = out[5] = out[6] = out[7] = 0;
    if (t < f.at || t > T.home) return out;
    const down = t > T.gather - 0.2 ? clamp((t - T.gather + 0.2 - 0.25 * f.r) / 0.7) ** 2 * 3.2 : 0;
    if (t < f.reach) {
      const x = (t - f.at) / (f.reach - f.at), q = swarm.P[f.phone];
      swarm.onPhone(q, 0.5, 0.55, 0.05, A);
      const nx = q.sy * q.cl, ny = q.sl, nz = q.cy * q.cl, push = 1.5 * x * (1 - x) * (1 - x) * 2.2;
      orbit(f, 0, B);
      const w = x * x * (3 - 2 * x);
      out[0] = mix(A[0], B[0], w) + nx * push;
      out[1] = mix(A[1], B[1], w) + ny * push + 1.1 * 4 * x * (1 - x) * (0.45 + 0.4 * f.r3);
      out[2] = mix(A[2], B[2], w) + nz * push;
      out[3] = spring(t - f.at, 9, 16);
      out[4] = 7 * x;
    } else if (t < f.verdict) {
      orbit(f, t - f.reach, out);
      out[3] = 1;
      out[4] = 7 + 5 * (t - f.reach);
    } else {
      const u = t - f.verdict, spin = 7 + 5 * (f.verdict - f.reach);
      orbit(f, f.verdict - f.reach, A);
      out[3] = 1;
      if (f.real) {
        out[7] = 1 + smooth(0, 0.12, u);
        const x = clamp(u / (f.end - f.verdict)), w = 1 - (1 - x) ** 2.4; // away from the lens at once
        slotAt(f, B);
        out[0] = mix(A[0], B[0], w);
        out[2] = mix(A[2], B[2], w) + 0.75 * Math.sin(Math.PI * x) * (SLOTS[f.slot].z > 0 ? 1 : 0.8);
        out[1] = x < 1 ? mix(A[1], B[1], x ** 2.4) + 0.55 * Math.sin(Math.PI * x) : B[1];
        if (f.last && x < 1) { // it rises over its place, hangs there, and drops
          const up = easeInOut(x / 0.5), top = B[1] + 0.95;
          out[0] = mix(A[0], B[0], up);
          out[2] = mix(A[2], B[2], up) + 0.5 * Math.sin(Math.PI * up);
          out[1] = x < 0.5 ? mix(A[1], top, up) : mix(top, B[1], lastFall((x - 0.5) / 0.5));
        }
        out[4] = spin * (1 - x) ** 1.5;
        const s = t - f.end;
        if (s > 0) {
          out[5] = SLOTS[f.slot].turn;
          out[3] = landed(s);
          out[1] += jump(t - T.done, SLOTS[f.slot].y);
        }
        if (f.fix && t > f.fix) {
          const k = clamp((t - f.fix) / 0.42);
          out[6] = Math.PI * easeInOut(k);
          out[2] += 0.3 * Math.sin(Math.PI * k) * (SLOTS[f.slot].z > 0 ? 1 : -1);
          out[7] = 2 + smooth(0.35, 0.65, k);
        }
      } else {
        out[7] = smooth(0, 0.15, u);
        // a throw, two bounces, and it lies still
        const t1 = 0.62, t2 = 0.4, t3 = 0.24, q = f.rest;
        const far = u < t1 ? 0.74 * (u / t1) : u < t1 + t2 ? 0.74 + 0.19 * ((u - t1) / t2) : 0.93 + 0.07 * clamp((u - t1 - t2) / t3);
        out[0] = mix(A[0], q.x, far);
        out[2] = mix(A[2], q.z, far);
        const p = (x) => 4 * x * (1 - x);
        if (u < t1) { const x = u / t1; out[1] = mix(A[1], q.y, x * x) + 0.75 * p(x) * (0.6 + 0.5 * f.r3); }
        else if (u < t1 + t2) out[1] = q.y + 0.42 * p((u - t1) / t2);
        else out[1] = q.y + 0.13 * p(clamp((u - t1 - t2) / t3));
        const still = clamp(u / (t1 + t2 + t3));
        out[4] = (spin + 4) * (1 - still) ** 1.7;
        out[5] = f.yaw;
      }
    }
    out[1] -= down;
    return out;
  }
  return {home, head, poseHead, poseChecker, cubeAt};
}
