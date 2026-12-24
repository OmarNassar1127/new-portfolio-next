// The swarm: 72 agents, 1,270 balls (one per logged step). Pure functions of the story time t.
// An agent is a little cluster of 17 or 18 balls that follow its path with a small delay each. At rest they sit
// together as one creature; in a jump they string out behind it. Nothing is keyframed for that.
import {BEADS, PERSONAS, PHONES, T, personaOf} from './model.js';
import {FLOWS} from './app.js';
import {clamp, dent, easeInOut, mix, rng, smooth, spring, sunflower} from '../shared-cards/util.js';

export const PHONE = {w: 0.5, h: 1.02, d: 0.055, sw: 0.462, sh: 0.982, lean: 0.24};
const DOWN = -1.35; // a phone below the floor
export const AGENT_R = 0.078, BEAD_R = 0.037, BALL_R = 0.47;
const LAG = 0.15; // seconds between the first and the last ball of an agent
export const O = [0, 2.75, -0.5]; // where the ball hangs

export function createSwarm(phones) {
  const R = rng(72);
  const pick = (a) => a[Math.floor(R() * a.length)];

  // ── who is where: agents swap phones in pairs, so every phone stays in use ──────────────────────────────────────
  const at = [...Array(PHONES).keys()]; // agent -> phone
  const lands = at.map((a) => (a === 0 ? T.burst + 1.05 : T.burst + 0.85 + phones[a].near * 0.75 + R() * 0.4));
  const stays = at.map((p, a) => [{phone: p, from: Math.min(T.landed, lands[a])}]);
  const free = lands.map((t) => t + 0.4);
  const between = (p, q) => Math.hypot(phones[p].x - phones[q].x, phones[p].z - phones[q].z);
  const spread = Math.max(...phones.map((p) => Math.abs(p.a)));
  const waveAt = (p) => T.wave + ((p.a + spread) / (2 * spread)) * 1.15; // when the wave lifts this phone
  const swap = (a, b, when) => {
    const fly = 0.6 + 0.1 * between(at[a], at[b]);
    for (const [who, to] of [[a, at[b]], [b, at[a]]]) {
      const go = when(who);
      stays[who].at(-1).to = go;
      stays[who].push({phone: to, from: go + fly, fly});
      free[who] = go + fly + 0.9 + R() * 1.5;
    }
    [at[a], at[b]] = [at[b], at[a]];
  };
  const mates = (a, t) => at.map((_, b) => b).filter((b) => b !== a && b !== 0 && personaOf(at[b]) === personaOf(at[a]) && free[b] <= t).sort((x, y) => between(at[a], at[x]) - between(at[a], at[y]));
  // the wave throws everybody in the air at once
  const thrown = new Set([0]);
  for (let a = 1; a < PHONES; a++) if (!thrown.has(a)) {
    const b = mates(a, 99).find((b) => !thrown.has(b));
    if (b === undefined) continue;
    thrown.add(a).add(b);
    swap(a, b, (who) => waveAt(phones[at[who]]) + 0.25 + R() * 0.08);
  }
  // after that mostly a hop to a neighbour, now and then all the way across
  for (let t = T.wave + 1.6; t < T.leave - 1.1; t += 0.045) {
    const a = 1 + Math.floor(R() * (PHONES - 1));
    if (free[a] > t) continue;
    const m = mates(a, t);
    if (m.length) swap(a, R() < 0.35 ? pick(m) : m[0], () => t + R() * 0.12);
  }
  const leaves = at.map((p) => T.leave + (1 - phones[p].near) * 0.25 + R() * 0.35);
  stays.forEach((s, a) => (s.at(-1).to = leaves[a]));

  // ── what they press: every landing is a tap, and every tap moves the app one screen on ──────────────────────────
  const taps = phones.map(() => []); // per phone: {t, u, v, a, b, hit}
  const state = phones.map((_, p) => (p === 0 ? 0 : Math.floor(R() * FLOWS[personaOf(p)].length)));
  const press = (p, t, hit, next) => {
    const flow = FLOWS[personaOf(p)], here = flow[state[p]];
    state[p] = next ?? (state[p] + 1) % flow.length;
    const tap = {t, u: here.tap[0], v: here.tap[1], a: here.cell, b: flow[state[p]].cell, hit};
    taps[p].push(tap);
    return tap;
  };
  // the opening: the careful customer buys a lamp on phone 0
  const intro = [[T.home - T.loop, 1.6, 0], [0.95, 0.5], [1.85, 0.5], [2.7, 0.5], [3.4, 0.7]].map(([t, hit, next]) => press(0, t, hit, next));
  const path = stays.map(() => []); // per agent: landings {t, phone, u, v, fly}
  for (const k of intro) path[0].push({t: k.t, phone: 0, u: k.u, v: k.v, fly: 0.36});
  const order = stays.flatMap((list, a) => list.map((s) => ({...s, a}))).sort((x, y) => x.from - y.from);
  for (const s of order) {
    let fly = s.fly ?? 0.5;
    for (let t = s.from, hit = 1; t < s.to - 0.22; t += 0.5 + R() * 0.45, hit = 0.42) {
      const k = press(s.phone, t, hit);
      path[s.a].push({t, phone: s.phone, u: k.u, v: k.v, fly});
      fly = 0.3;
    }
  }
  path.forEach((p) => p.sort((x, y) => x.t - y.t));
  { // and home again: the last landing of the loop is the first of the next one
    state[0] = FLOWS[0].length - 1;
    const k = press(0, T.home, 1.6, 0);
    k.u = intro[0].u; k.v = intro[0].v;
    taps[0].sort((x, y) => x.t - y.t);
  }

  // ── the phones ──────────────────────────────────────────────────────────────────────────────────────────────────
  const P = phones.map((p) => ({x: p.x, z: p.z, y: 0, yaw: p.yaw, cy: Math.cos(p.yaw), sy: Math.sin(p.yaw), lean: 0, cl: 1, sl: 0, up: 0, tap: null, next: 0}));
  const lastTap = (list, t) => { let lo = 0, hi = list.length; while (lo < hi) { const m = (lo + hi) >> 1; list[m].t <= t ? (lo = m + 1) : (hi = m); } return lo - 1; };
  /**
   * keep: the phones are up already (the visitor sent the swarm again), so they do not sink first.
   * solo: the phone the visitor dived into, with its own taps on its own clock.
   */
  function posePhones(t, keep, lift, solo) {
    phones.forEach((p, i) => {
      const q = P[i];
      let up = i === 0 ? 1 : spring(t - T.rise - p.near * 0.95, 5.5, 10);
      if (keep && t < T.landed) up = 1;
      const out = i === 0 ? 0 : clamp((t - T.gather + 0.55 - (1 - p.near) * 0.55) / 0.65) ** 2;
      let y = mix(DOWN, p.top, up);
      // a wave through the crowd, once from the left and at the end from the middle
      const w = (t - waveAt(p)) / 0.75;
      if (w > 0 && w < 1) y += 0.55 * Math.sin(Math.PI * w) ** 2;
      const e = (t - T.done - 0.05 - p.dist * 0.085) / 0.7;
      if (e > 0 && e < 1) y += 0.42 * Math.sin(Math.PI * e) ** 2;
      let rock = 0, dip = 0;
      const mine = solo && solo.phone === i, list = mine ? solo.taps : taps[i], now = mine ? solo.t : t;
      const n = lastTap(list, now);
      for (let k = n; k >= Math.max(0, n - 1); k--) {
        const d = dent(now - list[k].t) * list[k].hit;
        dip += d;
        rock += d;
      }
      q.tap = list[n] ?? null;
      q.now = now;
      q.y = mix(y, DOWN, out) - 0.11 * dip + (lift[i] || 0);
      q.up = up * (1 - out);
      q.lean = PHONE.lean + 0.13 * rock;
      q.cl = Math.cos(q.lean);
      q.sl = Math.sin(q.lean);
    });
  }
  /** A place on a phone, in the world: u and v across the screen, h away from the glass. */
  function onPhone(q, u, v, h, out) {
    const x = (u - 0.5) * PHONE.sw, y = PHONE.h / 2 + (v - 0.5) * PHONE.sh, z = PHONE.d / 2 + h;
    const yy = y * q.cl + z * q.sl, zz = -y * q.sl + z * q.cl; // leaning back
    out[0] = q.x + x * q.cy + zz * q.sy;
    out[1] = q.y + yy;
    out[2] = q.z - x * q.sy + zz * q.cy;
    return out;
  }

  // ── one agent on its path ───────────────────────────────────────────────────────────────────────────────────────
  const A = [0, 0, 0], B = [0, 0, 0];
  const REST = AGENT_R * 0.86;
  /** out: x, y, z, yaw, lean, squash, speed */
  function agentAt(a, t, out, list = path[a]) {
    const k = Math.max(0, lastTap(list, t)), l = list[k], q = P[l.phone];
    const n = list[k + 1];
    let x = 0;
    if (n && !(a === 0 && l.t < T.leap && n.t > T.leap)) x = clamp((t - (n.t - n.fly)) / n.fly);
    out[3] = q.yaw; out[4] = q.lean; out[6] = 0;
    const since = t - l.t, crouch = n && x === 0 ? smooth(0.13, 0, n.t - n.fly - t) : 0;
    out[5] = 1 - 0.42 * Math.exp(-9 * Math.max(0, since)) * Math.cos(21 * since) * (since > 0 ? 1 : 0) - 0.3 * crouch;
    onPhone(q, l.u, l.v, REST * out[5], out);
    if (x > 0) {
      const q2 = P[n.phone];
      onPhone(q2, n.u, n.v, REST, B);
      const arc = 4 * x * (1 - x);
      out[6] = 1;
      out[5] = 1;
      if (n.phone === l.phone) {
        const h = 0.17 + 0.1 * Math.abs(n.v - l.v);
        const nx = q.sy * q.cl, ny = q.sl, nz = q.cy * q.cl;
        for (let c = 0; c < 3; c++) out[c] = mix(out[c], B[c], x) + arc * h * [nx, ny, nz][c];
        out[6] = 0.35;
      } else {
        const far = Math.hypot(B[0] - out[0], B[2] - out[2]);
        out[0] = mix(out[0], B[0], x);
        out[2] = mix(out[2], B[2], x) + arc * 0.35;
        out[1] = mix(out[1], B[1], x) + arc * (0.55 + 0.27 * far);
        out[3] = mix(q.yaw, q2.yaw, x);
        out[4] = mix(q.lean, q2.lean, x) + x * Math.PI * 2 * (far > 1.5 ? 1 : 0);
      }
    }
    return out;
  }

  // ── every ball ──────────────────────────────────────────────────────────────────────────────────────────────────
  const beads = [], first = []; // first: where the balls of each agent begin
  for (let a = 0; a < PHONES; a++) {
    const n = Math.floor(BEADS / PHONES) + (a < BEADS % PHONES ? 1 : 0);
    first.push(beads.length);
    for (let j = 0; j < n; j++) {
      const c = sunflower(j, n);
      const p = phones[a], v = [p.x - O[0], (p.top - O[1]) * 0.25, p.z - O[2]], L = Math.hypot(...v) || 1;
      const s = sunflower(Math.floor(R() * 997), 997);
      const d = [v[0] / L * 0.75 + s[0], v[1] / L * 0.4 + s[1] + 0.35, v[2] / L * 0.35 + s[2]];
      const dl = Math.hypot(...d);
      beads.push({a, j, n, lag: (j / (n - 1)) * LAG, c, b: null, dir: d.map((q) => q / dl), far: 0.7 + 2.3 * R() ** 0.7, r: R(), r2: R()});
    }
  }
  first.push(beads.length);
  [...beads.keys()].map((i) => [R(), i]).sort((x, y) => x[0] - y[0]).forEach(([, i], k) => {
    const s = sunflower(k, BEADS), r = Math.cbrt(0.25 + 0.75 * ((k * 0.618034) % 1));
    beads[i].b = s.map((q) => q * r);
  });

  const ballState = {x: 0, y: 0, z: 0, r: 0, grown: 0, look: 0};
  function poseBall(t) {
    const s = ballState;
    s.on = (t >= T.leap && t < T.burst) || t >= T.gather - 0.35;
    if (t < 12) {
      const x = clamp((t - T.leap) / (T.ball - T.leap));
      const l = intro.at(-1);
      onPhone(P[0], l.u, l.v, REST, A);
      s.x = mix(A[0], O[0], easeInOut(x));
      s.z = mix(A[2], O[2], x);
      s.y = mix(A[1], O[1], 1 - (1 - x) ** 2) + 0.05 * Math.sin(Math.max(0, t - T.ball) * 9);
      const g = spring(t - T.leap - 0.42, 7, 10);
      s.grown = clamp((t - T.leap - 0.38) / 0.3);
      s.r = mix(AGENT_R, BALL_R, g) * (1 - 0.3 * smooth(T.burst - 0.16, T.burst, t));
    } else {
      const x = clamp((t - T.gather - 0.62) / (T.home - T.gather - 0.62));
      const l = intro[0];
      onPhone(P[0], l.u, l.v, REST, A);
      s.x = mix(O[0], A[0], x);
      s.z = mix(O[2], A[2], x);
      s.y = mix(O[1], A[1], x * x) + 0.05 * Math.sin(Math.max(0, t - T.gather) * 9) * (1 - x);
      const g = 1 - easeInOut((t - T.gather - 0.3) / 0.75);
      s.grown = clamp(g * 2);
      s.r = mix(AGENT_R, BALL_R, g) * (1 + 0.12 * dent(t - T.gather, 6, 14));
    }
    return s;
  }

  const S = [0, 0, 0, 0, 0, 1, 0];
  /** Ball b of a creature that stands at S, moved into `at`. */
  function sit(b, breath, at) {
    const cl = Math.cos(S[4]), sl = Math.sin(S[4]), cy = Math.cos(S[3]), sy = Math.sin(S[3]);
    const wide = 1 / Math.sqrt(S[5]), r = AGENT_R * (1 + 0.025 * Math.sin(breath * 5.03 + b.a));
    const lx = b.c[0] * r * wide, ly = b.c[1] * r * wide, lz = b.c[2] * r * S[5];
    const yy = ly * cl + lz * sl, zz = -ly * sl + lz * cl;
    at[0] = S[0] + lx * cy + zz * sy;
    at[1] = S[1] + yy;
    at[2] = S[2] - lx * sy + zz * cy;
  }
  const G = [0, 0, 0];
  /** The agent the visitor watches plays its part on its own clock; k blends it in. */
  function poseSolo(solo, k, out) {
    for (let i = first[solo.agent]; i < first[solo.agent + 1]; i++) {
      agentAt(-1, Math.max(0, solo.t - beads[i].lag), S, solo.taps);
      sit(beads[i], solo.t, G);
      for (let c = 0; c < 3; c++) out[i * 4 + c] = mix(out[i * 4 + c], G[c], k);
      out[i * 4 + 3] = mix(out[i * 4 + 3], 1, k);
    }
  }
  /** Its part: the customer's walk through the app, from the screen that is on now. */
  function script(phone, agent, t) {
    const flow = FLOWS[personaOf(phone)], tap = P[phone].tap, list = [];
    let k = tap ? Math.max(0, flow.findIndex((f) => f.cell === tap.b)) : 0;
    const u = tap ? tap.u : 0.5, v = tap ? tap.v : 0.5, a = tap ? tap.a : flow[k].cell;
    list.push({t: -1, phone, u, v, a, b: flow[k].cell, hit: 0, fly: 0.3});
    for (let s = 1.5; s < 90; s += 1.25) {
      const n = (k + 1) % flow.length;
      list.push({t: s, phone, u: flow[k].tap[0], v: flow[k].tap[1], a: flow[k].cell, b: flow[n].cell, hit: 0.6, fly: 0.34});
      k = n;
    }
    return {phone, agent, taps: list, t: 0, persona: personaOf(phone)};
  }
  /** Writes x, y, z, size for each ball into `out`. */
  function poseBeads(t, out) {
    const s = poseBall(t);
    for (let i = 0; i < beads.length; i++) {
      const b = beads[i], land = lands[b.a], leave = leaves[b.a];
      const calm = b.a === 0 && t < T.leap, over = t > T.home && b.a === 0;
      let x = 0, y = 0, z = 0, size = 1;
      const creature = (time, lo, hi) => {
        agentAt(b.a, clamp(time - b.lag, lo, hi), S);
        sit(b, t, G);
        [x, y, z] = G;
      };
      if (calm) creature(t, T.home - T.loop, T.leap);
      else if (over) creature(t - T.loop, T.home - T.loop, T.leap);
      else if (t < T.leap || t > T.home) size = 0;
      else if (t < T.burst || t < land) {
        const mine = b.a === 0;
        size = mine ? 1 : s.grown;
        const k = mine ? s.grown : 1;
        x = s.x + mix(b.c[0], b.b[0], k) * s.r;
        y = s.y + mix(b.c[1], b.b[1], k) * s.r;
        z = s.z + mix(b.c[2], b.b[2], k) * s.r;
        if (t >= T.burst) {
          const u = t - T.burst, d = b.far * (1 - Math.exp(-4.2 * u)), w = clamp((u - 0.12 - 0.15 * b.r) / (land - T.burst - 0.12 - 0.15 * b.r)) ** 2.6;
          const X = O[0] + b.b[0] * BALL_R + b.dir[0] * d * 1.35, Y = O[1] + b.b[1] * BALL_R + b.dir[1] * d - 0.55 * u * u, Z = O[2] + b.b[2] * BALL_R + b.dir[2] * d;
          creature(land, land, land);
          x = mix(X, x, w); y = mix(Y, y, w); z = mix(Z, z, w);
        }
      } else {
        creature(t, land, leave);
        const go = leave + 0.1 * b.r;
        if (t > go) {
          const k = clamp((t - go) / (T.gather - go)), w = k * k * (3 - 2 * k), turn = Math.sin(Math.PI * w) * 0.9;
          const bx = s.x + b.b[0] * s.r, by = s.y + b.b[1] * s.r, bz = s.z + b.b[2] * s.r;
          const g = b.a === 0 ? 1 - s.grown : 0;
          const ex = mix(bx, s.x + b.c[0] * s.r, g), ey = mix(by, s.y + b.c[1] * s.r, g), ez = mix(bz, s.z + b.c[2] * s.r, g);
          const dx = x - O[0], dz = z - O[2], ct = Math.cos(turn), st = Math.sin(turn);
          x = mix(O[0] + dx * ct + dz * st, ex, w);
          y = mix(y, ey, w) + Math.sin(Math.PI * k) * (0.35 + 0.8 * b.r2);
          z = mix(O[2] - dx * st + dz * ct, ez, w);
          if (t > T.gather && b.a !== 0) size = s.grown;
        }
      }
      out[i * 4] = x;
      out[i * 4 + 1] = y;
      out[i * 4 + 2] = z;
      out[i * 4 + 3] = size;
    }
  }

  /** The creature as a whole, for its eyes, its shade and its light. out[7] is 1 when it sits together as one. */
  function whole(a, t, out) {
    const land = lands[a], leave = leaves[a];
    const early = a === 0 && t < T.leap, late = a === 0 && t > T.home;
    if (early || late) { agentAt(0, late ? t - T.loop : t, out); out[7] = 1; }
    else if (t >= land && t <= leave) { agentAt(a, t, out); out[7] = 1; }
    else out[7] = 0;
    return out;
  }
  const next = (a, t) => { const l = path[a]; return l[Math.min(l.length - 1, lastTap(l, t) + 1)]; };

  return {P, taps, path, lands, leaves, beads, first, ballState, posePhones, poseBeads, poseSolo, script, onPhone, agentAt, whole, next, lastTap};
}
