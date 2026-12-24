// The number: fifty blocks with a socket, one per question. A ball that finds its socket pushes the block back a little.
import * as THREE from 'three';
import {CELLS, N} from './model.js';
import {BALL} from './machine.js';
import {circle, plate, turn} from './shapes.js';
import {rng} from '../shared-cards/util.js';

export const CELL = 0.265, DEEP = 0.24, WIDTH = 13 * CELL; // one place, its depth, the whole number
const BLOCK = 0.256;

export function createWall(studio, z) {
  const {many, misty} = studio, R = rng(50);
  const square = new THREE.Shape(), h = BLOCK / 2, r = 0.022;
  square.moveTo(-h + r, -h); square.lineTo(h - r, -h); square.absarc(h - r, -h + r, r, -Math.PI / 2, 0); square.lineTo(h, h - r); square.absarc(h - r, h - r, r, 0, Math.PI / 2); square.lineTo(-h + r, h); square.absarc(-h + r, h - r, r, Math.PI / 2, Math.PI); square.lineTo(-h, -h + r); square.absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5);
  square.holes.push(circle(BALL + 0.007));
  const body = plate(square, DEEP, 0.008, 12); body.translate(0, 0, -DEEP);
  const cup = turn([[0, -0.14], [0.055, -0.13], [0.09, -0.095], [0.106, -0.04], [0.106, -0.006]].reverse(), 28, 1.2);
  const block = misty(new THREE.MeshPhysicalMaterial({roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.3})), hole = misty(new THREE.MeshStandardMaterial({color: '#141412', roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide}));
  const blocks = many(body, block, N), cups = many(cup, hole, N, {cast: false});
  const tone = CELLS.map(() => R() * 2 - 1);
  studio.onLook((look) => { const c = new THREE.Color(); tone.forEach((k, i) => blocks.setColorAt(i, c.set(look.dark ? '#3a3a36' : '#e9e8e3').multiplyScalar(1 + 0.05 * k))); blocks.instanceColor.needsUpdate = true; });
  const m = new THREE.Matrix4();
  /** The middle of a place, at the front of the number. */
  const place = (i, out = []) => { out[0] = (CELLS[i].c - 6) * CELL; out[1] = (CELLS[i].r + 0.5) * CELL; out[2] = z; return out; };
  return {
    z, place, rowOf: (i) => CELLS[i].r, along: (i) => CELLS[i].c / 12,
    /** back(i): how far block i is pushed back; up(i): how far it is off the floor. sunk(i): how far it is below it. */
    pose(back, up) {
      const p = [];
      for (let i = 0; i < N; i++) { place(i, p); m.makeTranslation(p[0], p[1] + up(i), p[2] - back(i)); blocks.setMatrixAt(i, m); cups.setMatrixAt(i, m); }
      blocks.instanceMatrix.needsUpdate = cups.instanceMatrix.needsUpdate = true;
    },
  };
}
