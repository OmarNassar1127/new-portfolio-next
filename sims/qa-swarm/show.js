// The show: puts the swarm, the cubes and the camera on the stage, and lets the visitor in. The story itself is a pure
// function of its time; what the visitor does (turn it, dive into a phone, send the swarm again) is laid over it.
import {clearRadius, curtain, thud} from '../shared-cards/number.js';
import {clamp, easeInOut, mix, smooth, spring} from '../shared-cards/util.js';
import {createView} from '../shared-cards/view.js';
import {cameraKeys} from './camera.js';
import {EYEBEADS, createCubes} from './cubes.js';
import {createEyes} from './eyes.js';
import {BEADS, FINDINGS, PERSONAS, PHONES, SLOTS, T, TOTAL, countsAt, layout} from './model.js';
import {createStage} from './stage.js';
import {PHONE, createSwarm} from './swarm.js';

const CAPTIONS = [
  [T.home, 'One AI agent, playing a customer.'],
  [T.gather, ''],
  [T.done, `${TOTAL.real} were real bugs. ${TOTAL.fixed} are fixed already.`],
  [T.flagged + 0.2, 'Most reports do not make it.'],
  [T.flood, `A second agent checks all ${TOTAL.flagged} reports.`],
  [T.flag, 'Something wrong? The report becomes a cube.'],
  [T.ball + 0.3, `Two weeks of that: ${TOTAL.sessions} sessions, ${TOTAL.sessions} phones.`],
  [T.leap, ''],
  [0, 'One AI agent, playing a customer.'],
];
const SEEK = 0.65; // seconds the balls take to get somewhere else
const SLOW = 0.045; // the pace of the world while you watch one agent

