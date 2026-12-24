// What the visitor does: asks a question of his own, or picks one out of the rain, and goes along with it. The film stays
// the same film; only his message leaves from the button, comes up first, and the camera stays with it until it is done.
import * as THREE from 'three';
import {easeInOut, mix, smooth} from '../shared-cards/util.js';
import {T} from './model.js';
import {FIELDS, SEND, STAY} from './story.js';
import {CARS, DESK, PLATE, TURN, place} from './town.js';

// what the button sends, one after the other: every time something else happens
const TURNS = ['Is there a car free/this weekend?', 'Can I get a/bigger car?', 'I left my bag/in the car', 'What is this/invoice for?', 'Why can\'t I end/my trip?', 'One extra day/please', 'Can I talk to/a human?', 'Trip won\'t end,/what now?', 'Where can I/charge?', 'Is mijn factuur/betaald?', 'Mag de hond mee?'];
const DONE = {
  extend: 'It checked the car, then changed the booking.', to: 'The booking moves to the other car.', free: 'It looked, and found a car that is free.', door: 'It found the reason: a door was open.', zone: 'It found the reason: outside the zone.', post: 'It shows where you can charge.', bay: 'It shows where you can park.', invoice: 'It opened the right invoice.', read: 'Answered. Nobody had to pick up a phone.', person: 'This one needs a person. The email is ready.',
};

