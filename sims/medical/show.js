// The show: paper, room, scanner and file on one stage. The story is a pure function of its time.
import {curtain, jump, thud} from '../shared-cards/number.js';
import {createStudio} from '../shared-cards/studio.js';
import {clamp, easeInOut, mix, smooth, spring} from '../shared-cards/util.js';
import {createView} from '../shared-cards/view.js';
import {createBook, drawNumber} from './book.js';
import {cameraKeys} from './camera.js';
import {T} from './film.js';
import {COVER, LEAF, PILE, RIGHT, THICK, createSheets, frameAt} from './model.js';
import {createPaper} from './paper.js';
import {createRoom} from './room.js';
import {createScanner} from './scanner.js';
import {createSign} from './sign.js';

const CAPTIONS = [
  [T.open, ''],
  [T.land, 'About one week, by the client’s own estimate.'],
  [T.last + 0.2, ''],
  [T.sign - 0.6, 'A person checks it and signs.'],
  [T.face, 'The right ones become the file.'],
  [T.scan - 0.2, 'The AI reads every page.'],
  [T.freeze, ''],
  [T.peel + 0.6, 'Search it all by hand: about 3 months.'],
  [T.slap + 0.1, 'No page leaves the building.'],
  [0, 'Everything on paper about one medical device.'],
];

export function createShow({canvas, dark = false, coarse = false, narrow = false}) {
  const studio = createStudio(canvas, {dark, coarse}), model = createSheets(narrow, coarse), {sheets, N, room} = model;
  const number = drawNumber(), scan = {value: -1}, keep = {value: 1}, signed = {value: 0};
  const sign = createSign(studio, coarse), paper = createPaper(studio, N, {coarse, number, scan, keep, sign: sign.tex, signed}), book = createBook(studio, number), glass = createRoom(studio, room), scanner = createScanner(studio);
  const view = createView(studio, {keys: cameraKeys(narrow), loop: T.loop}), P = new Float32Array(11);
  sheets.forEach((p) => paper.page(p.i, p === model.lastSheet ? 40 : p.cell, p.back, p.right ? 1 : 0, p.right ? (p.leaf + 0.5) / RIGHT : 0));
  let t = 0;

  /** Where the scanner and the cover under it are. */
  function lift() {
    if (t < T.face + 0.2) return PILE + LEAF;
    const high = PILE + THICK + 0.95, closed = model.leafY(RIGHT - 1, t) + COVER;
    if (t < T.tap1 + 0.2) return mix(PILE + LEAF, high, easeInOut((t - T.face - 0.2) / 1.3)) + 0.02 * Math.sin(t * 1.9);
    if (t < T.land) { const top = closed + 0.3; const x = clamp((t - T.tap1 - 0.2) / (T.land - T.tap1 - 0.2)); return x < 0.68 ? mix(high, top, easeInOut(x / 0.68)) : mix(top, closed, ((x - 0.68) / 0.32) ** 2.4); }
    if (t < T.open) return closed;
    return mix(closed, PILE + LEAF, smooth(T.open + 0.4, T.open + 1.6, t)) + 0.75 * Math.sin(Math.PI * clamp((t - T.open) / 1.9)) ** 1.2;
  }

  function draw() {
    const y = frameAt(t, room), reading = smooth(T.scan - 0.25, T.scan + 0.1, t) * (1 - smooth(T.read, T.read + 0.4, t)), end = curtain(t, T.last + 0.4, T.open);
    scan.value = t < T.scan - 0.4 ? -1 : t < T.read + 0.02 ? y : 99;
    signed.value = t > T.open + 1 ? 0 : sign.done(t);
    keep.value = 1 - smooth(T.open + 0.3, T.loop - 0.2, t);
    for (const p of sheets) {
      model.pose(p, t, P);
      if (p === model.lastSheet) sign.pen(t, P);
      const inPile = p.right && t > p.lies && t < T.open + 0.5 * (1 - p.leaf / RIGHT);
      paper.set(p.i, P, !inPile || p.leaf === topLeaf());
      if (p.right) {
        const k = model.crooked(t), hop = jump(t - T.land, 0) * 0.3;
        book.leaf(p.leaf, p.jx * k, model.leafY(p.leaf, t) + hop, p.jz * k, p.jr * k, inPile ? LEAF * model.loose(t) * 1.03 : 0);
      }
    }
    paper.done(); book.done();
    const hop = jump(t - T.land, 0) * 0.3;
    book.back.position.y = hop;
    const up = smooth(T.last - 0.3, T.tap1 - 0.12, t) * (1 - smooth(T.tap2 + 0.15, T.tap2 + 0.6, t)), near = (at) => Math.exp(-(((t - at) / 0.075) ** 2));
    book.plates(up, 0.09 * (1 - near(T.tap1) * 0.75 - near(T.tap2)));
    scanner.group.position.y = lift() + hop;
    scanner.group.rotation.y = 0;
    scanner.slide(0.5 - 0.5 * Math.cos(t * (2 * Math.PI / T.loop) * 4));
    glass.storyHit(model.pane.x, model.pane.y, room.z, t - T.slap);
    glass.read(y, reading, end);
    view.place(t, null, thud(t - T.land) * 0.25);
    const cam = view.now, d = view.distance, wide = smooth(1.2, 3.6, cam[6]);
    studio.mist(d + 1.5, d + 17);
    studio.alone(end, 0.5);
    studio.light(0, mix(cam[1], room.y * 0.42, wide), 0, mix(1.0, Math.hypot(room.x, room.y * 0.5) + 0.35, wide));
    studio.draw();
  }
  function topLeaf() { let k = -1; for (const p of model.order) if (p.lies < t) k = p.leaf; else break; return k; }

  return {
    play(dt) { t = (t + dt) % T.loop; view.play(dt); glass.ring(dt); draw(); },
    at(time) { t = time; view.settle(); draw(); },
    get time() { return t; },
    get counts() { return {}; },
    get caption() { return CAPTIONS.find(([s]) => t >= s)[1]; },
    press() { view.cut(); t = T.freeze - 0.3; },
    grab: view.grab, drag: view.drag, release: view.release,
    setDark: studio.setDark,
    warm: studio.warm,
    size(w, h, ratio) { studio.size(w, h, ratio, narrow ? 0.055 : 0); },
    stats: () => ({'draw calls': studio.renderer.info.render.calls, triangles: studio.renderer.info.render.triangles}),
    dispose() { sign.dispose(); paper.dispose(); book.dispose(); studio.dispose(); },
  };
}
