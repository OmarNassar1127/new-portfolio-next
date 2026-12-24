// All cars of the town as instances: body, front door, and the state of their lamps.
import * as THREE from 'three';
import {CAR, DOOR, carGeometry, doorGeometry, paint} from './car.js';
import {CARS, HERO, PLATE, TURN, place} from './town.js';

export function createCars(studio, coarse) {
  const n = CARS.length, {mat, door} = paint(studio), one = [], K = CAR.l;
  // the hero is seen from close by, so it gets the fine shape; the rest share a lighter one
  for (const [fine, count] of [[true, 1], [false, n - 1]]) {
    const g = carGeometry(fine), d = doorGeometry(), state = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3), color = () => new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    g.setAttribute('state', state); d.setAttribute('state', state);
    const body = studio.many(g, mat, count, {take: false}), flap = studio.many(d, door, count, {take: false}); // their own shade is too fine for the shade map: it would crawl over the paint
    body.instanceColor = color(); flap.instanceColor = body.instanceColor;
    one.push({body, flap, state, hinge: d.hinge});
  }
  const slot = (i) => (i === HERO ? [one[0], 0] : [one[1], i < HERO ? i : i - 1]);
  const m = new THREE.Matrix4(), h = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), s = new THREE.Vector3(K, K, K), c = new THREE.Color();
  const tones = (dark) => (dark ? ['#a5a49d', '#5d5c57', '#c9c8c0', '#36352f'] : ['#cfcec8', '#74736d', '#b4b3ac', '#2c2b29']);
  studio.onLook((look) => { const list = tones(look.dark); for (let i = 0; i < n; i++) { const [o, k] = slot(i); c.set(i === HERO ? list[0] : list[[1, 0, 3, 2, 0, 2, 0, 1, 0, 3, 0, 0, 2, 3, 1, 0, 1, 2, 3, 0, 2, 0, 3][i]]).toArray(o.body.instanceColor.array, k * 3); } one.forEach((o) => { o.body.instanceColor.needsUpdate = true; }); });
  return {
    /** x, z on the plan. up: off its wheels; nod: leans forward; lamps, blink: 0 to 1; open: the door, 0 to 1. */
    set(i, x, z, turn, up = 0, nod = 0, lamps = 0, blink = 0, open = 0) {
      const [o, k] = slot(i), [a, b] = place(x, z);
      e.set(0, TURN + turn - Math.PI / 2, nod);
      m.compose(v.set(a, PLATE.h + up, b), q.setFromEuler(e), s);
      o.body.setMatrixAt(k, m);
      h.makeRotationY(open * 1.12).setPosition(DOOR.front, 0, o.hinge);
      o.flap.setMatrixAt(k, m.multiply(h));
      o.state.setXYZ(k, lamps, blink, open > 0.01 ? 1 : 0);
    },
    done() { for (const o of one) { o.body.instanceMatrix.needsUpdate = o.flap.instanceMatrix.needsUpdate = o.state.needsUpdate = true; } },
  };
}
