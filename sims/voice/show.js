// The show: the sea, the bell, the visitors, the week and the light. The film is a pure function of its time t. When the
// visitor of the page rings (the button, the bell, a question, an hour), the film waits at a calm moment, the light goes to
// the hour of that ring, and the answer runs on a clock of its own. Then the film goes on.
import * as THREE from 'three';
import {clearRadius, curtain, thud} from '../shared-cards/number.js';
import {createView} from '../shared-cards/view.js';
import {createBell} from './bell.js';
import {createBubbles, flight} from './bubbles.js';
import {cameraKeys, reading} from './camera.js';
import {createDesk, wordAt} from './desk.js';
import {createHeavens} from './heavens.js';
import {createHours} from './hours.js';
import {ASKS, REPLY, RUSH, T, TALK, VISITS, WEEK, clamp, countsAt, easeInOut, hourAt, hourPlace, mix, place as placeOf, smooth, two} from './model.js';
import {createPlace} from './place.js';
import {RIPPLE, SHOUT, createSea, voices} from './sea.js';
import {createSound} from './sound.js';

const CAPTIONS = [
  [T.home - 0.9, ''],
  [T.land, '168 hours a week. The desk never closes.'],
  [T.week, ''],
  [T.lapse + 0.2, 'Day after day, hour after hour.'],
  [ASKS[2].hit + wordAt(2), TALK[2].say],
  [T.dark + 0.4, 'Three at night. Omar is asleep.'],
  [ASKS[1].hit + 2.6, 'The meeting books itself.'],
  [ASKS[1].hit + REPLY, TALK[1].say],
  [ASKS[0].hit + wordAt(0), TALK[0].say],
  [0, 'A visitor asks. The desk answers.'],
];
const SWEEP = 0.95; // seconds the light and the blocks take to get somewhere else
const CALM = [[ASKS[1].hit - 0.8, ASKS[1].hit - 0.82], [T.three, T.three], [99, T.lapse - 0.1]]; // before this moment of the film: wait at that one
const RUSHERS = [3, 4, 5, 7, 0, 4, 3, 7, 5];

