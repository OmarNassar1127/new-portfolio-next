// The show: puts the town, the messages and the camera on the stage, and lets the visitor in. The story itself is a pure
// function of its time; what the visitor does (turn it, send a message, follow one) is laid over it.
import * as THREE from 'three';
import {CELL, curtain, thud} from '../shared-cards/number.js';
import {createStudio} from '../shared-cards/studio.js';
import {clamp, dent, easeInOut, easeOut, mix, smooth} from '../shared-cards/util.js';
import {createView} from '../shared-cards/view.js';
import {createApp} from './app.js';
import {createBookings} from './bookings.js';
import {createBubbles} from './bubbles.js';
import {cameraKeys} from './camera.js';
import {createCars} from './cars.js';
import {buildCity} from './city.js';
import {createGuest} from './guest.js';
import {createDesk} from './desk.js';
import {T, TOTAL, countsAt, createMessages} from './model.js';
import {createSigns} from './signs.js';
import {DROPS, FIELDS, FLIGHT, NUMBER_Z, RISE, SEND, createStory, drive} from './story.js';
import {FIRST} from './texts.js';
import {BACK, CARS, DESK, FLOOR, TURN, place} from './town.js';
import {createWet} from './wet.js';

const CAPTIONS = [
  [T.done + 0.1, '73 of every 100 never need a person.'],
  [T.landed - 0.1, 'The other 27 go to a person, with the email ready.'],
  [T.go, 'It solves 73 of the 100 alone.'],
  [T.stop + 0.5, 'The agent answers them all at once.'],
  [T.rain + 0.4, 'This goes on all day, in Dutch and English.'],
  [T.set - 0.1, 'One day longer. The booking is changed.'],
  [T.check, 'The agent checks if the car is free.'],
  [0, 'A customer asks in the app.'],
];
const SEEK = 0.7; // seconds things take to get somewhere else after a jump in time

