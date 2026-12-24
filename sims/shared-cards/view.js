// The camera: it follows the keys of the film, and the visitor can turn it. Each key names what must fit in the picture,
// so a phone and a laptop see the same thing and only stand at another distance.
import * as THREE from 'three';
import {clamp, easeInOut, mix, smooth} from './util.js';

const TRAVEL = 1.15; // seconds to get somewhere else after cut()

/** How far to stand to fit w by h. */
export const distance = (w, h, aspect, fov) => { const k = 2 * Math.tan((fov * Math.PI) / 360); return Math.max(h / k, w / (k * aspect)); };

/**
 * keys: [[t, x, y, z looked at, angle round, angle up, width, height], ...] in the order of time; the last flows into
 * the first of the next loop. Width and height are blended as a ratio, so a pull-back speeds up as it goes.
 */
export function createView(studio, {keys, loop}) {
  const n = keys.length, cam = new Float32Array(7), goal = new Float32Array(7), from = new Float32Array(7), c = studio.camera;
  const hand = {down: false, turn: 0, tip: 0, speed: 0, rest: 9}, ray = new THREE.Ray();
  let moved = TRAVEL, dist = 1;
  const key = (i) => { const k = [...keys[((i % n) + n) % n]]; k[0] += Math.floor(i / n) * loop; k[6] = Math.log(k[6]); k[7] = Math.log(k[7]); return k; };
  const slope = (a, b, j) => (b[j] - a[j]) / (b[0] - a[0]);
  function follow(t, out) {
    let i = 0;
    while (i < n && keys[i][0] <= t) i++;
    const [a, b, d, e] = [key(i - 2), key(i - 1), key(i), key(i + 1)], h = d[0] - b[0], x = clamp((t - b[0]) / h), x2 = x * x, x3 = x2 * x;
    for (let j = 1; j < 8; j++) out[j - 1] = (2 * x3 - 3 * x2 + 1) * b[j] + (x3 - 2 * x2 + x) * h * slope(a, d, j) * 0.8 + (3 * x2 - 2 * x3) * d[j] + (x3 - x2) * h * slope(b, e, j) * 0.8;
    out[5] = Math.exp(out[5]);
    out[6] = Math.exp(out[6]);
  }
  return {
    /** Puts the camera where the film wants it at t, or at `there` ([x, y, z, round, up, w, h]). jolt: a shake in world units. */
    place(t, there = null, jolt = 0) {
      if (there) goal.set(there); else follow(t, goal);
      const k = easeInOut(moved / TRAVEL);
      if (k >= 1) cam.set(goal);
      else {
        let da = goal[3] - from[3];
        da -= Math.round(da / (2 * Math.PI)) * 2 * Math.PI;
        for (let i = 0; i < 7; i++) cam[i] = i > 4 ? Math.exp(mix(Math.log(from[i]), Math.log(goal[i]), k)) : i === 3 ? from[3] + da * k : mix(from[i], goal[i], k);
      }
      // turned to the side, the camera climbs and steps back, so it looks over things instead of into them
      const side = Math.sin(clamp(Math.abs(Math.atan2(Math.sin(hand.turn), Math.cos(hand.turn))), 0, Math.PI / 2)) ** 2 * smooth(1.5, 3.4, cam[6]);
      const az = cam[3] + hand.turn, el = clamp(cam[4] + hand.tip + side * 0.3, 0.03, 1.25), y = cam[1] + jolt;
      dist = distance(cam[5], cam[6], c.aspect, c.fov) * (1 + 0.45 * side);
      c.position.set(cam[0] + dist * Math.cos(el) * Math.sin(az), Math.max(0.12, y + dist * Math.sin(el)), cam[2] + dist * Math.cos(el) * Math.cos(az));
      c.lookAt(cam[0], y, cam[2]);
      c.updateMatrixWorld();
    },
    /** From here the camera travels to its new place instead of jumping. */
    cut() { from.set(cam); moved = 0; },
    settle() { moved = TRAVEL; },
    /** Call once per frame: the turn runs on after a drag, and comes home when nobody touches it. */
    play(dt) {
      moved += dt;
      if (hand.down) return;
      hand.turn += hand.speed * dt;
      hand.speed *= Math.exp(-3.2 * dt);
      hand.rest += dt;
      if (hand.rest < 1.6) return;
      const home = Math.round(hand.turn / (2 * Math.PI)) * 2 * Math.PI, k = Math.min(1, dt * 1.6 * clamp(hand.rest - 1.6));
      hand.turn += (home - hand.turn) * k;
      hand.tip -= hand.tip * k;
    },
    grab() { hand.down = true; hand.speed = 0; },
    /** dx, dy: shares of the picture's width and height. */
    drag(dx, dy, dt) { hand.turn -= dx * 2.8; hand.tip = clamp(hand.tip + dy * 1.6, -0.3, 0.8); hand.speed = mix(hand.speed, (-dx * 2.8) / Math.max(0.008, dt), 0.4); },
    release() { hand.down = false; hand.rest = 0; hand.speed = clamp(hand.speed, -5, 5); },
    /** The line of sight through a point of the picture (0 to 1). */
    ray(px, py) { ray.origin.copy(c.position); ray.direction.set(px * 2 - 1, 1 - py * 2, 0.5).unproject(c).sub(c.position).normalize(); return ray; },
    get now() { return cam; },
    get distance() { return dist; },
    get azimuth() { return cam[3] + hand.turn; },
    get held() { return hand.down; },
  };
}
