// What the visitor does to the paper: a hand through the storm is wind. It pushes the sheets it passes, they run against the
// glass, flatten there and come back. While the storm stands still they only shiver, like in jelly. Laid over the film.
import * as THREE from 'three';
import {clamp, smooth} from '../shared-cards/util.js';

/** n sheets in the glass room. inside(pose) keeps a sheet within it. hit(x, y, z) is called when one slams against the glass. */
export function createWind(n, room, inside, hit) {
  const off = new Float32Array(n * 3), vel = new Float32Array(n * 3), spin = new Float32Array(n * 2), wall = new Float32Array(n), last = new Float32Array(n * 3);
  const X = room.x - 0.035, Z = room.z - 0.035;
  const right = new THREE.Vector3(), up = new THREE.Vector3(), q = new THREE.Quaternion(), r = new THREE.Quaternion(), axis = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), face = new THREE.Quaternion();
  let awake = false, quiet = 0;
  /** Runs f(i, how near, away from the ray x, y, z) for the sheets near a line of sight. */
  const near = (ray, reach, f) => {
    const {origin: o, direction: d} = ray;
    for (let i = 0; i < n; i++) {
      const j = i * 3, x = last[j] - o.x, y = last[j + 1] - o.y, z = last[j + 2] - o.z, s = x * d.x + y * d.y + z * d.z;
      const ex = x - d.x * s, ey = y - d.y * s, ez = z - d.z * s, r2 = ex * ex + ey * ey + ez * ez;
      if (r2 < reach * reach * 5) f(i, Math.exp(-r2 / (reach * reach)), ex, ey, ez, Math.sqrt(r2) + 0.05);
    }
    awake = true; quiet = 0;
  };
  return {
    /** dx, dy: how far the hand moved, in the world, at the depth of the paper. */
    blow(camera, ray, dx, dy, power) {
      camera.matrixWorld.extractBasis(right, up, axis);
      near(ray, 0.72, (i, k, ex, ey, ez) => {
        const j = i * 3, g = 6.8 * power * k * (0.6 + 0.8 * ((i * 0.618) % 1)), side = Math.hypot(dx, dy) * 0.45 * power * k;
        vel[j] += (right.x * dx + up.x * dy) * g + ex * side * 6; vel[j + 1] += (right.y * dx + up.y * dy) * g + ey * side * 6 + side; vel[j + 2] += (right.z * dx + up.z * dy) * g + ez * side * 6;
        spin[i * 2 + 1] += (dx - dy) * g * (i % 2 ? 1.5 : -1.5);
      });
    },
    /** A tap: everything near the line of sight is blown away from it. */
    burst(ray) {
      near(ray, 0.95, (i, k, ex, ey, ez, l) => { const j = i * 3, g = (8.5 * k) / l; vel[j] += ex * g + ray.direction.x * 2.4 * k; vel[j + 1] += ey * g + 1.2 * k; vel[j + 2] += ez * g + ray.direction.z * 2.4 * k; spin[i * 2 + 1] += (i % 2 ? 9 : -9) * k; });
    },
    /** hold(i): how stiffly sheet i is held at its place in the film: [spring, brake]. */
    step(dt, hold) {
      if (!awake) return;
      let move = 0;
      for (let i = 0; i < n; i++) {
        const [k, c] = hold(i), j = i * 3;
        for (let a = 0; a < 3; a++) { const v = (vel[j + a] = clamp((vel[j + a] - off[j + a] * k * dt) * Math.exp(-c * dt), -11, 11)); off[j + a] += v * dt; move += Math.abs(v) + Math.abs(off[j + a]); }
        const s = i * 2; spin[s + 1] = clamp((spin[s + 1] - spin[s] * k * 1.3 * dt) * Math.exp(-c * 0.8 * dt), -14, 14); spin[s] += spin[s + 1] * dt;
        move += Math.abs(spin[s]) + Math.abs(spin[s + 1]) * 0.1;
      }
      quiet = move < 0.02 * n ? quiet + dt : 0;
      if (quiet > 0.5) this.still();
    },
    still() { off.fill(0); vel.fill(0); spin.fill(0); wall.fill(0); awake = false; },
    /** Puts sheet i, at pose o, where the wind has blown it. low: it cannot go under this height. */
    move(i, o, low) {
      const j = i * 3;
      if (awake) {
        const x = o[0] + off[j], y = o[1] + off[j + 1], z = o[2] + off[j + 2];
        if (spin[i * 2]) { axis.set(Math.sin(i * 2.4), Math.cos(i * 1.7), Math.cos(i * 2.4)).normalize(); q.fromArray(o, 3).multiply(r.setFromAxisAngle(axis, clamp(spin[i * 2], -5, 5))).toArray(o, 3); o[7] += clamp(vel[j] * 0.35, -2, 2); }
        o[0] = clamp(x, -X, X); o[1] = Math.max(y, low); o[2] = clamp(z, -Z, Z);
        const px = Math.abs(x) - X + 0.16, pz = Math.abs(z) - Z + 0.16, w = clamp(Math.max(px, pz) / 0.16);
        if (w > 0) { // flat against the glass, front or back, whichever is nearer
          face.setFromAxisAngle(Y, px > pz ? (x > 0 ? Math.PI / 2 : -Math.PI / 2) : z > 0 ? 0 : Math.PI).multiply(r.setFromAxisAngle(axis.set(0, 0, 1), Math.sin(i * 3.1) * 0.7));
          q.fromArray(o, 3).slerp(face, smooth(0, 1, w)).toArray(o, 3);
          o[7] *= 1 - 0.93 * w; o[9] *= 1 - 0.7 * w;
          if (px > 0.16 && vel[j] * x > 0) vel[j] *= -0.12;
          if (pz > 0.16 && vel[j + 2] * z > 0) vel[j + 2] *= -0.12;
        }
        inside(o);
        if (w > 0) { const l = 0.012 * ((i * 0.618) % 1); o[0] -= Math.sign(x) * l * (px > pz ? 1 : 0); o[2] -= Math.sign(z) * l * (px > pz ? 0 : 1); }
        if (w > 0.95 && wall[i] < 0.5 && i % 3 === 0) hit(o[0], o[1], o[2]);
        wall[i] = w;
      }
      last[j] = o[0]; last[j + 1] = o[1]; last[j + 2] = o[2];
    },
    get awake() { return awake; },
  };
}