export function createShow({canvas, dark = false, coarse = false, narrow = false}) {
  const P = placeOf(narrow), place = createPlace(canvas, P, {dark, coarse}), sea = createSea(place, P), bell = createBell(place, sea, P);
  const bubbles = createBubbles(place, sea, voices), hours = createHours(place, P), heavens = createHeavens(place, P), sound = createSound();
  const scale = narrow ? 0.7 : 1, desk = createDesk({P, sea, bell, bubbles, scale}), view = createView(place, {keys: cameraKeys(P, hours.width), loop: T.loop});
  const F = [0, 0, 0, 0, 0, 0], k2 = P.sea / 2.4, spotX = narrow ? 1.3 : 1.42, spots = [[-spotX * k2, -0.9 * k2], [spotX * k2, -0.85 * k2]];
  const film = ASKS.map((q, i) => ({...q, spot: spots[i ? 1 : 0], loud: i === 2 ? 0.46 : 0.34, high: i ? 3.2 : 0.42}));
  const mouse = {x: 0, y: 0, on: false, k: 0}, hit = new THREE.Vector3(), caster = new THREE.Raycaster();
  let t = 0, skip = -1, clock = 0, turn = 0; // skip: rings of the film before this moment are over; clock: runs always; turn: the next visit
  let guest = null, list = []; // guest: the ring that is going on, asked for by the visitor of the page; list: all of them that still show
  const now = {hour: 9, haste: 0, studio: 0, end: 0, down: 0}, was = {...now};
  let swept = SWEEP, dayWas = 1;

  /** From here the light and the blocks travel to their new place instead of jumping. */
  function sweep() { Object.assign(was, now); was.hour = now.hour % 24; hours.keep(); swept = 0; }

  function ring(talk, hour, week = -1) {
    const at = clock + (guest ? 0.85 : 1.05), i = turn % 2;
    if (!guest) { // the film steps back: what it was doing ends with this ring
      const old = film.filter((r) => r.hit >= skip && t > r.hit - 0.2 && t < r.gone + 1);
      list.push(...old.map((r) => ({...r, hit: clock - (t - r.hit), gone: Math.min(at + 0.1, clock + r.gone - t), wipe: Math.min(at, clock + r.wipe - t)})));
      sweep();
      t = skip = CALM.find(([before]) => t < before)[1];
    } else { sweep(); guest.wipe = at; guest.gone = at + 0.1; }
    view.cut();
    guest = {talk, hour, week, hit: at, gone: 1e9, wipe: 1e9, slot: 2 + i, spot: spots[i], loud: 0.42, high: 3.2};
    list.push(guest);
    turn++;
  }
  function leave() {
    if (!guest) return;
    guest.gone = clock; guest.wipe = clock;
    sweep(); view.cut();
    guest = null;
  }
  const press = () => { const v = VISITS[turn % VISITS.length]; ring(v.talk, v.hour); };

  /** What lies under a point of the picture: {talk}, {hour}, {bell} or null. */
  function under(px, py) {
    const ray = view.ray(px, py);
    caster.ray.copy(ray);
    const b = caster.intersectObjects(bubbles.solids.filter((m) => m.parent.visible), false)[0];
    if (b) return {talk: bubbles.solids.indexOf(b.object)};
    if (now.down < 0.5 && ray.distanceSqToPoint(hit.set(0, P.bell * 0.45, P.desk)) < (P.bell * 0.9) ** 2) return {bell: true};
    if (now.end > 0.05 || (t > T.week && !guest)) return null;
    const k = (P.cube * 0.7 - ray.origin.y) / ray.direction.y, x = ray.origin.x + ray.direction.x * k, z = ray.origin.z + ray.direction.z * k;
    let best = P.cube * (coarse ? 1.1 : 0.85), hour = -1;
    for (let i = 0; i < WEEK; i++) { const q = hourPlace(i, P), d = Math.hypot(q.x - x, q.z - z); if (d < best) { best = d; hour = i; } }
    return hour < 0 ? null : {hour};
  }
  function tap(px, py) {
    const u = under(px, py);
    if (!u) return;
    if (u.bell) press();
    else if (u.talk !== undefined) ring(u.talk, now.hour % 24);
    else ring(VISITS[turn % VISITS.length].talk, (u.hour % 24) + 0.5, u.hour);
  }

  function draw() {
    const out = desk.blank(), e = easeInOut(swept / SWEEP);
    bubbles.begin();
    for (const r of list) desk.serve(r, clock, out);
    if (!guest) {
      film.forEach((r, i) => { if (r.hit >= skip || t > T.open) desk.serve(r, i === 0 && t > T.open ? t - T.loop : t, out); });
      if (t > T.three && t < ASKS[2].hit + 1.8) out.words.push([0, t - T.three, t - ASKS[2].hit, desk.tall * 0.9, -1]);
      sea.write(0, t < T.dark - 1 || t > T.open ? TALK[0].word : '03:00');
      sea.write(1, t < T.three ? TALK[1].word : TALK[2].word);
      RUSH.forEach((at, i) => {
        const s = t - at, a = i * 2.4 + 0.6;
        if (s > -0.6 && s < 1.6) { flight(s, bell.top + 0.035, [1.6 * k2 * Math.sin(a), 1.25 * k2 * Math.cos(a)], 0.75, F, 2.4, P.desk); bubbles.show(RUSHERS[i], F[0], F[1], F[2], 0.15 * Math.sin(a), F[3], scale * 0.86, F[4]); }
        if (s > 0) { out.ring = Math.min(out.ring, s); out.waves.push([s, SHOUT, 0.3, 1]); }
      });
      if (t > T.land) out.waves.push([t - T.land, RIPPLE, 0.1, 0]);
    } else sea.write(guest.slot, TALK[guest.talk].word);

    // the light of the moment; after a jump it runs there, always forward through the day
    const film24 = guest ? guest.hour : hourAt(t);
    now.haste = smooth(T.lapse, T.lapse + 0.7, t) * (1 - smooth(T.week - 0.8, T.week, t));
    now.studio = smooth(T.week - 0.9, T.week + 0.6, t) * (1 - smooth(T.open, T.loop - 0.2, t));
    now.end = curtain(t, T.land, T.open);
    now.down = smooth(T.week - 0.3, T.week + 0.7, t) * (1 - smooth(T.open + 0.6, T.loop - 0.5, t));
    now.hour = e < 1 ? was.hour + ((((film24 - was.hour) % 24) + 24) % 24) * e : film24;
    if (e < 1) for (const k of ['haste', 'studio', 'end', 'down']) now[k] = mix(was[k], now[k], e);

    view.place(t, guest ? reading(P) : null, guest ? 0 : thud(t - T.land));
    const cam = view.now, close = 1 - smooth(3.6, 6, cam[5] / (narrow ? 0.62 : 1));
    const {day, high} = place.light(now.hour, now.haste, now.studio, cam[0] * close, 0.4, cam[2] * close * 0.6, mix(narrow ? 3.5 : 4.9, P.sea * 1.12, close)), night = 1 - day;
    dayWas = day;
    if (mouse.k > 0.01) { const r = view.ray(mouse.x, mouse.y), k = (0.05 - r.origin.y) / r.direction.y; if (k > 0) out.dents.push([r.origin.x + r.direction.x * k, r.origin.z + r.direction.z * k, 0.1 * mouse.k, 0.2]); }
    sea.set(out.waves.filter((w) => w[0] > 0 && w[0] < 4.6).sort((a, b) => b[0] - a[0]).slice(-8), out.words, clock, 0.15 + 1.35 * night);
    sea.press(out.dents.slice(-5));
    place.air.hot.value = night * 0.14 * Math.max(0, ...out.waves.filter((w) => w[3] && w[0] > 0).map((w) => smooth(0, 0.9, w[0]) * (1 - smooth(1.6, 4.2, w[0]))));
    bell.pose(out.ring, now.down, night);
    bubbles.night(night);
    hours.pose(t, {meets: out.meets, night, pull: guest?.week ?? -1, pulled: guest ? smooth(0, 0.5, clock - guest.hit + 1) : 0, plain: now.end}, e);
    heavens.pose(day, high, now.end, clock);
    place.mist(view.distance + 2.5, view.distance + 17);
    place.alone(now.end, clearRadius(hours.width));
    place.draw();
  }

  // what makes a sound, on the clock of the film
  const cues = [
    ...film.flatMap((r) => [[r.hit, () => sound.bell()], [r.hit + REPLY, () => sound.answer(r.talk)], [r.hit + wordAt(r.talk), sound.word]]),
    ...RUSH.map((at, i) => [at, () => sound.bell(0.45 + 0.05 * i)]),
    ...hours.list.filter((h) => h.k % 2 === 0).map((h) => [h.end, () => sound.tick(h.c.y / 7)]), [T.land, sound.thud],
  ].sort((a, b) => a[0] - b[0]);
  const hear = (from, to) => { if (sound.on) for (const [at, play] of cues) if (at > from && at <= to && at >= skip) play(); };

  return {
    play(dt) {
      sound.button(canvas, narrow);
      const before = clock, t0 = t;
      clock += dt; swept += dt;
      view.play(dt);
      if (guest) {
        const crossed = (at) => before < guest.hit + at && clock >= guest.hit + at;
        if (crossed(0)) sound.bell();
        if (crossed(REPLY)) sound.answer(guest.talk);
        if (crossed(wordAt(guest.talk))) sound.word();
        if (clock > guest.hit + 5.4 && !view.held) leave();
      } else {
        t += dt;
        hear(t0, t);
        if (t >= T.loop) { t -= T.loop; skip = -1; }
      }
      list = list.filter((r) => clock < Math.max(r.gone + 1.3, r.hit + 4.6, r.wipe + 2));
      mouse.k += ((mouse.on && !view.held ? 1 : 0) - mouse.k) * Math.min(1, dt * 7);
      draw();
    },
    /** Jumps to one moment and draws it (stills, tests). */
    at(time) { t = time; clock = time; skip = -1; guest = null; list = []; swept = SWEEP; view.settle(); draw(); },
    get time() { return t; },
    get counts() { return countsAt(t); },
    get caption() {
      if (!guest) return CAPTIONS.find(([s]) => t >= s)[1];
      return clock < guest.hit + REPLY ? `${guest.week < 0 ? '' : `${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][Math.floor(guest.week / 24)]}, `}${two(Math.floor(guest.hour))}:00. Somebody rings.` : TALK[guest.talk].say;
    },
    get guest() { return guest; }, get light() { return {hour: now.hour, day: dayWas}; },
    press, tap, leave, under, over: (x, y) => !!under(x, y),
    grab: view.grab, drag: view.drag, release: view.release,
    hover(x, y, on) { mouse.x = x; mouse.y = y; mouse.on = on; },
    setDark: place.setDark, warm: place.warm, sound,
    size(w, h, ratio) { place.size(w, h, ratio, narrow ? 0.055 : 0); },
    stats: () => ({'draw calls': place.renderer.info.render.calls, triangles: place.renderer.info.render.triangles, beads: sea.count}),
    dispose() { sound.dispose(); sea.dispose(); bubbles.dispose(); hours.dispose(); place.dispose(); },
  };
}
