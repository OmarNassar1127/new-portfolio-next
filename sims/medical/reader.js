// Opening the finished file: the cover falls to the left, forty sheets riffle over, and every tap turns one more. Closing
// runs the same way back. It also holds the pile under the hand: pull it crooked and the number falls apart, let go and it
// springs straight.
import * as THREE from 'three';
import {clamp, easeInOut, mix} from '../shared-cards/util.js';
import {COVER, FLAT, PILE, RIGHT, TABLE, W} from './model.js';

const FIRST = 41; // so many sheets riffle over at once
const {PI, sin, cos, exp} = Math;

export function createReader() {
  const turn = new Float32Array(RIGHT), from = new Float32Array(RIGHT), goal = new Float32Array(RIGHT), start = new Float32Array(RIGHT), dur = new Float32Array(RIGHT).fill(0.5); // per sheet, counted from the top
  const slip = new Float32Array(RIGHT), fast = new Float32Array(RIGHT), want = new Float32Array(RIGHT);
  let clock = 0, open = false, leaving = false, turned = 0, grabbed = -1, k = 0, hasty = false;
  const q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  const send = (j, to, at, time) => { from[j] = turn[j]; goal[j] = to; start[j] = at; dur[j] = time; };
  return {
    get open() { return open; },
    /** 0 closed, 1 open: how far the scanner and the camera have made room. */
    get k() { return easeInOut(k); },
    get cover() { return !open ? 0 : easeInOut((leaving ? 1 : clamp((clock - 0.45) / 0.75)) * (leaving ? 1 - clamp((clock - start[0] - 0.3) / 0.5) : 1)); },
    get turned() { return turned; },
    enter() { if (open) return; open = true; leaving = false; clock = 0; turned = FIRST; for (let j = 0; j < RIGHT; j++) { turn[j] = 0; if (j < FIRST) send(j, 1, 1.35 + 0.9 * (j / FIRST) ** 0.8, 0.55); else send(j, 0, 0, 0.5); } },
    next() { if (!open || leaving || clock < 2.6 || turned >= RIGHT - 1) return; send(turned++, 1, clock, 0.75); },
    previous() { if (!open || leaving || clock < 2.6 || turned <= 1) return; send(--turned, 0, clock, 0.75); },
    leave() { if (!open || leaving) return; if (clock < 1.4) { hasty = true; return; } hasty = false; leaving = true; for (let j = 0; j < RIGHT; j++) send(j, 0, j < turned ? clock + 0.5 * (1 - j / turned) : clock, turn[j] > 0 ? 0.4 : 0.01); },
    step(dt) {
      clock += dt;
      for (let i = 0; i < RIGHT; i++) {
        const held = grabbed >= 0, a = (want[i] - slip[i]) * (held ? 420 : 300) - fast[i] * (held ? 34 : 13);
        fast[i] += a * dt; slip[i] += fast[i] * dt;
      }
      if (!open) { k = Math.max(0, k - dt / 0.9); return; }
      if (hasty) this.leave();
      let busy = false;
      for (let j = 0; j < RIGHT; j++) { const u = clamp((clock - start[j]) / dur[j]); turn[j] = mix(from[j], goal[j], easeInOut(u)); if (u < 1) busy = true; }
      if (leaving && !busy && clock > start[0] + 0.85) open = leaving = false;
      k = clamp(k + (leaving && clock > start[0] + 0.3 ? -dt : leaving ? 0 : dt) / 0.9);
    },
    reset() { open = leaving = false; k = 0; turn.fill(0); slip.fill(0); fast.fill(0); want.fill(0); grabbed = -1; },
    // ── the hand on the pile ──
    grab(leaf) { grabbed = leaf; },
    pull(dx) { for (let i = 0; i < RIGHT; i++) want[i] = clamp(want[i] + dx * exp(-(((i - grabbed) / 15) ** 2)), -0.17, 0.17); },
    drop() { grabbed = -1; want.fill(0); },
    get held() { return grabbed >= 0; },
    slip: (leaf) => slip[leaf],
    /** How far sheet `leaf` (from the bottom) has turned: 0 on the right, 1 on the left. */
    turnOf: (leaf) => turn[RIGHT - 1 - leaf],
    /** Pose of a sheet that is turning. spine: x of the back of the file. thick: one sheet. */
    turning(leaf, spine, thick, out) {
      const x = turn[RIGHT - 1 - leaf], a = x * PI, bend = -2.6 * sin(a) * (1 - 0.35 * x), e = -W / 2, s = Math.abs(bend) < 0.01 ? e : sin(bend * e) / bend, c = Math.abs(bend) < 0.01 ? 0 : (1 - cos(bend * e)) / bend;
      const y = mix(PILE + (leaf + 1) * thick + 0.0008, PILE + (RIGHT - leaf) * thick + 0.0008, x), dx = cos(a), dy = sin(a);
      out[0] = spine - (dx * s - dy * c); out[1] = y - (dy * s + dx * c); out[2] = 0;
      q.setFromAxisAngle(Z, a).multiply(FLAT).toArray(out, 3);
      out[7] = bend; out[8] = 0; out[9] = 0; out[10] = 0;
      return out;
    },
    /** Where the cover is: [x, y, angle]. top: where it lies when the file is closed. */
    coverAt(spine, top) { const c = this.cover, a = c * PI; return [spine + cos(a) * W / 2, mix(top - COVER / 2, TABLE + COVER / 2, c) + sin(a) * W / 2, a]; },
  };
}