export function createGuest({list}, story, narrow) {
  const was = list.map((m) => ({go: m.go, land: m.land, queue: m.queue})), desk = place(DESK.x, DESK.z), q = new THREE.Quaternion(), o = new THREE.Vector3(), d = new THREE.Vector3();
  const hide = new Float32Array(list.length);
  let mine = null, next = 0;
  const back = () => { list.forEach((m, i) => Object.assign(m, was[i], {sent: false, from: [0, 1, 6], near: 1})); mine = null; };
  /** m comes up first among its kind; the one that was first takes its place. */
  function choose(m, sent) {
    back();
    if (m.i) { const first = list.filter((x) => x.i && x.solved === m.solved).reduce((a, b) => (b.land < a.land ? b : a)); [m.land, first.land, m.go, first.go, m.queue, first.queue] = [first.land, m.land, first.go, m.go, first.queue, m.queue]; }
    m.sent = sent; mine = m;
  }
  return {
    get mine() { return mine; },
    back,
    /** The next message of the button. */
    send() { const text = TURNS[next++ % TURNS.length]; choose(list.find((m) => m.q === text), true); },
    pick: (m, sent) => choose(m, sent),
    /** How long the camera stays with it. */
    get until() { return mine ? mine.land + STAY + (mine.goal.solved ? 0.9 : 0) : 0; },
    /** Where the camera stands at t: in front of the message, then in front of what it does. */
    camera(t, at) {
      const [x, y, z] = story.hangs(mine, t, [0, 0, 0]), g = mine.goal, k = easeInOut((t - mine.go + 0.1) / (mine.land - mine.go + 0.5)), a = -0.2 + 0.3 * smooth(SEND, T.flipped, t);
      const up = narrow ? [1.35, 1.72] : [2.7, 1.26];
      let to;
      if (!mine.solved) { // along with the card, all the way to the table
        const j = mine.i * FIELDS, e = easeInOut((t - mine.land + 1.3) / 1.5), near = easeInOut((t - mine.go) / 0.9), end = [desk[0] - 0.12, 0.6, desk[1] + 0.05, 0.02, 0.24, ...(narrow ? [1.35, 1.72] : [2.3, 1.1])];
        return [mix(mix(x, at[j], near), end[0], e), mix(mix(y - 0.07, at[j + 1] - 0.05, near), end[1], e), mix(mix(z, at[j + 2], near), end[2], e), mix(a, end[3], e), mix(0.09, end[4], e), mix(up[0], end[5], e), mix(up[1], end[6], e)];
      }
      else if (g.yaw !== undefined) to = [g.x, g.y - (g.what === 'invoice' ? 0.24 : 0), g.z, g.yaw * 0.72, 0.14, ...(narrow ? [1.2, 1.55] : [2.1, 1.0])];
      else if (g.what === 'to') to = [g.x - 0.16, 0.32, g.z - 0.1, -0.05, 0.42, ...(narrow ? [1.45, 1.85] : [2.4, 1.15])]; // both cars
      else if (g.what === 'post') to = [g.x, 0.5, g.z, -0.1, 0.26, ...(narrow ? [1.2, 1.5] : [2.1, 1.12])];
      else if (g.stem) to = [g.x + (g.dx ?? 0) * 0.5, 0.36, g.z + (g.dz ?? 0) * 0.5, g.what === 'door' ? 0.35 : -0.1, 0.36, ...(narrow ? [1.25, 1.6] : [2.2, 1.05])];
      else to = [g.x - 0.06, 0.24, g.z - 0.02, -0.3, 0.52, ...(narrow ? [1.1, 1.4] : [1.9, 0.92])];
      const from = [x, y - 0.07, z, a, 0.09, ...up];
      return from.map((v, i) => (i > 4 ? Math.exp(mix(Math.log(v), Math.log(to[i]), k)) : mix(v, to[i], k)));
    },
    caption(t) {
      if (t > mine.flip + 0.35) return DONE[mine.goal.what];
      if (t > T.dots) return 'The agent is typing.';
      if (t > T.stop) return 'The rain stops. The agent reads them all.';
      return mine.sent ? 'There goes your question.' : 'You follow this one.';
    },
    /** Makes room: a message between the camera and the visitor's one shrinks away, and comes back later. */
    clear(at, camera, on, dt) {
      if (!mine) { hide.fill(0); return; }
      const j = mine.i * FIELDS, c = camera.position;
      d.set(at[j] - c.x, at[j + 1] - c.y, at[j + 2] - c.z);
      const far = d.length(); d.divideScalar(far);
      for (let i = 0; i < list.length; i++) {
        const p = i * FIELDS, x = at[p] - c.x, y = at[p + 1] - c.y, z = at[p + 2] - c.z, s = x * d.x + y * d.y + z * d.z;
        const aside = Math.hypot(x - d.x * s, y - d.y * s, z - d.z * s) / Math.max(0.3, s), want = on && i !== mine.i && s < far + 0.35 && s > 0 && (aside < 0.27 || s < far * 0.45) ? 1 : 0;
        hide[i] += (want - hide[i]) * Math.min(1, dt * 9);
        if (Math.abs(want - hide[i]) < 0.03) hide[i] = want;
        at[p + 14] *= 1 - hide[i]; at[p + 13] *= 1 - hide[i];
      }
    },
    /** The message under a line of sight, or null. */
    messageAt({origin, direction}, at, slack) {
      let hit = null, best = 1e9;
      for (const m of list) {
        const p = m.i * FIELDS, s = at[p + 14];
        if (s < 0.3) continue;
        q.set(-at[p + 3], -at[p + 4], -at[p + 5], at[p + 6]);
        o.set(origin.x - at[p], origin.y - at[p + 1], origin.z - at[p + 2]).applyQuaternion(q); d.copy(direction).applyQuaternion(q);
        const k = -o.z / d.z, x = o.x + d.x * k, y = o.y + d.y * k;
        if (k > 0 && k < best && Math.abs(x) < at[p + 7] * s + slack && Math.abs(y) < at[p + 8] * s + slack) { best = k; hit = m; }
      }
      return hit;
    },
    /** The message that belongs to the car under a line of sight, or null. */
    carAt({origin, direction}, slack) {
      let hit = null, best = 1e9;
      for (const c of CARS) { const [x, z] = place(c.x, c.z); o.set(x - origin.x, PLATE.h + 0.1 - origin.y, z - origin.z); const k = o.dot(direction); if (k > 0 && k < best && o.addScaledVector(direction, -k).length() < 0.2 + slack * k) { best = k; hit = c; } }
      return hit && list.find((m) => m.goal.car === hit.i);
    },
    turn: TURN,
  };
}
