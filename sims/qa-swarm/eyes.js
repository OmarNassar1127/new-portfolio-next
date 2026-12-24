// The eyes: they make a heap of balls a somebody. Black ones for the agents and for the ball they form together, white
// ones for the checker. They look where their owner goes next, and they blink.
import {PHONES, T} from './model.js';
import {AGENT_R} from './swarm.js';

const blink = (t, at) => Math.max(0, 1 - Math.abs(t - at) / 0.07);

export function createEyes(stage, swarm, cubes) {
  const {inks, whites, halos} = stage, E = [0, 0, 0], S = [0, 0, 0, 0, 0, 1, 0, 0];
  const hide = (i) => { for (const k of [i * 2, i * 2 + 1]) { stage.setEye(inks, k, 0, -9, 0, 0, 0, 0, 0, 0); stage.setEye(whites, k, 0, -9, 0, 0, 0, 0, 0, 0); } };
  /** Pair i on a round body with radius r: s is the size of an eye, look pushes them sideways and up. */
  const pair = (i, x, y, z, yaw, lean, r, s, lookX, lookY, open, white) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cl = Math.cos(lean), sl = Math.sin(lean);
    const place = (lx, ly, lz) => { const yy = ly * cl + lz * sl, zz = -ly * sl + lz * cl; E[0] = x + lx * cy + zz * sy; E[1] = y + yy; E[2] = z - lx * sy + zz * cy; };
    for (const k of [-1, 1]) {
      const ex = k * r * 0.34 + lookX * r * 0.26, ey = r * 0.14 + lookY * r * 0.24, ez = Math.sqrt(Math.max(0, r * r * 0.98 - ex * ex - ey * ey));
      const j = i * 2 + (k + 1) / 2;
      place(ex, ey, ez);
      if (white) {
        stage.setEye(whites, j, ...E, s, s * open + 0.001, s * 0.75, yaw, lean);
        place(ex + lookX * s * 0.42, ey + lookY * s * 0.42, ez + s * 0.5);
        stage.setEye(inks, j, ...E, s * 0.56, s * 0.56 * open + 0.001, s * 0.4, yaw, lean);
      } else {
        stage.setEye(inks, j, ...E, s, s * 1.25 * open + 0.001, s * 0.8, yaw, lean);
        place(ex - s * 0.3, ey + s * 0.45, ez + s * 0.6);
        stage.setEye(whites, j, ...E, s * 0.32 * open, s * 0.32 * open, s * 0.25, yaw, lean);
      }
    }
  };
  /** camYaw: where the camera stands. solo: the agent the visitor watches. k: 0 while everybody is still on the way. */
  return (t, camYaw, solo, k) => {
    for (let a = 0; a < PHONES; a++) {
      const own = solo && solo.agent === a;
      if (own) { swarm.agentAt(-1, solo.t, S, solo.taps); S[7] = 1; }
      else swarm.whole(a, t, S);
      if (!S[7] || k < 0.01) { hide(a); halos.setXYZW(a, 0, -9, 0, 0); continue; }
      const n = own ? solo.taps[swarm.lastTap(solo.taps, solo.t) + 1] : swarm.next(a, t > T.home ? t - T.loop : t);
      swarm.onPhone(swarm.P[n.phone], n.u, n.v, 0, E);
      const dx = E[0] - S[0], dy = E[1] - S[1], l = Math.hypot(dx, dy) + 0.12;
      const open = 1 - Math.max(0, 1 - Math.abs((((own ? solo.t : t) * 0.8 + a * 0.37) % 2.6) - 1.3) / 0.06);
      pair(a, S[0], S[1], S[2], S[3], S[4], AGENT_R + 0.044, 0.0225 * k, dx / l, dy / l, open, false);
      halos.setXYZW(a, S[0], S[1], S[2], 0.62 * k);
    }
    const b = swarm.ballState, i = PHONES;
    if (b.on && t < T.home) {
      const open = 1 - Math.max(blink(t, T.ball + 0.1), blink(t, T.gather + 0.25));
      pair(i, b.x, b.y, b.z, camYaw, 0.05, b.r + 0.03, b.r * 0.175 * k, 0, 0, open, false);
      halos.setXYZW(i, b.x, b.y, b.z, b.r * 4.4 * k);
    } else { hide(i); halos.setXYZW(i, 0, -9, 0, 0); }
    const c = cubes.head;
    if (c.up > 0.05) pair(i + 1, c.x, c.y, c.z, c.yaw + camYaw * 0.6, c.tilt + 0.05, c.r + 0.02, 0.14 * k, Math.sin(c.yaw * 2) * 0.6, c.tilt * 2, c.blink, true);
    else hide(i + 1);
  };
}
