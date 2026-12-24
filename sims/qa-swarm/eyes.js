// The eyes of the agents: two small dark beads in the heap of orange ones. They look where their owner goes next and they
// blink. The ball that all agents form together has a pair too. The checker has a lens instead: see lens.js.
import {PHONES, T} from './model.js';
import {AGENT_R} from './swarm.js';

const blink = (t, at) => Math.max(0, 1 - Math.abs(t - at) / 0.07);

export function createEyes(stage, swarm) {
  const {halos} = stage, E = [0, 0, 0], S = [0, 0, 0, 0, 0, 1, 0, 0];
  /** Pair i on a round body with radius r: s is the size of an eye, look pushes them sideways and up. */
  const pair = (i, x, y, z, yaw, lean, r, s, lookX, lookY, open) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cl = Math.cos(lean), sl = Math.sin(lean);
    for (const k of [-1, 1]) {
      const ex = k * r * 0.3 + lookX * r * 0.24, ey = r * 0.13 + lookY * r * 0.2, ez = Math.sqrt(Math.max(0, r * r - ex * ex - ey * ey));
      const yy = ey * cl + ez * sl, zz = -ey * sl + ez * cl;
      stage.setEye(i * 2 + (k + 1) / 2, x + ex * cy + zz * sy, y + yy, z - ex * sy + zz * cy, s, s * open + 0.0005, yaw, lean);
    }
  };
  const hide = (i) => { stage.setEye(i * 2, 0, -9, 0, 0, 0, 0, 0); stage.setEye(i * 2 + 1, 0, -9, 0, 0, 0, 0, 0); halos.setXYZW(i, 0, -9, 0, 0); };
  /** camYaw: where the camera stands. solo: the agent the visitor watches. k: 0 while everybody is still on the way. */
  return (t, camYaw, solo, k) => {
    for (let a = 0; a < PHONES; a++) {
      const own = solo && solo.agent === a;
      if (own) { swarm.agentAt(-1, solo.t, S, solo.taps); S[7] = 1; }
      else swarm.whole(a, t, S);
      if (!S[7] || k < 0.01) { hide(a); continue; }
      const n = own ? solo.taps[swarm.lastTap(solo.taps, solo.t) + 1] : swarm.next(a, t > T.home ? t - T.loop : t);
      swarm.onPhone(swarm.P[n.phone], n.u, n.v, 0, E);
      const dx = E[0] - S[0], dy = E[1] - S[1], l = Math.hypot(dx, dy) + 0.12;
      const open = 1 - Math.max(0, 1 - Math.abs((((own ? solo.t : t) * 0.8 + a * 0.37) % 2.6) - 1.3) / 0.06);
      pair(a, S[0], S[1], S[2], S[3], S[4], AGENT_R + 0.036, 0.0172 * k, dx / l, dy / l, open);
      halos.setXYZW(a, S[0], S[1], S[2], 0.62 * k);
    }
    const b = swarm.ballState, i = PHONES;
    if (b.on && t < T.home) {
      pair(i, b.x, b.y, b.z, camYaw, 0.05, b.r + 0.028, Math.max(0.0172, b.r * 0.115) * k, 0, 0, 1 - Math.max(blink(t, T.ball + 0.1), blink(t, T.gather + 0.25)));
      halos.setXYZW(i, b.x, b.y, b.z, b.r * 4.4 * k);
    } else hide(i);
  };
}
