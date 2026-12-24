// The show: puts the sea, the bell, the visitors, the week and the light together. The film is a pure function of its time t.
// What a visitor rings (the button, a question, an hour) runs on a second clock and is laid over the film.
import {clearRadius, curtain, thud} from '../shared-cards/number.js';
import {createView} from '../shared-cards/view.js';
import {createBell} from './bell.js';
import {createBubbles, flight} from './bubbles.js';
import {cameraKeys, reading} from './camera.js';
import {createHeavens} from './heavens.js';
import {createHours} from './hours.js';
import {ASKS, REPLY, RUSH, T, TALK, WEEK, clamp, countsAt, easeInOut, hourAt, hourPlace, mix, place as placeOf, smooth} from './model.js';
import {createPlace} from './place.js';
import {RIPPLE, SHOUT, createSea, voices} from './sea.js';

const CAPTIONS = [
  [T.home - 0.9, ''],
  [T.land, '168 hours in a week. The desk is there for every one.'],
  [T.week, ''],
  [T.lapse + 0.2, 'Day after day, hour after hour.'],
  [ASKS[2].hit + REPLY, TALK[2].say],
  [T.dark + 0.4, 'Three at night. Omar is asleep.'],
  [ASKS[1].hit + 2.5, 'The meeting books itself.'],
  [ASKS[1].hit + REPLY, TALK[1].say],
  [ASKS[0].hit + REPLY, TALK[0].say],
  [0, 'A visitor asks. The front desk answers by itself.'],
];

