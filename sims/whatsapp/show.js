// The show: puts the town, the messages and the camera on the stage, and lets the visitor in. The story itself is a pure
// function of its time; what the visitor does (turn it, send a message, follow one) is laid over it.
import * as THREE from 'three';
import {CELL, clearRadius, curtain, thud} from '../shared-cards/number.js';
import {createStudio} from '../shared-cards/studio.js';
import {clamp, dent, easeInOut, mix, smooth} from '../shared-cards/util.js';
import {createView} from '../shared-cards/view.js';
import {createBookings} from './bookings.js';
import {createBubbles} from './bubbles.js';
import {cameraKeys} from './camera.js';
import {createCars} from './cars.js';
import {buildCity} from './city.js';
import {createDesk} from './desk.js';
import {T, countsAt, createMessages} from './model.js';
import {DROPS, FIELDS, NUMBER_Z, SEND, createStory} from './story.js';
import {CARS, DESK, HERO, PLATE, TURN, place, street} from './town.js';
import {createWet} from './wet.js';

const CAPTIONS = [
  [T.done + 0.1, '55 of every 100 never need a person.'],
  [T.landed - 0.2, 'The other 45 go to a person.'],
  [T.go, '55 it handles alone. The booking really changes.'],
  [T.stop + 0.5, 'The agent answers all of them at once.'],
  [T.rain + 0.4, 'It goes like this all day, in Dutch and English.'],
  [T.set - 0.1, 'One day longer. Done.'],
  [T.check, 'The agent checks if the car is free.'],
  [0, 'A customer sends a message.'],
];
const SEEK = 0.7; // seconds things take to get somewhere else after a jump in time

