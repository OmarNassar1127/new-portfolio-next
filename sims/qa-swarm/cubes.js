// The reports and the checker. Every flagged problem is one cube: it shoots out of a phone, circles the checker, and is
// thrown away (211) or put in its place in the number 90 (90). Pure functions of the story time.
import {FINDINGS, SLOTS, T, TOTAL, countsAt} from './model.js';
import {clamp, dent, easeInOut, mix, rng, smooth, spring, sunflower} from '../shared-cards/util.js';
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
    f.phi = Math.atan2(0.2, 1) + R() * 6.28;
  }
  const slotAt = (f, out) => { const s = SLOTS[f.slot]; out[0] = home.x + s.x * CELL; out[1] = CELL / 2 + s.y * CELL; out[2] = home.z + s.z * CELL; return out; };

  // ── the checker: rides on top of the number it is building ──────────────────────────────────────────────────────
  const head = {x: 0, y: 0, z: 0, r: HEAD, yaw: 0, tilt: 0, up: 0, blink: 1};
  const kicks = FINDINGS.map((f) => f).sort((a, b) => a.verdict - b.verdict);
  function poseHead(t) {
    let built = 0;
    for (let k = -2; k <= 2; k++) built += countsAt(t + k * 0.16).real;
    built /= 5 * TOTAL.real;
    const up = spring(t - T.wave - 1.05, 5, 9), out = clamp((t - T.gather + 0.3) / 0.7) ** 2;
    head.up = up * (1 - out);
    head.y = mix(-0.8, Math.max(1.45, 0.76 + 8 * CELL * Math.min(1, built * 1.04)), up) - out * 4.5 + 0.05 * Math.sin(t * 2.5);
    head.x = home.x;
    head.z = home.z;
    let kx = 0, kz = 0, ky = 0;
    for (const f of kicks) {
      const d = t - f.verdict;
      if (d < 0) break;
      if (d > 0.9) continue;
      const w = dent(d, 7, 16) * (f.real ? 0.05 : 0.085);
      if (f.real) ky -= w;
      else { kx -= w * Math.sign(f.rest.x); ky += w * 0.4; }
    }
    head.x += clamp(kx, -0.12, 0.12);
    head.y += clamp(ky, -0.1, 0.1) + 0.3 * Math.sin(Math.PI * clamp((t - T.done - 0.06) / 0.5)) + 0.16 * Math.sin(Math.PI * clamp((t - T.done - 0.6) / 0.4));
    // at the end it steps behind the number and looks over it
    const hide = smooth(T.done - 1.25, T.done - 0.75, t) * (1 - out);
    head.y -= 0.4 * hide;
    head.z -= 0.8 * hide;
    head.z += kz;
    // it looks at the visitor, then at the first cube, then all around
    const busy = smooth(T.flag, T.flag + 0.5, t) * (1 - smooth(T.flagged + 0.6, T.done, t));
    head.yaw = busy * (0.42 * Math.sin(t * 2.3) + 0.16 * Math.sin(t * 5.7));
    head.tilt = busy * 0.16 * Math.sin(t * 3.1);
    head.blink = 1 - Math.max(...[8.9, 13.1, 16.2, 20.4, 21.6].map((b) => Math.max(0, 1 - Math.abs(t - b) / 0.07)));
    return head;
  }
  const ball = Array.from({length: EYEBEADS}, (_, i) => sunflower(i, EYEBEADS));
  /** Writes x, y, z, size of the checker's balls after `from`. */
  function poseChecker(out, from) {
    const {x, y, z, r, yaw, up} = head, c = Math.cos(yaw), s = Math.sin(yaw);
    for (let i = 0; i < EYEBEADS; i++) {
      const b = ball[i], k = (from + i) * 4;
      out[k] = x + (b[0] * c + b[2] * s) * r;
      out[k + 1] = y + b[1] * r;
      out[k + 2] = z + (-b[0] * s + b[2] * c) * r;
      out[k + 3] = up > 0.02 ? 1.06 : 0;
    }
  }

  // ── the cubes ───────────────────────────────────────────────────────────────────────────────────────────────────
  const A = [0, 0, 0], B = [0, 0, 0];
  const orbit = (f, u, out) => {
    const a = f.phi + 6.4 * u, r = 0.98 + 0.34 * f.r;
    out[0] = head.x + Math.cos(a) * r;
    out[1] = head.y - Math.sin(a) * 0.34 + 0.2 * (f.r2 - 0.5) - 0.04; // the ring hangs low in front, so its eyes stay free
    out[2] = head.z + Math.sin(a) * r;
    return out;
  };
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
        const x = clamp(u / (f.end - f.verdict)), w = easeInOut(x);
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