export function createShow({canvas, dark = false, coarse = false, narrow = false}) {
  const P = placeOf(narrow), place = createPlace(canvas, P, {dark, coarse}), sea = createSea(place, P), bell = createBell(place, sea, P);
  const bubbles = createBubbles(place, sea, voices), hours = createHours(place, P), heavens = createHeavens(place, P);
  const view = createView(place, {keys: cameraKeys(P, hours.width), loop: T.loop});
  const scale = narrow ? 0.74 : 1, F = [0, 0, 0, 0, 0, 0], k2 = P.sea / 2.4;
  const spots = [[-1.42, -0.9], [1.4, -0.85], [-1.42, -0.85]].map(([x, z]) => [x * k2, z * k2]);
  let t = 0;

  const film = ASKS.map((q, i) => ({...q, spot: spots[i], loud: i === 2 ? 0.46 : 0.34, high: i ? 3.2 : 0.42}));

  /** One visitor: the bubble, the ripple of the bell, the wave of the answer, the words behind it. now: its own clock. */
  function serve(r, now, out) {
    const s = now - r.hit, q = TALK[r.talk];
    if (s > -2.4 && now < r.gone + 1.2) {
      const booked = q.meet !== undefined;
      flight(s, bell.top + 0.035, r.spot, booked ? 99 : r.gone - r.hit, F, r.high, P.desk);
      let [x, y, z, tilt, nod] = F, size = scale;
      if (F[5] > 0) y += 0.05 + sea.heightAt(x, z) * 0.9;
      if (booked && s > 2.35) { // off to its hour in the week
        const u = clamp((s - 2.35) / 0.8), to = hourPlace(q.meet, P), k = smooth(0, 1, u) * 0.4 + u * 0.6, top = P.cube * (0.58 + 0.5 * (1 - u));
        x = mix(x, to.x, k); z = mix(z, to.z, k); y = mix(y, top, u * u) + 4 * u * (1 - u) * 0.75; tilt += 0.25 * Math.sin(Math.PI * u);
        const l = s - 3.15;
        if (l > 0) { tilt = -0.16 * Math.exp(-3 * l) * Math.sin(9 * l); y = P.cube * (0.58 - 0.16 * Math.exp(-7 * l) * Math.cos(16 * l) + 0.16); }
        out.meets.push({hour: q.meet, k: smooth(0, 0.12, l), s: Math.max(0, l)});
        if (now > r.gone) { // its hour has come: it leaves
          const d = now - r.gone; y += 7 * d * d; }
        size *= mix(1, 0.86, u);
      } else if (F[5] > -0.05) out.dents.push([x, z, 0.035 * clamp(1 - (now - r.gone) * 2), 0.13]);
      bubbles.show(r.talk, x, y, z, clamp(-x * 0.1, -0.2, 0.2) + 0.04, tilt, size, nod);
    }
    if (s > 0) {
      out.ring = Math.min(out.ring, s);
      out.waves.push([s, RIPPLE, 0.075, 0], [s - REPLY, r.talk, r.loud, 1]);
      if (s > REPLY && now < r.wipe + 1.6) out.words.push([r.slot, s - REPLY - voices[r.talk].long, now - r.wipe, 0.11 * k2, 1]);
    }
  }

  function draw() {
    const out = {waves: [], words: [], dents: [], meets: [], ring: 99};
    bubbles.begin();
    film.forEach((r, i) => serve(r, i === 0 && t > T.open ? t - T.loop : t, out));
    if (t > T.three && t < ASKS[2].hit + 1.6) out.words.push([0, t - T.three, t - ASKS[2].hit, 0.1 * k2, -1]);
    sea.write(0, t < T.dark - 1 ? TALK[0].word : '03:00');
    sea.write(1, t < T.three ? TALK[1].word : TALK[2].word);
    RUSH.forEach((hit, i) => {
      const s = t - hit, talk = [3, 4, 5, 7, 0, 4, 3, 7, 5][i], a = i * 2.4 + 0.6;
      if (s > -0.45 && s < 1.6) { flight(s, bell.top + 0.035, [1.6 * k2 * Math.sin(a), 1.25 * k2 * Math.cos(a)], 0.75, F, 2.4, P.desk); bubbles.show(talk, F[0], F[1], F[2], 0.15 * Math.sin(a), F[3], scale * 0.86, F[4]); }
      if (s > 0) { out.ring = Math.min(out.ring, s); out.waves.push([s, SHOUT, 0.3, 1]); }
    });
    if (t > T.land) out.waves.push([t - T.land, RIPPLE, 0.1, 0]);

    const h = hourAt(t), haste = smooth(T.lapse, T.lapse + 0.7, t) * (1 - smooth(T.week - 0.8, T.week, t)), studio = smooth(T.week - 0.9, T.week + 0.6, t) * (1 - smooth(T.open, T.loop - 0.2, t));
    view.place(t, null, thud(t - T.land));
    const cam = view.now, close = 1 - smooth(3.6, 6, cam[5] / (narrow ? 0.62 : 1));
    const {day, high} = place.light(h, haste, studio, mix(0, cam[0], close), 0.4, mix(0, cam[2], close) * 0.6, mix(narrow ? 3.5 : 4.9, P.sea * 1.12, close));
    const night = 1 - day, end = curtain(t, T.land, T.open);
    sea.set(out.waves.filter((w) => w[0] > 0 && w[0] < 4.6).slice(-8), out.words, t, 0.15 + 1.35 * night);
    sea.press(out.dents);
    place.air.hot.value = night * 0.14 * Math.max(0, ...out.waves.filter((w) => w[3] && w[0] > 0).map((w) => smooth(0, 0.9, w[0]) * (1 - smooth(1.6, 4.2, w[0]))));
    bell.pose(out.ring, smooth(T.week - 0.3, T.week + 0.7, t) * (1 - smooth(T.open + 0.6, T.loop - 0.5, t)), night);
    bubbles.night(night);
    hours.pose(t, {meets: out.meets, night});
    heavens.pose(day, high, Math.max(end, smooth(T.week, T.last, t) * 0) , t);
    place.mist(view.distance + 2.5, view.distance + 17);
    place.alone(end, clearRadius(hours.width));
    place.draw();
  }

  return {
    play(dt) { t = (t + dt) % T.loop; view.play(dt); draw(); },
    at(time) { t = time; view.settle(); draw(); },
    get time() { return t; },
    get counts() { return countsAt(t); },
    get caption() { return CAPTIONS.find(([s]) => t >= s)[1]; },
    press() { view.cut(); t = 0; },
    grab: view.grab, drag: view.drag, release: view.release,
    setDark: place.setDark, warm: place.warm,
    size(w, h, ratio) { place.size(w, h, ratio, narrow ? 0.055 : 0); },
    stats: () => ({'draw calls': place.renderer.info.render.calls, triangles: place.renderer.info.render.triangles, beads: sea.count}),
    dispose() { sea.dispose(); bubbles.dispose(); hours.dispose(); place.dispose(); },
    WEEK, reading, easeInOut,
  };
}
