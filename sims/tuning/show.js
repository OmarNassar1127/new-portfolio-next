// The show: puts the machine, the number, the balls and the camera on the stage, and lets the visitor in. The film is a
// pure function of its time, so "ask all 50" can simply wind it back. A caught ball is laid over it, in slow motion.
import * as THREE from 'three';
import {createBalls, volleyAt, wheelAt} from './balls.js';
import {cameraKeys, opening} from './camera.js';
import {createCatch} from './catch.js';
import {createChips} from './chips.js';
import {createDisc} from './disc.js';
import {T} from './film.js';
import {BALL, STEP, createMachine} from './machine.js';
import {FIRST, HITS, N, VOLLEYS, countsAt} from './model.js';
import {createRig} from './rig.js';
import {createWall} from './wall.js';
import {jump, thud} from '../shared-cards/number.js';
import {createStudio} from '../shared-cards/studio.js';
import {clamp, dent, easeInOut, mix, smooth, spring} from '../shared-cards/util.js';
import {createView} from '../shared-cards/view.js';

const CAPTIONS = [
  [T.home + 0.5, 'A customer asks an online coffee shop something.'],
  [T.back3, ''],
  [T.fire3 + 2.9, '47 this time. One perfect run can be luck.'],
  [T.back2, 'The same test once more, to be sure.'],
  [T.land, '50 of 50.'],
  [T.fire2 - 0.2, 'The same questions, with the new instructions.'],
  [T.close + 0.2, ''],
  [T.hit + 0.5, 'It rewrites the instructions. No human helps.'],
  [T.open + 0.4, 'A coach, also AI, reads the ten mistakes.'],
  [T.still - 0.5, '40 right, 10 wrong.'],
  [T.fire1 - 0.3, 'An AI agent answers all 50.'],
  [T.ball, 'One ball is one question.'],
  [0, 'A customer asks an online coffee shop something.'],
];
const SLOW = 0.03; // the pace of the world while you read
const WIND = 1.25; // seconds to wind the film back