export function createShow({canvas, dark = false, coarse = false, narrow = false}) {
  const studio = createStudio(canvas, {dark, coarse}), city = buildCity(studio, coarse), cars = createCars(studio, coarse), desk = createDesk(studio), bookings = createBookings(studio);
  const model = createMessages(narrow), {list} = model, N = list.length, big = narrow ? 1.22 : 1, bubbles = createBubbles(studio, list, {coarse, big}), story = createStory(model, bubbles.widths, big);
  const wet = createWet(studio, city.plate, coarse), floor = studio.scene.children.filter((o) => o.geometry?.type === 'PlaneGeometry'), hidden = [city.plate, ...floor];
  const width = 17 * CELL, home = place(DESK.x, DESK.z), view = createView(studio, {keys: cameraKeys(list[0].hang, home, width, narrow), loop: T.loop});
  const at = new Float32Array(N * FIELDS), old = new Float32Array(N * FIELDS), rain = new Float32Array(DROPS * 6), oldRain = new Float32Array(DROPS * 6), D = new Float32Array(6);
  const land = CARS.map((c) => list.find((m) => m.goal.car === c.i).land), leave = CARS.map((c) => list.find((m) => m.goal.car === c.i).end - 1.2);
  let t = 0, sought = SEEK, mine = null, follow = 0, sent = 0;

  // the drops: dark steel in the rain, orange as the three dots of somebody who types
  const dropMat = studio.misty(new THREE.MeshPhysicalMaterial({roughness: 0.3, metalness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.15})), drops = studio.many(new THREE.SphereGeometry(1, coarse ? 12 : 18, coarse ? 8 : 12), dropMat, DROPS), cold = new THREE.Color(), hot = new THREE.Color(), c = new THREE.Color(), m4 = new THREE.Matrix4();
  drops.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(DROPS * 3), 3);
  studio.onLook((look) => { cold.set(look.dark ? '#d5d4cc' : '#2a2a28'); hot.set(look.piece.real); });

  // the hands of the church clock run through the day while it rains, and stand still when the rain does
  const hands = [0.19, 0.13].map((l) => { const g = new THREE.BoxGeometry(0.022, l, 0.014); g.translate(0, l * 0.42, 0); return studio.many(g, studio.mats.steel, 2, {cast: false}); }), dial = studio.many(new THREE.CylinderGeometry(0.215, 0.215, 0.02, 40).rotateX(Math.PI / 2), studio.misty(new THREE.MeshStandardMaterial({color: '#efeee8', roughness: 0.6})), 2);
  function clock() {
    const run = t < T.rain ? 0 : Math.min(t, T.stop) - T.rain - 0.5 * smooth(T.stop - 0.4, T.stop, t) * 0.2, hour = 9.2 + run * 2.6 + (t > T.go ? (t - T.go) * 0.35 : 0);
    for (let k = 0; k < 2; k++) { const a = TURN + (k * Math.PI) / 2, x = city.tower.x + Math.sin(a) * city.tower.r, z = city.tower.z + Math.cos(a) * city.tower.r; m4.makeRotationY(a).setPosition(x + Math.sin(a) * 0.006, city.tower.y, z + Math.cos(a) * 0.006); dial.setMatrixAt(k, m4); hands.forEach((h, i) => { m4.makeRotationY(a).multiply(new THREE.Matrix4().makeRotationZ(-(i ? hour / 12 : hour) * 2 * Math.PI)).setPosition(x + Math.sin(a) * (0.024 + i * 0.006), city.tower.y, z + Math.cos(a) * (0.024 + i * 0.006)); h.setMatrixAt(k, m4); }); }
    for (const h of [...hands, dial]) h.instanceMatrix.needsUpdate = true;
  }

  const seek = (to) => { old.set(at); oldRain.set(rain); sought = 0; t = to; };
  /** The seconds that count for things that only move while time runs: they stop with the rain. */
  const lived = () => (t < T.stop ? t : t < T.go ? T.stop + 0.12 * (1 - Math.exp(-(t - T.stop) / 0.12)) : t - T.go + T.stop + 0.12);

  function pose() {
    const e = clamp(sought / SEEK), k = easeInOut(e), az = view.azimuth, tip = view.now[4], s = lived();
    for (let i = 0; i < N; i++) story.message(list[i], t, az, tip, mine, at, i * FIELDS);
    for (let i = 0; i < DROPS; i++) { story.drop(i, t, az, tip, at, D); rain.set(D, i * 6); }
    if (e < 1) {
      for (let i = 0; i < N; i++) { const o = i * FIELDS, a = old[o + 14] < 0.01, b = at[o + 14] < 0.01; let dot = 0; for (let j = 3; j < 7; j++) dot += old[o + j] * at[o + j]; for (let j = 0; j < FIELDS; j++) { if (j === 14) at[o + j] = mix(old[o + j], at[o + j], k); else if (a) continue; else if (b) at[o + j] = old[o + j]; else at[o + j] = mix(j > 2 && j < 7 && dot < 0 ? -old[o + j] : old[o + j], at[o + j], k); } }
      for (let i = 0; i < DROPS; i++) { const o = i * 6, a = oldRain[o + 3] < 1e-4; for (let j = 0; j < 6; j++) rain[o + j] = a && j !== 3 ? rain[o + j] : mix(oldRain[o + j], rain[o + j], k); }
    }
    list.forEach((m, i) => bubbles.set(i, at, i * FIELDS, m.solved, m.tone));
    bubbles.sharp(mine ? mine.i : t < T.rain + 0.6 || t > T.open ? 0 : bubbles.now ?? -1);
    const M = drops.instanceMatrix.array, C = drops.instanceColor.array;
    for (let i = 0; i < DROPS; i++) { const o = i * 6, j = i * 16, r = rain[o + 3], st = rain[o + 4]; M[j] = M[j + 10] = r / Math.sqrt(st); M[j + 5] = r * st ** 0.9; M[j + 15] = 1; M[j + 12] = rain[o]; M[j + 13] = rain[o + 1]; M[j + 14] = rain[o + 2]; c.copy(cold).lerp(hot, rain[o + 5]).toArray(C, i * 3); }
    drops.instanceMatrix.needsUpdate = drops.instanceColor.needsUpdate = true;
    bubbles.done();

    const rest = 1 - smooth(T.open, T.open + 0.8, t);
    CARS.forEach((car, i) => {
      const a = t - land[i], hit = a > 0 && a < 1.6 ? dent(a, 5, 17) : 0, blink = (a > 0 && a < 0.24) || (a > 0.42 && a < 0.68) || (t > T.done && t < T.done + 0.25) || (t > T.done + 0.45 && t < T.done + 0.7) ? 1 : 0;
      cars.set(i, car.x, car.z, car.turn, 0.022 * Math.abs(hit), 0.03 * hit, a > 0 ? smooth(0, 0.3, a) * rest : 0, blink, car.days ? 0 : easeInOut((a - 0.25) / 0.8) * (1 - easeInOut((t - T.open) / 0.8)));
    });
    for (let i = 0; i < 2; i++) { const [x, z, a] = street((s * 0.42 + i * 3.1 + 0.6) % 6.1); cars.set(CARS.length + i, x, z, a, 0, 0, 1); }
    cars.done();
    bookings.pose(t, land); bookings.settle(t, leave);
    desk.pose(s, smooth(T.desk - 1, T.desk, t) * (1 - smooth(T.desked, T.desked + 1, t)));
    clock();
  }

  function look() {
    let there = null;
    view.place(t, there, thud(t - T.done));
    const cam = view.now, d = view.distance, wide = smooth(1.2, 4, cam[6]);
    studio.mist(d + mix(0.7, 2.5, wide), d + mix(7, 19, wide)); bookings.mist(d + mix(0.7, 2.5, wide), d + mix(7, 19, wide));
    const close = curtain(t, T.done, T.open);
    studio.alone(close, clearRadius(width), 0, NUMBER_Z);
    studio.light(mix(cam[0], 0, wide), mix(0.6, 1.4, wide), mix(cam[2], 0.3, wide * (1 - smooth(T.last - 2, T.done, t))), mix(1.7, narrow ? 4.4 : 4.6, wide));
  }

  function draw() {
    look(); pose();
    wet.look(hidden, smooth(T.rain, T.rain + 1.2, t) * (1 - smooth(T.go + 0.6, T.go + 2.5, t)), lived());
    studio.draw();
    wet.after();
  }

  return {
    play(dt) { t += dt; if (t >= T.loop) { t -= T.loop; mine = null; } sought += dt; view.play(dt); draw(); },
    at(time) { t = time; sought = SEEK; view.settle(); draw(); },
    get time() { return t; },
    get counts() { return countsAt(list, t); },
    get caption() { return CAPTIONS.find(([s]) => t >= s)[1]; },
    press() { view.cut(); seek(SEND); },
    look(k) { view.place(t, k); view.settle(); const keep = view.place; view.place = (a, b, j) => keep(a, k ?? b, j); draw(); view.place = keep; },
    grab: view.grab, drag: view.drag, release: view.release,
    setDark: studio.setDark, warm: studio.warm,
    size(w, h, ratio) { studio.size(w, h, ratio, narrow ? 0.055 : 0); wet.size(w, h, ratio); },
    stats: () => ({'draw calls': studio.renderer.info.render.calls, triangles: studio.renderer.info.render.triangles}),
    dispose() { bubbles.dispose(); bookings.dispose(); wet.dispose(); studio.dispose(); },
  };
}
