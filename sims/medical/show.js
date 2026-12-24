// The show: paper, room, scanner and file on one stage. The story is a pure function of its time; what the visitor does
// (blow through the paper, pull the pile crooked, open the file, stop the storm) is laid over it.
import * as THREE from 'three';
import {curtain, jump, thud} from '../shared-cards/number.js';
import {createStudio} from '../shared-cards/studio.js';
import {clamp, easeInOut, mix, smooth} from '../shared-cards/util.js';
import {createView} from '../shared-cards/view.js';
import {createBook, drawNumber} from './book.js';
import {cameraKeys, reading} from './camera.js';
import {T} from './film.js';
import {COVER, H, LEAF, PILE, RIGHT, TABLE, THICK, W, createSheets, frameAt} from './model.js';
import {createPaper} from './paper.js';
import {createReader} from './reader.js';
import {createRoom} from './room.js';
import {createScanner} from './scanner.js';
import {createSign} from './sign.js';
import {createWind} from './wind.js';

const CAPTIONS = [
  [T.open, ''],
  [T.back + 0.7, 'Tap the file to open it.'],
  [T.tap2 + 0.3, 'About one week. It was about 3 months.'],
  [T.last + 0.1, ''],
  [T.stacked + 0.3, 'A person checks it and signs.'],
  [T.face, 'The right ones become the file.'],
  [T.scan - 0.2, 'The AI reads every page.'],
  [T.freeze, ''],
  [T.peel + 0.6, 'Searching and writing by hand: about 3 months.'],
  [T.slap + 0.1, 'Not one page leaves the building.'],
  [0, 'Everything on paper about one medical device.'],
];
const LEFT = [1, 3, 0, 7, 9], RIGHTS = [4, 2, 5, 6, 8]; // what the open file shows, spread by spread
const SEEK = 0.8;