export function createShow({canvas, dark = false, coarse = false, narrow = false, lang = 'en'}) {
  const WALL = narrow ? -1.5 : -1.3;
  const studio = createStudio(canvas, {dark, coarse}), rig = createRig(narrow, WALL), disc = createDisc(studio, coarse), machine = createMachine(studio, disc, narrow), wall = createWall(studio, WALL);
  const balls = createBalls(wall, rig.frameAt, narrow), beads = studio.balls(N, BALL, studio.mats.hot, true), at = new Float32Array(N * 4), caught = createCatch(studio, narrow, lang);
  const ask = opening(rig, narrow), view = createView(studio, {loop: T.loop, keys: cameraKeys(rig, WALL, ask, narrow)});
  const own = new THREE.Matrix4(), frame = new THREE.Matrix4(), plate = new THREE.Matrix4(), inv = new THREE.Matrix4(), there = new THREE.Matrix4(), v = new THREE.Vector3(), hitTimes = HITS.map((h) => h.at), d = machine.disc;
  const mouse = {x: 0, y: 0, on: false}, swell = new Float32Array(N), p = [0, 0, 0];
  let t = 0, aspect = 1, wind = null, idle = 0;

  const ownDisc = (time) => own.makeRotationZ(-wheelAt(time) * STEP).setPosition(0, 0, machine.discAt(time));
  const spot = (h, time, out) => { rig.discAt(time, ownDisc(time), hitTimes, there); v.fromArray(disc.spot(h)).applyMatrix4(there); out[0] = v.x; out[1] = v.y; out[2] = v.z; };

  const chips = createChips(studio, machine.plain, spot);
  /** Every shot kicks the machine a little. */
  const kick = (now) => VOLLEYS[now.run].shots.reduce((s, x) => s + (now.t > x.at ? dent(now.t - x.at, 16, 45) : 0), 0) * 0.011;

  /** The message that opens the film: 1 unfolded, 0 a ball; and 1 at its place, 0 in the wheel. */
  const message = (s) => { const back = s > T.home; return back ? [spring((s - T.home - 0.5) * 0.85, 9, 9), easeInOut((s - T.home) / 0.75)] : [1 - easeInOut((s - T.ball) / 0.45), 1 - easeInOut((s - T.ball - 0.25) / (T.seat - T.ball - 0.25))]; };
  function greeting() {
    const [k, go] = message(t), s = caught.first;
    if (go <= 0) return s.hide();
    const j = FIRST * 4;
    s.group.rotation.set(-0.04, ask.yaw + 0.06 * Math.sin(t * 0.9), 0, 'YXZ');
    s.group.position.set(ask.p[0] + ask.at[0] * Math.cos(ask.yaw), ask.p[1] + ask.at[1] + 0.012 * Math.sin(t * 1.6) * k, ask.p[2] - ask.at[0] * Math.sin(ask.yaw));
    v.set(at[j], at[j + 1], at[j + 2]).lerp(s.group.position, go);
    v.y += 0.35 * 4 * go * (1 - go);
    s.group.position.copy(v);
    s.shape(Math.max(0, k));
    at[j] = v.x; at[j + 1] = v.y; at[j + 2] = v.z; at[j + 3] = 0;
  }

  function look() {
    const o = caught.open;
    view.place(wind ? wind.to : t, null, o ? 0 : thud(t - T.land) + thud(t - T.shut) + 0.02 * machine.knock(t));
    const cam = view.now, dist = view.distance, k = o ? easeInOut(o.k * 1.2) : 0;
    studio.mist(mix(dist + 2.4, caught.reach + 0.1, k), mix(dist + 15, caught.reach + 0.1 + (dist - caught.reach) * 1.65, k)); // the world fades behind the words
    const apart = rig.loose(t); // while the machine is apart the rest steps back
    studio.alone(0.96 * apart * (1 - k), narrow ? 1.9 : 2.6, rig.FLOAT.p[0], rig.FLOAT.p[2] + 0.9);
    const wide = Math.max(apart, smooth(1.7, 3.0, cam[6]));
    studio.light(mix(cam[0], mix(narrow ? -0.4 : -0.7, 0, apart), wide), 1.0, mix(cam[2], mix(0.5, 1.4, apart), wide), mix(2.4, narrow ? 4.0 : 4.6, wide));
  }

  function draw() {
    const turn = wheelAt(t), now = volleyAt(t), whole = t < T.open || t >= T.shut;
    rig.frameAt(t, frame);
    frame.decompose(machine.root.position, machine.root.quaternion, machine.root.scale);
    machine.stand.position.set(rig.stand[0], -2 * smooth(0.55, 1, rig.loose(t)) - rig.sink(t), rig.stand[2]); // the floor takes the stand while the machine floats
    machine.stand.rotation.y = rig.home + rig.pan(t);
    if (whole) machine.root.position.x -= kick(now);
    machine.pose(t, turn);
    rig.discAt(t, ownDisc(t), hitTimes, plate).premultiply(inv.copy(frame).invert()).decompose(d.position, d.quaternion, d.scale);
    disc.pose(t);
    chips(t);
    for (let i = 0; i < N; i++) { balls.at(i, t, frame, spot, p); const j = i * 4; at[j] = p[0]; at[j + 1] = p[1]; at[j + 2] = p[2]; at[j + 3] = 1 + 0.16 * swell[i]; }
    const hop = (i) => (t < T.back2 ? jump(t - T.land, wall.rowOf(i)) : 0), sunk = (i) => (t < T.open || t > T.fire2 ? 0 : 2.6 * easeInOut((t - T.open - 0.95 - 0.5 * wall.along(i)) / 0.8) * (1 - easeInOut((t - T.close - 0.35 - 0.5 * wall.along(i)) / 0.75)));
    if (t > T.land) for (let i = 0; i < N; i++) at[i * 4 + 1] += hop(i);
    wall.pose((i) => (whole ? balls.push(now.run, i, now.t) : 0), (i) => hop(i) - sunk(i));
    greeting();
    look();
    if (caught.open) {
      const j = caught.open.i * 4, k = easeInOut(caught.open.k * 1.4);
      caught.pose([at[j], at[j + 1], at[j + 2]]);
      at[j + 3] = 0;
      for (let i = 0; i < N; i++) if (v.fromArray(at, i * 4).applyMatrix4(studio.camera.matrixWorldInverse).z > -caught.reach - 0.2) at[i * 4 + 3] *= 1 - k; // nothing hangs in front of the words
    }
    beads.set(at);
    studio.draw();
  }

  // ── the visitor ─────────────────────────────────────────────────────────────────────────────────────────────────
  /** The ball nearest to a point of the picture, within reach (a share of the height), or -1. */
  function ballAt(px, py, reach) {
    const {origin: o, direction: r} = view.ray(px, py), tan = 2 * Math.tan((studio.camera.fov * Math.PI) / 360);
    let best = 1e9, hit = -1;
    for (let i = 0; i < N; i++) {
      if (at[i * 4 + 3] === 0) continue;
      const x = at[i * 4] - o.x, y = at[i * 4 + 1] - o.y, z = at[i * 4 + 2] - o.z, s = x * r.x + y * r.y + z * r.z;
      if (s < 0.3) continue;
      const off = Math.hypot(x - r.x * s, y - r.y * s, z - r.z * s) / (s * tan), score = off + s * 0.004;
      if (off < reach + BALL / (s * tan) && score < best) { best = score; hit = i; }
    }
    return hit;
  }
  function tap(px, py) {
    if (wind) return;
    if (caught.open) return leave();
    let i = ballAt(px, py, coarse ? 0.055 : 0.03);
    if (i < 0 && message(t)[1] > 0.5) { const s = caught.first.group.position; v.copy(s).project(studio.camera); if (Math.abs(v.x / 2 + 0.5 - px) < 0.3 && Math.abs(0.5 - v.y / 2 - py) < 0.3) i = FIRST; }
    if (i >= 0) take(i);
  }
  function take(i) {
    caught.take(i);
    idle = 0;
  }
  function leave() { const o = caught.open; if (o && !o.shut) caught.leave(); }
  /** Winds the film to the moment before the first volley: everything goes back the way it came. */
  function fire() {
    if (caught.open) caught.hide();
    view.cut();
    wind = {from: t, to: T.fire1 - 0.12, k: 0};
  }

  return {
    play(dt) {
      const o = caught.open;
      if (wind) {
        wind.k = Math.min(1, wind.k + dt / Math.min(WIND, 0.35 + Math.abs(wind.to - wind.from) * 0.12));
        t = mix(wind.from, wind.to, easeInOut(wind.k));
        if (wind.k >= 1) wind = null;
      } else t += dt * (o ? mix(1, SLOW, smooth(0, 0.3, o.k)) : 1);
      if (t >= T.loop) t -= T.loop;
      if (o) {
        o.k = o.shut ? o.k - dt / 0.7 : Math.min(1.4, o.k + dt / 0.9);
        if (o.shut && o.k > 1) o.k = 1;
        idle += dt;
        if (o.k <= 0) caught.hide(); else if (idle > 25) leave();
      }
      const over = mouse.on && !view.held && !o ? ballAt(mouse.x, mouse.y, 0.02) : -1;
      for (let i = 0; i < N; i++) swell[i] += ((i === over ? 1 : 0) - swell[i]) * Math.min(1, dt * 12);
      view.play(dt);
      draw();
    },
    /** Jumps to one moment and draws it (stills, tests). */
    at(time) { t = time; wind = null; view.settle(); draw(); },
    get time() { return t; },
    get counts() { return countsAt(t); },
    get caption() { const o = caught.open; return o && !o.shut ? (narrow ? '' : o.story.say) : wind ? '' : CAPTIONS.find(([s]) => t >= s)[1]; },
    get inside() { return !!caught.open && !caught.open.shut; },
    press: fire, tap, leave, take, edges: () => caught.edges(),
    /** How far the first message reaches from the middle of the picture: left, right, up and down as shares of it (for the test). */
    greeting() { const {group, size: [w, h]} = caught.first, all = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => v.set((x * w) / 2, (y * h) / 2, 0.03).applyMatrix4(group.matrixWorld).project(studio.camera).toArray()); return {left: Math.min(...all.map((q) => q[0])) / 2, right: Math.max(...all.map((q) => q[0])) / 2, down: Math.min(...all.map((q) => q[1])) / 2, up: Math.max(...all.map((q) => q[1])) / 2}; },
    over: (x, y) => !!caught.open || ballAt(x, y, 0.02) >= 0,
    grab() { view.grab(); idle = 0; }, drag(dx, dy, dt) { view.drag(dx, dy, dt); idle = 0; }, release: view.release,
    hover(x, y, on) { mouse.x = x; mouse.y = y; mouse.on = on; },
    setDark: studio.setDark, warm: studio.warm,
    size(w, h, ratio) { aspect = w / h; studio.size(w, h, ratio, narrow ? 0.055 : 0); caught.size(w, h, ratio); caught.greet({h: ask.close[1], w: ask.close[0]}); },
    stats: () => ({'draw calls': studio.renderer.info.render.calls, triangles: studio.renderer.info.render.triangles}),
    dispose() { disc.dispose(); caught.dispose(); studio.dispose(); },
  };
}
