// The smallest film that works: pieces fall from the sky and become the number 50. Copy this folder and start changing.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {CELL, CUBE, clearRadius, curtain, ending, jump, landed, lastFall, numberCells, thud} from '../number.js';
import {createStudio} from '../studio.js';
import {clamp, mix, rng} from '../util.js';
import {createView} from '../view.js';
import {T, film} from './film.js';

export function createShow({canvas, dark, coarse, narrow}) {
  const studio = createStudio(canvas, {dark, coarse}), cells = numberCells('50'), R = rng(1), n = cells.length;
  const end = ending(narrow, cells.width);
  const view = createView(studio, {loop: T.loop, keys: [
    [0, 0, 2, 0, 0.5, 0.35, end.w * 1.5, end.h * 1.6],
    [T.last, 0, 1, 0, 0.15, end.up, end.w, end.h],
    [T.open, 0, 1, 0, -0.15, end.up, end.w, end.h],
  ]});
  const cubes = studio.many(new RoundedBoxGeometry(CUBE, CUBE, CUBE, 2, 0.028), studio.mats.piece, n);
  studio.onLook((look) => { const c = new THREE.Color(look.piece.real); for (let i = 0; i < n; i++) cubes.setColorAt(i, c); if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true; });
  // one list of events moves the pieces AND counts the number under the picture
  const pieces = cells.map((c, i) => ({c, end: i === n - 1 ? T.land : mix(T.drop + 1, T.last, i / n), x: (R() - 0.5) * 6, z: (R() - 0.5) * 4, turn: R() * 6}));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(1, 1, 0).normalize(), at = new THREE.Vector3(), size = new THREE.Vector3();
  let t = 0;
  function draw() { // everything is a function of t, so any moment can be drawn on its own
    pieces.forEach((p, i) => {
      const u = clamp((t - p.end + 1) / 1), last = i === n - 1, x = last ? 1 : u, down = last ? lastFall(u) : u ** 2.2, y = CELL / 2 + p.c.y * CELL, gone = clamp((t - T.open) / 1) ** 2 * 3;
      at.set(mix(p.x, p.c.x * CELL, x), mix(y + (last ? 0.95 : 5), y, down) + jump(t - T.land, p.c.y) - gone, mix(p.z, p.c.z * CELL, x));
      cubes.setMatrixAt(i, m.compose(at, q.setFromAxisAngle(up, p.turn * (1 - u)), size.setScalar(u > 0 ? landed(t - p.end) : 0)));
    });
    cubes.instanceMatrix.needsUpdate = true;
    view.place(t, null, thud(t - T.land));
    studio.mist(view.distance + 1.5, view.distance + 17);
    studio.alone(curtain(t, T.land, T.open), clearRadius(cells.width));
    studio.light(0, 0.8, 0, 6);
    studio.draw();
  }
  return {
    play(dt) { t = (t + dt) % T.loop; view.play(dt); draw(); },
    at(time) { t = time; view.settle(); draw(); },
    get time() { return t; },
    get counts() { return {done: Math.round((pieces.filter((p) => p.end <= t).length / n) * film.totals.done)}; },
    get caption() { return t < T.last ? 'Fifty things fall.' : 'All fifty are in.'; },
    press() { view.cut(); t = 0; },
    grab: view.grab, drag: view.drag, release: view.release,
    setDark: studio.setDark, warm: studio.warm, dispose: studio.dispose,
    size(w, h, ratio) { studio.size(w, h, ratio, narrow ? 0.055 : 0); }, // on a phone the button lies over the bottom of the picture
  };
}