export function createShow({canvas, dark = false, coarse = false, narrow = false, lang = 'en'}) {
  const studio = createStudio(canvas, {dark, coarse}), model = createSheets(narrow, coarse), {sheets, N, room} = model;
  const number = drawNumber(), scan = {value: -1}, keep = {value: 1}, signed = {value: 0}, sign = createSign(studio, coarse, lang);
  const paper = createPaper(studio, N, {coarse, lang, number, scan, keep, sign: sign.tex, signed}), book = createBook(studio, number), glass = createRoom(studio, room), scanner = createScanner(studio);
  const view = createView(studio, {keys: cameraKeys(narrow), loop: T.loop}), reader = createReader(), wind = createWind(N, room, model.inside, (x, y, z) => glass.hit(x, y, z));
  const P = new Float32Array(11), Q = new Float32Array(11), now = new Float32Array(N * 11), old = new Float32Array(N * 11), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const hand = {x: 0.5, y: 0.5, dx: 0, dy: 0, down: false, on: false}, box = new THREE.Box3(), hitAt = new THREE.Vector3();
  let t = 0, sought = SEEK, idle = 0, held = 0, high = 0, oldHigh = 0, aspect = 1;

  /** The sheets of the file get the pages of the open file, or their own back. */
  const pages = (open) => sheets.forEach((p) => {
    const j = p.right ? RIGHT - 1 - p.leaf : 0, own = p === model.lastSheet;
    if (open && p.right) paper.page(p.i, own ? 40 : RIGHTS[(j + 4) % 5], LEFT[j % 5], 1, (p.leaf + 0.5) / RIGHT);
    else paper.page(p.i, own ? 40 : p.cell, p.back, p.right ? 1 : 0, p.right ? (p.leaf + 0.5) / RIGHT : 0);
  });
  pages(false);

  /** How high the scanner stands, and the cover under it. */
  function lift() {
    const low = PILE + LEAF, top = PILE + THICK + 0.95, closed = model.leafY(RIGHT - 1, t) + COVER;
    if (t < T.face + 0.2) return low + COVER;
    if (t < T.tap1 + 0.2) return mix(low + COVER, top, easeInOut((t - T.face - 0.2) / 1.3)) + 0.02 * Math.sin((t - T.face - 0.2) * 1.9);
    if (t < T.land) { const x = clamp((t - T.tap1 - 0.2) / (T.land - T.tap1 - 0.2)); return x < 0.68 ? mix(top, closed + 0.3, easeInOut(x / 0.68)) : mix(closed + 0.3, closed, ((x - 0.68) / 0.32) ** 2.4); }
    if (t < T.open) return closed;
    return mix(closed, low + COVER, smooth(T.open + 0.4, T.open + 1.6, t)) + 0.75 * Math.sin(Math.PI * clamp((t - T.open) / 1.9)) ** 1.2;
  }
  const inPile = (p) => p.right && t > p.lies && t < T.open + 0.5 * (1 - p.leaf / RIGHT);
  const hold = (i) => { // how much the wind may do
    const p = sheets[i];
    if (inPile(p) || p === model.lastSheet && t > T.freeze) return [900, 40];
    if (t < T.freeze || t > T.open) return [3.8, 2.1];
    if (t < (p.right ? T.face : p.let)) return [95, 7];
    return p.right ? [20, 5] : t > p.let + p.fall ? [7, 4] : [6, 2.4];
  };

  function draw() {
    const y = frameAt(t, room), power = smooth(T.scan - 0.25, T.scan + 0.1, t) * (1 - smooth(T.read, T.read + 0.4, t)), end = curtain(t, T.last + 0.4, T.open);
    scan.value = t < T.scan - 0.4 ? -1 : t < T.read + 0.02 ? y : 99;
    signed.value = t > T.open + 1 ? 0 : sign.done(t);
    keep.value = 1 - smooth(T.open + 0.3, T.loop - 0.2, t);
    const e = clamp(sought / SEEK), k = model.crooked(t), hop = jump(t - T.land, 0) * 0.3, thick = LEAF * model.loose(t);
    const o = reader.k, spine = -W / 2 + 0.232 * o;
    let top = -1, topRight = -1, topLeft = RIGHT; // the sheets that lie open to the eye
    for (const p of model.order) if (inPile(p)) { top = p.leaf; if (reader.turnOf(p.leaf) <= 0) topRight = p.leaf; else if (reader.turnOf(p.leaf) >= 1) topLeft = Math.min(topLeft, p.leaf); }
    for (const p of sheets) {
      const piled = inPile(p), a = o > 0 && p.right ? reader.turnOf(p.leaf) : 0;
      model.pose(p, t, P);
      if (p === model.lastSheet) sign.pen(t, P);
      if (piled && o > 0) reader.turning(p.leaf, spine, thick, P);
      if (e < 1) { // on its way from another moment
        const j = p.i * 11, u = smooth(0, 1, clamp(e * 1.4 - 0.4 * p.r));
        for (let n = 0; n < 11; n++) if (n < 3 || n > 6) P[n] = mix(old[j + n], P[n], u);
        qa.fromArray(old, j + 3).slerp(qb.fromArray(P, 3), u).toArray(P, 3);
        P[7] += 2 * Math.sin(Math.PI * u) * (p.r2 < 0.5 ? -1 : 1);
      }
      if (!piled) wind.move(p.i, P, p.right ? 0 : t > p.let + p.fall && t < T.open ? p.rest.y : 0);
      now.set(P, p.i * 11);
      const slip = p.right ? reader.slip(p.leaf) : 0;
      if (piled) { P[0] += slip * (1 - o); P[1] += hop; }
      const seen = !piled || (o > 0 ? p.leaf === topRight || p.leaf === topLeft || (a > 0 && a < 1) : p.leaf === top);
      paper.set(p.i, P, seen);
      if (!p.right) continue;
      if (a >= 1) book.leaf(p.leaf, spine - W / 2, PILE + (RIGHT - p.leaf) * thick, 0, 0, thick * 1.03, true);
      else book.leaf(p.leaf, p.jx * k + slip * (1 - o) + spine + W / 2, model.leafY(p.leaf, t) + hop, p.jz * k, p.jr * k, piled && a <= 0 && e >= 1 ? thick * 1.03 : 0);
    }
    paper.done(studio.camera.position); book.done();

    high = mix(oldHigh, lift(), easeInOut(e));
    const topSlip = reader.slip(RIGHT - 1) * (1 - o), lead = reader.coverAt(spine, high + hop);
    book.back.position.set(spine + W / 2 + reader.slip(0) * (1 - o), hop, 0);
    book.front.position.set(lead[0] + topSlip, lead[1], 0); book.front.rotation.z = lead[2];
    scanner.group.position.set(topSlip, high + hop + 0.75 * o, -1.1 * o);
    scanner.slide(0.5 - 0.5 * Math.cos(t * (2 * Math.PI / T.loop) * 4));
    const up = smooth(T.last - 0.3, T.tap1 - 0.12, t) * (1 - smooth(T.tap2 + 0.15, T.tap2 + 0.6, t)), near = (at) => Math.exp(-(((t - at) / 0.075) ** 2));
    book.plates(up, 0.09 * (1 - near(T.tap1) * 0.75 - near(T.tap2)));
    glass.storyHit(model.pane.x, model.pane.y, room.z, t - T.slap);
    glass.read(y, power, end);

    view.place(t, reader.open ? reading(narrow) : null, thud(t - T.land) * 0.25);
    const cam = view.now, d = view.distance, wide = smooth(1.2, 3.6, cam[6]);
    const eye = model.eye(t); // the far side of the room is a little paler, and at the start only the scanner is clear
    studio.mist(d + mix(mix(1.5, -0.4, wide), 0.25, eye), d + mix(mix(17, narrow ? 10 : 8.5, wide), 3.4, eye));
    studio.alone(end, mix(0.5, 0.8, o));
    studio.light(0, mix(cam[1], room.y * 0.42, wide), 0, mix(1.0, Math.hypot(room.x, room.y * 0.5) + 0.35, wide));
    studio.draw();
  }

  // ── the visitor ─────────────────────────────────────────────────────────────────────────────────────────────────
  const place = (e) => { const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; if (e.type === 'pointermove' && hand.on) { hand.dx += x - hand.x; hand.dy += y - hand.y; } hand.x = x; hand.y = y; hand.on = true; };
  const ears = new AbortController(), {signal} = ears; // the canvas is used again for another film
  canvas.addEventListener('pointerdown', (e) => { place(e); hand.dx = hand.dy = 0; }, {signal});
  canvas.addEventListener('pointermove', place, {signal});
  canvas.addEventListener('pointerleave', () => { hand.on = false; }, {signal});
  const closed = () => t > T.land + 0.15 && t < T.open && !reader.open;
  const onFile = (x, y) => { box.min.set(-W / 2 - 0.05, TABLE, -H / 2); box.max.set(W / 2 + 0.05, PILE + THICK + 0.42, H / 2); return !!view.ray(x, y).intersectBox(box, hitAt); };
  /** Which sheet of the pile is under the hand, or -1. */
  function leafAt(x, y) {
    if (t < T.last || t > T.open || reader.k > 0) return -1;
    const {origin: o, direction: d} = view.ray(x, y), s = (H / 2 - o.z) / d.z, px = o.x + d.x * s, py = o.y + d.y * s, leaf = Math.floor((py - PILE) / (LEAF * model.loose(t)));
    return Math.abs(px) < W / 2 + 0.06 && leaf > -8 && leaf < RIGHT + 8 ? clamp(leaf, 0, RIGHT - 1) : -1;
  }
  function gust(dt) {
    const {dx, dy} = hand;
    hand.dx = hand.dy = 0;
    if ((!dx && !dy) || reader.held || reader.open || t > T.stacked && t < T.open) return;
    const cam = view.now, high = cam[6], w = high * aspect;
    wind.blow(studio.camera, view.ray(hand.x, hand.y), clamp(dx * w, -0.8, 0.8), clamp(-dy * high, -0.6, 0.6), hand.down ? 1 : 0.16);
  }
  const seek = (to) => { old.set(now); oldHigh = high; sought = 0; t = to; wind.still(); };

  return {
    play(dt) {
      const pause = reader.open || reader.k > 0 || (reader.held && t > T.land) || held > 0;
      held = reader.held && t > T.land ? 0.9 : Math.max(0, held - dt);
      if (!pause) t += dt * (sought < SEEK ? 0.25 : 1);
      if (t >= T.loop) t -= T.loop;
      sought += dt;
      if (reader.open) { idle += dt; if (idle > 16) reader.leave(); }
      const was = reader.open;
      gust(dt);
      wind.step(dt, hold);
      reader.step(Math.min(dt, 0.033));
      if (was && !reader.open) view.cut();
      if (was && reader.k === 0) pages(false);
      view.play(dt); glass.ring(dt); draw();
    },
    at(time) { t = time; sought = SEEK; wind.still(); reader.reset(); view.settle(); draw(); },
    get time() { return t; },
    get counts() { return {}; },
    get caption() { return reader.open ? 'Tap a page to turn it.' : reader.k > 0 ? '' : CAPTIONS.find(([s]) => t >= s)[1]; },
    get inside() { return reader.open; },
    /** The button: the wind stops now, wherever the film is. */
    press() { view.cut(); reader.reset(); seek(t < T.freeze ? Math.max(t, T.freeze - 0.5) : T.freeze - 0.5); },
    tap(x, y) {
      idle = 0;
      if (reader.open) { if (x > 0.5) reader.next(); else reader.previous(); return; }
      if (closed() && onFile(x, y)) { t = Math.max(t, T.land + 0.9); if (t > T.open - 1.6) t = T.open - 1.6; view.cut(); pages(true); reader.enter(); return; }
      if (t < T.stacked || t > T.open) wind.burst(view.ray(x, y));
    },
    leave() { reader.leave(); },
    over: (x, y) => reader.open || (closed() && onFile(x, y)),
    grab() { hand.down = true; idle = 0; if (!reader.held) { const l = leafAt(hand.x, hand.y); if (l >= 0) reader.grab(l); } view.grab(); },
    drag(dx, dy, dt) {
      if (reader.held) { reader.pull(dx * view.now[6] * aspect); return; }
      const calm = t > T.stacked && t < T.open || reader.open;
      view.drag(dx * (reader.open ? 0.1 : calm ? 0.8 : 0.22), dy * (calm ? 0.6 : 0.22), calm ? dt : dt * 5); // in the storm the hand is wind, not a handle
    },
    release() { hand.down = false; reader.drop(); view.release(); },
    setDark: studio.setDark,
    warm: studio.warm,
    size(w, h, ratio) { aspect = w / h; studio.size(w, h, ratio, narrow ? 0.055 : 0); },
    stats: () => ({'draw calls': studio.renderer.info.render.calls, triangles: studio.renderer.info.render.triangles}),
    dispose() { ears.abort(); sign.dispose(); paper.dispose(); book.dispose(); studio.dispose(); },
  };
}