export function createShow({canvas, dark = false, coarse = false, narrow = false, lang = 'en'}) {
  const phones = layout(narrow), swarm = createSwarm(phones), cubes = createCubes(narrow), stage = createStage(canvas, {dark, coarse, lang});
  const view = createView(stage.studio, {keys: cameraKeys(phones[0], narrow), loop: T.loop}), eyes = createEyes(stage, swarm);
  const N = BEADS + EYEBEADS, balls = new Float32Array(N * 4), old = new Float32Array(N * 4);
  const boxes = new Float32Array(FINDINGS.length * 4), oldBoxes = new Float32Array(FINDINGS.length * 4), heights = new Float32Array(PHONES), oldHeights = new Float32Array(PHONES);
  const flashes = phones.map((_, p) => FINDINGS.filter((f) => f.phone === p).map((f) => f.at));
  const lift = new Float32Array(PHONES), C = new Array(8).fill(0), S = [0, 0, 0, 0, 0, 1, 0, 0];
  const mouse = {x: 0, y: 0, on: false, k: 0};
  let aspect = 1, t = 0, keep = false, sought = SEEK; // sought: seconds since the last jump in time
  let solo = null, soloK = 0, idle = 0;

  const alive = () => t > T.landed && t < T.leave - 0.3;
  const seek = (to) => { old.set(balls); oldBoxes.set(boxes); oldHeights.set(heights); sought = 0; t = to; };

  function send() {
    view.cut();
    solo = null;
    soloK = 0;
    if (t < T.leap) seek(T.leap);
    else { keep = t > T.landed - 0.4 && t < T.gather - 0.4 || keep; seek(keep ? T.ball - 0.4 : T.leap); }
  }
  function leave() { if (!solo) return; old.set(balls); oldBoxes.set(boxes); oldHeights.set(heights); sought = 0; view.cut(); solo = null; soloK = 0; idle = 0; }
  function dive(phone) {
    if (solo?.phone === phone) return;
    view.cut();
    if (!alive() && !(phone === 0 && t < T.leap - 0.4)) seek(T.wave + 2.0);
    // who is on it now, or on its way to it
    let agent = 0, best = 99;
    if (t > T.leap) for (let a = 0; a < PHONES; a++) {
      const l = swarm.path[a], k = Math.max(0, swarm.lastTap(l, t));
      const wait = l[k].phone === phone && !(l[k + 1] && l[k + 1].phone !== phone && t > l[k + 1].t - l[k + 1].fly) ? 0 : l[k + 1]?.phone === phone ? 1 + l[k + 1].t - t : 9 + a * 0.01;
      if (wait < best) { best = wait; agent = a; }
    }
    solo = swarm.script(phone, agent, t);
    soloK = 0;
    idle = 0;
  }
  /** The phone under a point of the picture (0 to 1), or -1. */
  function phoneAt(px, py) {
    const {origin: o, direction: d} = view.ray(px, py);
    let best = 1e9, hit = -1;
    for (let i = 0; i < PHONES; i++) {
      const q = swarm.P[i];
      if (q.up < 0.8) continue;
      const nx = q.sy * q.cl, ny = q.sl, nz = q.cy * q.cl; // out of the glass
      const cx = q.x - q.sy * q.sl * PHONE.h / 2, cy = q.y + q.cl * PHONE.h / 2, cz = q.z - q.cy * q.sl * PHONE.h / 2;
      const k = d.x * nx + d.y * ny + d.z * nz;
      if (k > -0.05) continue;
      const s = ((cx - o.x) * nx + (cy - o.y) * ny + (cz - o.z) * nz) / k;
      const x = o.x + d.x * s - cx, y = o.y + d.y * s - cy, z = o.z + d.z * s - cz;
      const across = x * q.cy - z * q.sy, along = -x * q.sy * q.sl + y * q.cl - z * q.cy * q.sl;
      if (s > 0 && s < best && Math.abs(across) < PHONE.w / 2 + 0.03 && Math.abs(along) < PHONE.h / 2 + 0.03) { best = s; hit = i; }
    }
    return hit;
  }
  function tap(px, py) {
    // a finger is not a needle: a tap between two phones takes the nearest one
    let p = -1;
    for (const r of [0, 0.022, 0.045]) for (let k = 0; k < (r ? 8 : 1) && p < 0; k++) p = phoneAt(px + (r * Math.cos(k * 0.785)) / aspect, py + r * Math.sin(k * 0.785));
    if (p >= 0 && p !== solo?.phone) dive(p);
    else if (p < 0) leave();
  }

  function look() {
    let there = null;
    if (solo) {
      const p = phones[solo.phone], q = swarm.P[solo.phone];
      there = [p.x, mix(q.y, p.top + lift[solo.phone], 0.6) + 0.53, p.z, p.yaw + 0.26, 0.2, narrow ? 0.74 : 1.1, narrow ? 1.34 : 1.2];
    }
    view.place(keep ? Math.max(t, T.wave - 0.6) : t, there, solo ? 0 : thud(t - T.done));
    const cam = view.now, d = view.distance, wide = smooth(1.3, 4, cam[6]);
    const k = solo ? easeInOut(soloK) : 0;
    stage.mist(d + mix(1.5, 0.12, k), d + mix(17, 3.4, k));
    // while the reports pour in the wall of phones steps back: look at the checking. At the end only the number is left
    const end = curtain(t, T.done, T.fixed + 0.3), check = 0.55 * smooth(T.flood - 0.4, T.flood + 1.2, t) * (1 - smooth(T.fixed + 0.3, T.fixed + 1.2, t));
    stage.alone(Math.max(end, check) * (1 - k), mix(1.75, clearRadius(SLOTS.width), end), cubes.home.x, cubes.home.z);
    stage.light(mix(cam[0], 0, wide), mix(cam[1] - 0.2, 0.8, wide), mix(cam[2], narrow ? -1.2 : -0.9, wide), mix(1.9, narrow ? 5.4 : 4.7 + 1.36 * clamp(cam[6] - 3.5, 0, 1.25), wide));
  }

  /** The pointer parts the balls like a hand through beads, as in the hero. */
  function part() {
    if (mouse.k < 0.01) return;
    const {origin: o, direction: d} = view.ray(mouse.x, mouse.y), reach = 0.13 * mouse.k;
    for (let i = 0; i < BEADS; i++) {
      const j = i * 4, x = balls[j] - o.x, y = balls[j + 1] - o.y, z = balls[j + 2] - o.z, s = x * d.x + y * d.y + z * d.z;
      const ex = x - d.x * s, ey = y - d.y * s, ez = z - d.z * s, r2 = ex * ex + ey * ey + ez * ez;
      if (r2 > 0.5) continue;
      const g = (reach * Math.exp(-r2 / 0.06)) / (Math.sqrt(r2) + 0.03) * 1.6;
      balls[j] += ex * g; balls[j + 1] += ey * g; balls[j + 2] += ez * g;
    }
  }

  /** 1 for a cube that hangs between the camera and the phone the visitor is in. */
  function inTheWay(c) {
    if (!solo) return 0;
    const q = swarm.P[solo.phone], a = view.azimuth, x = c[0] - q.x, z = c[2] - q.z, ahead = x * Math.sin(a) + z * Math.cos(a), aside = Math.abs(x * Math.cos(a) - z * Math.sin(a));
    return ahead > 0.1 ? 1 - smooth(0.7, 1.3, aside - 0.12 * ahead) : 0;
  }

  /** Draws the moment t. */
  function draw() {
    const e = clamp(sought / SEEK), jump = e < 1;
    swarm.posePhones(t, keep, lift, solo);
    swarm.P.forEach((q, i) => { if (jump) q.y = mix(oldHeights[i], q.y, easeInOut(e)); heights[i] = q.y; });
    cubes.poseHead(t);
    cubes.head.y += 2.4 * easeInOut(soloK); // the checker makes room for whoever dives in
    swarm.poseBeads(t, balls);
    cubes.poseChecker(balls, BEADS);
    if (jump) for (let i = 0; i < N; i++) {
      const k = easeInOut(clamp(e * 1.35 - 0.35 * ((i * 0.618) % 1))), j = i * 4, gone = balls[j + 3] < 0.01;
      for (let c = 0; c < 3; c++) balls[j + c] = gone && i >= BEADS ? old[j + c] - (c === 1 ? 2.2 * k * k : 0) : mix(old[j + c], balls[j + c], old[j + 3] < 0.01 ? 1 : k);
      balls[j + 3] = mix(old[j + 3], balls[j + 3], k);
    }
    if (solo) swarm.poseSolo(solo, easeInOut(soloK), balls);
    part();
    const opening = t < T.burst || t > T.home - 0.2, a = solo ? solo.agent : 0;
    stage.setBalls(balls, solo || opening ? [swarm.first[a], swarm.first[a + 1]] : null);

    // which agent is on which phone, for its light and shade
    const now = t > T.home ? t - T.loop : t, on = new Array(PHONES).fill(null);
    const mark = (list, s, story) => {
      const k = Math.max(0, swarm.lastTap(list, s)), l = list[k], n = list[k + 1], x = n && !(story && l.t < T.leap && n.t > T.leap) ? clamp((s - (n.t - n.fly)) / n.fly) : 0;
      if (x === 0 || n.phone === l.phone) on[l.phone] = [x ? mix(l.u, n.u, x) : l.u, x ? mix(l.v, n.v, x) : l.v, 4 * x * (1 - x) * 0.18];
    };
    for (let i = 0; i < PHONES; i++) { swarm.whole(i, t, S); if (S[7] && !(solo && solo.agent === i)) mark(swarm.path[i], now, true); }
    if (solo) mark(solo.taps, solo.t, false);
    phones.forEach((_, i) => {
      const p = swarm.P[i], k = p.tap, g = on[i];
      stage.setPhone(i, p);
      let flash = 0;
      for (const f of flashes[i]) if (t >= f && t < f + 0.5) flash = Math.max(flash, 1 - (t - f) / 0.5);
      const mine = solo?.phone === i, age = k ? p.now - k.t : 9, lit = k ? (i === 0 || mine ? 9 : t - swarm.taps[i][0].t) : 0;
      stage.setScreen(i, k ? k.a : 0, k ? k.b : 0, k ? easeInOut((age - 0.1) / 0.34) : 0, k ? k.u : 0, k ? k.v : 0, age, k ? Math.min(1, k.hit) : 0, g ? g[0] : 0, g ? g[1] : 0, g ? g[2] : 0, g ? 1 : 0, Math.max(0, lit * 2.4), mine ? 0 : flash * mix(0.9, 0.5, smooth(T.flood, T.flood + 1.5, t)));
    });
    const sharp = solo ? solo.phone : opening ? 0 : -1, c = sharp >= 0 ? swarm.P[sharp].tap : null;
    stage.closeUp(c ? sharp : -1, c?.a, c?.b);
    for (const f of FINDINGS) {
      cubes.cubeAt(f, t, swarm, C);
      const j = f.i * 4;
      if (jump) {
        const k = easeInOut(e), gone = C[3] < 0.01;
        if (oldBoxes[j + 3] > 0.01) for (let n = 0; n < 3; n++) C[n] = gone ? oldBoxes[j + n] - (n === 1 ? 1.6 * k * k : 0) : mix(oldBoxes[j + n], C[n], k);
        if (gone) C[7] = f.real && oldBoxes[j + 3] > 0.01 ? 2 : 1;
        C[3] = mix(oldBoxes[j + 3], C[3], k);
      }
      for (let n = 0; n < 4; n++) boxes[j + n] = C[n];
      if (soloK > 0) C[3] *= 1 - easeInOut(soloK * 1.4) * inTheWay(C);
      stage.setCube(f.i, f, C);
    }
    look();
    stage.core.position.set(cubes.head.x, cubes.head.y, cubes.head.z);
    stage.core.scale.setScalar(cubes.head.up > 0.02 ? cubes.head.r * 0.87 * (jump ? smooth(0.7, 1, e) : 1) + 0.0001 : 0.0001);
    eyes(t, view.azimuth, solo, jump ? smooth(0.5, 1, e) : 1);
    stage.lens(cubes.head, cubes.head.up > 0.02 ? (jump ? smooth(0.7, 1, e) : 1) : 0);
    stage.draw();
  }

  return {
    /** Moves everything on by dt seconds and draws it. */
    play(dt) {
      const pace = solo ? mix(1, SLOW, smooth(0, 0.5, soloK)) : 1;
      t += dt * pace;
      if (t >= T.loop) { t -= T.loop; keep = false; }
      if (keep && t > T.landed && t < T.leave) keep = false;
      sought += dt;
      view.play(dt);
      if (solo) {
        solo.t += dt;
        soloK = Math.min(1, soloK + dt / 0.7);
        idle += dt;
        if (idle > 14) leave();
      }
      for (let i = 0; i < PHONES; i++) lift[i] += ((solo?.phone === i ? 0.72 : 0) - lift[i]) * Math.min(1, dt * 5);
      mouse.k += ((mouse.on && !view.held ? 1 : 0) - mouse.k) * Math.min(1, dt * 6);
      draw();
    },
    /** Jumps to one moment and draws it (stills, tests). */
    at(time) { t = time; sought = SEEK; view.settle(); draw(); },
    get time() { return t; },
    get counts() { return countsAt(t); },
    get caption() { return solo ? PERSONAS[solo.persona].line : CAPTIONS.find(([s]) => t >= s)[1]; },
    get inside() { return !!solo; },
    press: send, tap, leave, dive,
    over: (x, y) => phoneAt(x, y) >= 0,
    grab() { view.grab(); idle = 0; },
    drag(dx, dy, dt) { view.drag(dx, dy, dt); idle = 0; },
    release: view.release,
    hover(x, y, on) { mouse.x = x; mouse.y = y; mouse.on = on; },
    setDark: stage.setDark,
    size(w, h, ratio) { aspect = w / h; stage.size(w, h, ratio, narrow ? 0.055 : 0); },
    stats: () => ({'draw calls': stage.renderer.info.render.calls, triangles: stage.renderer.info.render.triangles}),
    warm: stage.warm,
    dispose: stage.dispose,
  };
}