export function createShow({canvas, dark = false, coarse = false, narrow = false, lang = 'en'}) {
  const words = FIRST[lang] ?? FIRST.en;
  const studio = createStudio(canvas, {dark, coarse}), city = buildCity(studio, coarse), cars = createCars(studio, coarse), desk = createDesk(studio), app = createApp(studio, coarse, words), bookings = createBookings(studio, words.days);
  const model = createMessages(narrow, lang), {list} = model, N = list.length, big = narrow ? 1.04 : 0.9, bubbles = createBubbles(studio, list, {coarse, big}), story = createStory(model, bubbles.widths, big, narrow);
  const floor = studio.scene.children.filter((o) => o.isMesh && !o.isInstancedMesh && o.geometry.type === 'PlaneGeometry'), signs = createSigns(studio, list, coarse, words.bill), wet = createWet(studio, city.plate, app, coarse), hidden = [city.plate, city.knobs, desk.group, ...floor];
  floor.forEach((o) => { o.position.y = FLOOR; }); // the paper lies under the phone
  const width = 18.2 * CELL, home = place(DESK.x, DESK.z), view = createView(studio, {keys: cameraKeys(list[0].hang, home, width, narrow, story), loop: T.loop});
  const at = new Float32Array(N * FIELDS), old = new Float32Array(N * FIELDS), rain = new Float32Array(DROPS * 6), oldRain = new Float32Array(DROPS * 6), D = new Float32Array(6);
  const guest = createGuest(model, story, narrow), ofCar = CARS.map((c) => list.find((m) => m.goal.car === c.i)), number = place(0, NUMBER_Z), land = [], leave = [], lift = new Float32Array(N), mouse = {x: 0, y: 0, on: false, k: 0};
  /** When the piece of a message goes to the number. */
  const goes = (m) => { const closer = guest.mine?.solved ? guest.mine : list[0]; return m === closer ? list[0].end - 1.7 : m === list[0] ? closer.end - FLIGHT : m.end - FLIGHT; };
  const times = () => ofCar.forEach((m, i) => { land[i] = m ? m.land : 99; leave[i] = m ? goes(m) + 0.05 : 99; });
  let t = 0, sought = SEEK, along = false, step = 1; // step: seconds since the last picture; along: the camera goes with the visitor's message
  times();

  // the drops: dark steel in the rain, orange as the three dots of somebody who types
  const dropMat = studio.misty(new THREE.MeshPhysicalMaterial({roughness: 0.3, metalness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.15, emissive: '#fff', emissiveIntensity: 0.3})), drops = studio.many(new THREE.SphereGeometry(1, coarse ? 12 : 18, coarse ? 8 : 12), dropMat, DROPS), cold = new THREE.Color(), hot = new THREE.Color(), c = new THREE.Color(), m4 = new THREE.Matrix4();
  { const first = dropMat.onBeforeCompile; dropMat.onBeforeCompile = (s) => { first(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;'); }; dropMat.customProgramCacheKey = () => 'drop'; }
  drops.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(DROPS * 3), 3);
  studio.onLook((look) => { cold.set(look.dark ? '#d5d4cc' : '#2a2a28'); hot.set(look.piece.real); });

  // the hands of the church clock run through the day while it rains, and stand still when the rain does
  const hands = [0.19, 0.13].map((l) => { const g = new THREE.BoxGeometry(0.022, l, 0.014); g.translate(0, l * 0.42, 0); return studio.many(g, studio.mats.steel, 2, {cast: false}); }), dial = studio.many(new THREE.CylinderGeometry(0.215, 0.215, 0.02, 40).rotateX(Math.PI / 2), studio.misty(new THREE.MeshStandardMaterial({color: '#efeee8', roughness: 0.6})), 2);
  function clock() {
    const run = t < T.rain ? 0 : Math.min(t, T.stop) - T.rain - 0.5 * smooth(T.stop - 0.4, T.stop, t) * 0.2, hour = 9.2 + run * 2.6 + (t > T.go ? (t - T.go) * 0.35 : 0);
    for (let k = 0; k < 2; k++) { const a = TURN + (k * Math.PI) / 2, x = city.tower.x + Math.sin(a) * city.tower.r, z = city.tower.z + Math.cos(a) * city.tower.r; m4.makeRotationY(a).setPosition(x + Math.sin(a) * 0.006, city.tower.y, z + Math.cos(a) * 0.006); dial.setMatrixAt(k, m4); hands.forEach((h, i) => { m4.makeRotationY(a).multiply(new THREE.Matrix4().makeRotationZ(-(i ? hour / 12 : hour) * 2 * Math.PI)).setPosition(x + Math.sin(a) * (0.024 + i * 0.006), city.tower.y, z + Math.cos(a) * (0.024 + i * 0.006)); h.setMatrixAt(k, m4); }); }
    for (const h of [...hands, dial]) h.instanceMatrix.needsUpdate = true;
  }

  // a town full of surfaces: a little less fine shade on each keeps it smooth (light.js asks for 20 looks per point)
  if (!coarse) studio.scene.traverse((o) => { for (const m of [o.material].flat()) if (m?.defines?.SHADOW_TAPS) m.defines.SHADOW_TAPS = 13; });

  const seek = (to) => { old.set(at); oldRain.set(rain); sought = 0; t = to; };
  /** The seconds that count for things that only move while time runs: they stop with the rain. */
  const lived = () => (t < T.stop ? t : t < T.go ? T.stop + 0.12 * (1 - Math.exp(-(t - T.stop) / 0.12)) : t - T.go + T.stop + 0.12);

  /** The pointer keeps the rain off, like a hand. */
  function part() {
    const {origin: o, direction: d} = view.ray(mouse.x, mouse.y), reach = 0.3 * mouse.k;
    for (let i = 0; i < DROPS; i++) { const j = i * 6; if (rain[j + 5] > 0.3) continue; const x = rain[j] - o.x, y = rain[j + 1] - o.y, z = rain[j + 2] - o.z, s = x * d.x + y * d.y + z * d.z, ex = x - d.x * s, ey = y - d.y * s, ez = z - d.z * s, r = Math.hypot(ex, ey, ez), g = (reach * Math.exp(-r * r / 0.12)) / (r + 0.05); rain[j] += ex * g; rain[j + 1] += ey * g * 0.4; rain[j + 2] += ez * g; }
  }

  /** The visitor's message on its way: from the button (right below, on a phone in the middle) up to the middle of the picture. */
  function rise() {
    const m = guest.mine;
    if (!m?.sent || t > SEND + RISE) return;
    const k = easeOut((t - SEND) / RISE), [hx, hy, hz] = m.hang, {origin: o, direction: d} = view.ray(mix(narrow ? 0.5 : 0.82, 0.5, k), mix(0.84, 0.44, k)), end = narrow ? 3.4 : 2.7, roof = d.y < 0 ? (o.y - 0.62) / -d.y : 99, want = mix(end * 0.8, Math.hypot(hx - o.x, hy - o.y, hz - o.z), smooth(0.4, 1, k)), far = Math.min(roof, want); // always above the cars
    m.near = far / want; // closer by, so made smaller: it looks the same
    m.from = [o.x + d.x * far, o.y + d.y * far, o.z + d.z * far];
  }

  function pose() {
    rise();
    const e = clamp(sought / SEEK), k = easeInOut(e), az = view.azimuth, tip = view.now[4], s = lived();
    for (let i = 0; i < N; i++) story.message(list[i], t, az, tip, guest.mine, at, i * FIELDS);
    guest.clear(at, studio.camera, along && t < guest.mine.land - 0.2, step);
    for (let i = 0; i < N; i++) if (lift[i] > 0.01) at[i * FIELDS + 14] *= 1 + 0.13 * lift[i];
    for (let i = 0; i < DROPS; i++) { story.drop(i, t, az, tip, at, D); rain.set(D, i * 6); }
    if (e < 1) {
      for (let i = 0; i < N; i++) { if (guest.mine?.sent && guest.mine.i === i && t < T.stop) continue; const o = i * FIELDS, a = old[o + 14] < 0.01, b = at[o + 14] < 0.01; let dot = 0; for (let j = 3; j < 7; j++) dot += old[o + j] * at[o + j]; for (let j = 0; j < FIELDS; j++) { if (j === 14) at[o + j] = mix(old[o + j], at[o + j], k); else if (a) continue; else if (b) at[o + j] = old[o + j]; else at[o + j] = mix(j > 2 && j < 7 && dot < 0 ? -old[o + j] : old[o + j], at[o + j], k); } if (at[o + 12] > 0) at[o + 12] *= smooth(0.85, 1, at[o + 7] / (Math.min(...bubbles.widths[i]) * big)); } // no letters on a piece that is too small for them
      for (let i = 0; i < DROPS; i++) { const o = i * 6, a = oldRain[o + 3] < 1e-4; for (let j = 0; j < 6; j++) rain[o + j] = a && j !== 3 ? rain[o + j] : mix(oldRain[o + j], rain[o + j], k); }
    }
    if (mouse.k > 0.01) part();
    list.forEach((m, i) => bubbles.set(i, at, i * FIELDS, m.solved, m.tone));
    bubbles.sharp(t < T.rain + 0.6 || t > T.open + 0.8 ? 0 : guest.mine ? guest.mine.i : -1);
    const M = drops.instanceMatrix.array, C = drops.instanceColor.array;
    for (let i = 0; i < DROPS; i++) { const o = i * 6, j = i * 16, r = rain[o + 3], st = rain[o + 4]; M[j] = M[j + 10] = r / Math.sqrt(st); M[j + 5] = r * st ** 0.9; M[j + 15] = 1; M[j + 12] = rain[o]; M[j + 13] = rain[o + 1]; M[j + 14] = rain[o + 2]; c.copy(cold).lerp(hot, rain[o + 5]).toArray(C, i * 3); }
    drops.instanceMatrix.needsUpdate = drops.instanceColor.needsUpdate = true;
    bubbles.done();

    const rest = 1 - smooth(T.open, T.open + 0.8, t), end = (t > T.done && t < T.done + 0.25) || (t > T.done + 0.45 && t < T.done + 0.7) ? 1 : 0;
    CARS.forEach((car, i) => {
      const a = t - land[i], hit = a > 0 && a < 1.6 ? dent(a, 5, 17) : 0, trip = car.job === 'door' || car.job === 'zone', b = a - (ofCar[i]?.goal.solved ?? 99);
      // two blinks: when the answer lands, and when a trip that could not end is over
      const blink = (a > 0 && a < 0.24) || (a > 0.42 && a < 0.68) || (b > 0.1 && b < 0.34) || (b > 0.52 && b < 0.78) ? 1 : end;
      const open = car.job === 'free' ? easeInOut((a - 0.25) / 0.8) * (1 - easeInOut((t - T.open) / 0.8)) : car.job === 'door' ? 1 - easeInOut((a - 0.8) / 0.42) * rest : 0;
      const shut = car.job === 'door' && a > 1.2 ? dent(a - 1.2, 8, 20) : 0, back = car.job === 'zone' ? drive(a) * rest : 0;
      cars.set(i, car.x, car.z - BACK * back, car.turn, 0.022 * Math.abs(hit) + 0.012 * Math.abs(shut), 0.03 * hit, trip ? (b > 0.8 ? 1 - rest : 1) : a > 0 ? smooth(0, 0.3, a) * rest : 0, blink, open);
    });
    cars.done();
    bookings.pose(t, land, leave);
    signs.pose(t, at, goes);
    app.pose(t);
    desk.pose(s, smooth(T.desk - 1, T.desk, t) * (1 - smooth(T.desked, T.desked + 1, t)));
    clock();
  }

  function look() {
    view.place(t, along ? guest.camera(t, at) : null, thud(t - T.done));
    const cam = view.now, d = view.distance, wide = smooth(1.2, 4, cam[6]), chat = Math.max(1 - smooth(T.fly - 0.3, T.fly + 1, t), smooth(T.rise, T.last, t)); // chat: the camera is at the end of the phone where the chat is
    // while the messages hang, what is far steps back: near ones to read, the rest as a crowd
    const air = smooth(T.stop, T.face + 0.8, t) * (1 - smooth(T.go + 0.2, T.go + 1.4, t)) * wide, fog = [d + mix(mix(0.7, 2.5, wide), -0.9, air), d + mix(mix(7, 19, wide), 7.6, air)];
    studio.mist(...fog); bookings.mist(...fog);
    const close = curtain(t, T.done, T.open);
    studio.alone(close, width / 2 + 0.25, number[0], number[1]);
    studio.light(mix(cam[0], mix(0, cam[0] * 0.75, chat), wide), mix(0.6, 1.2, wide), mix(cam[2], mix(0.6, cam[2] * 0.75, chat), wide), mix(1.7, 4.7, wide));
  }

  function draw() {
    look(); pose();
    wet.look(hidden, smooth(T.rain, T.rain + 1.2, t) * (1 - smooth(T.go + 0.6, T.go + 2.5, t)), lived());
    studio.draw();
    wet.after();
  }

  function depart(m, sent) {
    if (m === list[0]) { view.cut(); guest.back(); times(); along = false; seek(0); return; } // the car of the opening: its story once more
    if (m) guest.pick(m, sent); else guest.send();
    view.cut();
    times();
    along = true;
    seek(sent ? SEND : t);
  }
  function leave2() { if (!along) return; view.cut(); along = false; }
  /** What a tap at a point of the picture (0 to 1) would follow: [message, does it still have to be sent]. */
  function under(px, py) {
    const ray = view.ray(px, py), hanging = t > T.rain + 0.8 && t < T.go - 0.1, m = hanging ? guest.messageAt(ray, at, coarse ? 0.07 : 0.02) : null;
    if (m) return [m, false];
    const c = guest.carAt(ray, coarse ? 0.022 : 0.004);
    return c && [c, true];
  }

  return {
    play(dt) {
      // whoever follows one message waits a little less for the answer
      t += dt * (along && t > T.stop + 0.4 && t < T.flipAll ? 1.35 : 1);
      if (t >= T.loop) { t -= T.loop; guest.back(); times(); along = false; }
      if (along && t > guest.until) leave2();
      step = dt;
      sought += dt;
      view.play(dt);
      mouse.k += ((mouse.on && !view.held ? 1 : 0) - mouse.k) * Math.min(1, dt * 7);
      const h = mouse.on && !view.held && t > T.rain + 0.8 && t < T.go ? guest.messageAt(view.ray(mouse.x, mouse.y), at, 0.01) : null;
      for (let i = 0; i < N; i++) lift[i] += ((h?.i === i ? 1 : 0) - lift[i]) * Math.min(1, dt * 10);
      draw();
    },
    /** Jumps to one moment and draws it (stills, tests). */
    at(time) { t = time; sought = SEEK; if (!along || t < SEND) { along = false; guest.back(); times(); } step = 1; view.settle(); draw(); },
    get time() { return t; },
    /** The totals stand until the answers start to land; then they are counted again. */
    get counts() { return t < T.go ? TOTAL : countsAt(list, t); },
    get caption() { if (along) return guest.caption(t); const text = CAPTIONS.find(([s]) => t >= s)[1]; return guest.mine?.solved && guest.mine.sent && t > T.done + 0.1 ? 'The last block is your question.' : text; },
    get inside() { return false; },
    press() { depart(null, true); },
    tap(x, y) { const u = under(x, y); if (u) depart(...u); else leave2(); },
    over: (x, y) => !!under(x, y),
    leave: leave2,
    hover(x, y, on) { mouse.x = x; mouse.y = y; mouse.on = on; },
    /** For looking around while building: any camera, any moment. */
    look(k) { along = false; const keep = view.place; view.place = (a, b, j) => keep(a, k ?? b, j); view.settle(); draw(); view.place = keep; },
    /** For tests: the visitor's message at a moment. */
    ride(n, time) { if (typeof n === 'string') guest.pick(list.find((m) => m.q === n), true); else for (let i = 0; i < n; i++) guest.send(); times(); along = true; step = 1; t = time; sought = SEEK; view.settle(); draw(); draw(); },
    grab: view.grab, drag: view.drag, release: view.release,
    setDark: studio.setDark, warm: studio.warm,
    size(w, h, ratio) { studio.size(w, h, ratio, narrow ? 0.055 : 0); wet.size(w, h, ratio); },
    wall: story.wall,
    stats: () => ({'draw calls': studio.renderer.info.render.calls, triangles: studio.renderer.info.render.triangles}),
    dispose() { bubbles.dispose(); bookings.dispose(); signs.dispose(); app.dispose(); wet.dispose(); studio.dispose(); },
  };
}
