// What flies off the disc when a mistake hits it: a few thin curls of steel that fall and are gone.
import * as THREE from 'three';
import {HITS} from './model.js';
import {ring} from './shapes.js';
import {rng} from '../shared-cards/util.js';

const EACH = 9, LIFE = 0.75;
export function createChips(studio, mat, spot) {
  const R = rng(77), n = HITS.length * EACH, mesh = studio.many(new THREE.TorusGeometry(0.02, 0.0045, 5, 10, 4), mat, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), from = [0, 0, 0];
  const bits = Array.from({length: n}, () => ({v: [(R() - 0.5) * 2.6, R() * 2.4 - 0.2, 0.6 + R() * 1.5], axis: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), spin: 8 + R() * 16, size: 0.6 + R() * 0.9}));
  return (t) => {
    mesh.visible = t > HITS[0].at && t < HITS.at(-1).at + LIFE;
    if (!mesh.visible) return;
    HITS.forEach((h, k) => {
      const u = t - h.at, on = u > 0 && u < LIFE;
      if (on) spot(h, h.at, from);
      for (let j = 0; j < EACH; j++) {
        const b = bits[k * EACH + j];
        p.set(on ? from[0] + b.v[0] * u : 0, on ? from[1] + b.v[1] * u - 5 * u * u : -9, on ? from[2] + b.v[2] * u : 0);
        mesh.setMatrixAt(k * EACH + j, m.compose(p, q.setFromAxisAngle(b.axis, b.spin * u), s.setScalar(on ? b.size * Math.min(1, (LIFE - u) * 5) : 0)));
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}
