// The product all this paper is about: a small body scanner, the thing with the ring you slide into. It stands on the
// cover of its own file from the start.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {COVER, H, W} from './model.js';

export function createScanner(studio) {
  const group = new THREE.Group(), {mats} = studio;
  const shell = studio.misty(new THREE.MeshPhysicalMaterial({color: '#efeee9', roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.14}));
  const dark = studio.misty(new THREE.MeshPhysicalMaterial({color: '#141413', roughness: 0.32, metalness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.12}));
  const add = (geo, mat, to = group) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  const S = 0.36, HOLE = 0.108, cy = 0.185;
  // the body: a soft square with a round hole
  const s = new THREE.Shape(), w = S / 2 - 0.02, h = S - 0.04, r = 0.115, y0 = 0.02;
  s.moveTo(-w + 0.05, y0); s.lineTo(w - 0.05, y0); s.quadraticCurveTo(w, y0, w, y0 + 0.05); s.lineTo(w, y0 + h - r); s.absarc(w - r, y0 + h - r, r, 0, Math.PI / 2); s.lineTo(-w + r, y0 + h); s.absarc(-w + r, y0 + h - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, y0 + 0.05); s.quadraticCurveTo(-w, y0, -w + 0.05, y0);
  s.holes.push(new THREE.Path().absarc(0, cy, HOLE + 0.02, 0, Math.PI * 2, true));
  const body = new THREE.ExtrudeGeometry(s, {depth: 0.15, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 6, curveSegments: 40});
  body.translate(0, 0, -0.19);
  add(body, shell);
  // the tunnel: dark, with fine rings inside
  const lathe = (pts) => { const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 72); g.rotateX(Math.PI / 2); return g; };
  const tunnel = [[HOLE + 0.012, 0.0]];
  for (let i = 0; i < 9; i++) { const z = -0.012 - i * 0.021; tunnel.push([HOLE, z], [HOLE, z - 0.015], [HOLE + 0.004, z - 0.017], [HOLE + 0.004, z - 0.02]); }
  tunnel.push([HOLE + 0.012, -0.215]);
  const inner = add(lathe(tunnel), dark); inner.position.set(0, cy, 0); inner.material.side = THREE.DoubleSide;
  const collar = add(lathe([[HOLE + 0.004, -0.004], [HOLE + 0.006, 0.004], [HOLE + 0.022, 0.006], [HOLE + 0.026, 0], [HOLE + 0.026, -0.01]]), dark); collar.position.set(0, cy, 0);
  const ring = add(new THREE.TorusGeometry(HOLE + 0.0135, 0.0032, 10, 96).translate(0, cy, 0.0062), new THREE.MeshBasicMaterial({color: '#ff5a1c', toneMapped: false}));
  ring.castShadow = false;
  add(new RoundedBoxGeometry(0.03, 0.05, 0.006, 2, 0.003).translate(0.14, cy + 0.02, 0.002), dark);
  // the table that slides in
  add(mergeGeometries([new RoundedBoxGeometry(0.11, 0.078, 0.15, 3, 0.012).translate(0, 0.039, 0.18), new RoundedBoxGeometry(0.085, 0.02, 0.19, 3, 0.008).translate(0, 0.085, 0.17)]), shell);
  const table = new THREE.Group(); group.add(table);
  add(new RoundedBoxGeometry(0.108, 0.018, 0.34, 3, 0.009).translate(0, 0.106, 0), shell, table);
  add(new RoundedBoxGeometry(0.088, 0.012, 0.31, 3, 0.006).translate(0, 0.119, 0.004), dark, table);
  add(new RoundedBoxGeometry(0.066, 0.016, 0.05, 3, 0.007).translate(0, 0.131, -0.125), shell, table);
  // the cover of the file, under its feet
  const cover = add(new RoundedBoxGeometry(W + 0.05, COVER, H + 0.05, 3, 0.008).translate(0, -COVER / 2, 0), mats.metal);
  studio.scene.add(group);
  studio.onLook((look) => { shell.color.set(look.dark ? '#cfcdc6' : '#efeee9'); });
  return {group, cover, ring, /** x from 0 (out) to 1 (in) */ slide(x) { table.position.z = 0.165 - 0.2 * x; }};
}
