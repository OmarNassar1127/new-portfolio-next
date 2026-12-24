// The machine: a pendulum hammer like the ones that test steel. An off-white sector with twelve lamps, one for each payment;
// a dark hammer on a long arm; the track the invoices stand on; the rail the coins leave on.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {HISTORY} from './model.js';
import {ARM, PIVOT, notch} from './motion.js';

const LAMPS = 1.5; // how far the lamps are from the axle
const WALL = {x: -0.5, d: 0.2}; // its face, and how thick it is

export function createMachine(studio, rail, coarse) {
  const {scene} = studio, stone = studio.misty(new THREE.MeshStandardMaterial({roughness: 0.78}));
  const bright = studio.misty(new THREE.MeshStandardMaterial({roughness: 0.2, metalness: 1}));
  const mats = {metal: studio.misty(new THREE.MeshStandardMaterial({roughness: 0.27, metalness: 0.88})), hot: studio.mats.hot}; // the steel of the machine
  studio.onLook((look) => { stone.color.set(look.dark ? '#6a6963' : '#f1f0eb'); stone.emissive.set(look.dark ? '#171716' : '#4a4945'); bright.color.set(look.dark ? '#c9c8c1' : '#8d8c87'); mats.metal.color.set(look.dark ? '#8f8e88' : look.metal); });
  const add = (geo, mat, to = scene) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  const plain = (g) => { const p = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(p.attributes)) if (!['position', 'normal'].includes(k)) p.deleteAttribute(k); return p; };
  const join = (...g) => mergeGeometries(g.map(plain));

  // the sector: its axle in front, the fan opens to the back, one foot
  const s = new THREE.Shape(), R = 1.74, from = 1.86, to = 0.62;
  s.moveTo(-0.2, 0); s.lineTo(-0.2, PIVOT - 1.02); s.quadraticCurveTo(-0.2, PIVOT - 0.62, 0.08, PIVOT - 0.33);
  s.absarc(0, PIVOT, 0.34, -1.32, 1.45, false);
  s.lineTo(-R * Math.sin(from) , PIVOT - R * Math.cos(from));
  s.absarc(0, PIVOT, R, -Math.PI / 2 - from, -Math.PI / 2 - to, false);
  s.quadraticCurveTo(-0.98, PIVOT - R - 0.02, -0.98, PIVOT - R - 0.4);
  s.lineTo(-0.98, 0);
  s.closePath();
  const wall = new THREE.ExtrudeGeometry(s, {depth: WALL.d - 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelOffset: -0.025, bevelSegments: 4, curveSegments: 48});
  wall.rotateY(-Math.PI / 2); // the shape is drawn in z and y
  wall.translate(WALL.x - 0.025, 0, 0);
  add(wall, stone);
  const foot = new RoundedBoxGeometry(0.62, 0.14, 1.5, 3, 0.03); foot.translate(WALL.x - 0.1, 0.05, -0.62);
  add(foot, stone);

  // the scale on it: a mark and a lamp per payment
  const marks = [], sockets = [];
  for (let i = 0; i <= HISTORY * 4; i++) {
    const a = notch(i / 4), big = i % 4 === 0, g = new THREE.BoxGeometry(0.006, big ? 0.13 : 0.06, big ? 0.014 : 0.008);
    g.translate(0, -(LAMPS - 0.2) + (big ? 0 : 0.035), 0); g.rotateX(a); g.translate(WALL.x + 0.001, PIVOT, 0); marks.push(g);
  }
  const lampAt = Array.from({length: HISTORY}, (_, i) => { const a = notch(i + 1); return new THREE.Vector3(WALL.x + 0.012, PIVOT - LAMPS * Math.cos(a), -LAMPS * Math.sin(a)); });
  for (const p of lampAt) { const g = new THREE.TorusGeometry(0.052, 0.011, 10, 36); g.rotateY(Math.PI / 2); g.translate(p.x - 0.008, p.y, p.z); sockets.push(g); }
  const ink = studio.misty(new THREE.MeshStandardMaterial({roughness: 0.6}));
  studio.onLook((look) => { ink.color.set(look.dark ? '#d9d8d0' : '#1a1a18'); ink.emissive.set(look.dark ? '#4a4945' : '#000000'); });
  add(join(...marks), ink);
  add(join(...sockets), mats.metal);
  const lamps = studio.many(new THREE.SphereGeometry(0.047, 24, 16), mats.hot.clone(), HISTORY, {cast: false});
  studio.misty(lamps.material);
  lamps.material.color.set('#ffffff'); lamps.material.emissiveIntensity = 0;
  lampAt.forEach((p, i) => lamps.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)));
  lamps.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(HISTORY * 3), 3);

  // the hammer
  const arm = new THREE.Group();
  arm.position.set(0, PIVOT, 0);
  scene.add(arm);
  const lathe = (points, seg = 72) => { const g = new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), coarse ? 48 : seg); g.rotateX(Math.PI / 2); g.translate(0, -ARM, 0); return g; };
  const barShape = new THREE.Shape(); // tapered, thin across the swing
  barShape.moveTo(-0.075, 0.1); barShape.lineTo(0.075, 0.1); barShape.lineTo(0.05, -ARM + 0.2); barShape.lineTo(-0.05, -ARM + 0.2); barShape.closePath();
  const bar = new THREE.ExtrudeGeometry(barShape, {depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3});
  bar.translate(0, 0, -0.025);
  const head = lathe([[0, -0.3], [0.2, -0.3], [0.235, -0.285], [0.25, -0.25], [0.25, -0.2], [0.262, -0.186], [0.3, -0.18], [0.31, -0.165], [0.31, 0.115], [0.3, 0.13], [0.262, 0.136], [0.25, 0.15], [0.25, 0.19]]);
  add(join(bar, head), mats.metal, arm);
  add(lathe([[0.25, 0.18], [0.258, 0.188], [0.258, 0.225], [0.245, 0.262], [0.21, 0.288], [0.13, 0.306], [0, 0.312]]), bright, arm); // the face that strikes
  add(lathe([[0.311, -0.05], [0.316, -0.045], [0.316, -0.005], [0.311, 0]]), bright, arm);
  // the axle
  const axle = new THREE.CylinderGeometry(0.115, 0.115, 0.62, 48); axle.rotateZ(Math.PI / 2); axle.translate(-0.2, PIVOT, 0);
  const cap = new THREE.CylinderGeometry(0.19, 0.19, 0.2, 56); cap.rotateZ(Math.PI / 2);
  const collar = new THREE.CylinderGeometry(0.25, 0.25, 0.05, 56); collar.rotateZ(Math.PI / 2); collar.translate(WALL.x + 0.03, PIVOT, 0);
  add(join(axle, collar), mats.metal);
  add(cap, mats.metal, arm);
  const dot = new THREE.CylinderGeometry(0.075, 0.075, 0.03, 40); dot.rotateZ(Math.PI / 2); dot.translate(0.1, 0, 0);
  add(dot, bright, arm);

  // the track
  const bed = new RoundedBoxGeometry(40, 0.25, 0.46, 3, 0.03); bed.translate(0, 0.125 - 0.01, 0);
  add(bed, stone);
  const groove = new THREE.BoxGeometry(40, 0.02, 0.2); groove.translate(0, 0.238, 0);
  add(groove, mats.metal);

  // the rail
  const road = new THREE.Group(), line = (side, up, r) => {
    const pts = []; for (let i = 0; i <= 60; i++) { const k = (i / 60) * rail.length, p = rail.at(k).clone(), d = rail.dir(k), n = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(); pts.push(p.addScaledVector(n, side).add(new THREE.Vector3(0, up, 0))); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), coarse ? 80 : 140, r, 10);
  };
  add(join(line(0.066, 0.03, 0.013), line(-0.066, 0.03, 0.013), line(0, -0.016, 0.016)), bright, road);
  const posts = [];
  for (let k = 0.12; k < rail.length; k += 0.62) { const p = rail.at(k), h = p.y - 0.02, g = new THREE.CylinderGeometry(0.014, 0.014, h, 12); g.translate(p.x, h / 2, p.z); const b = new THREE.CylinderGeometry(0.05, 0.055, 0.02, 24); b.translate(p.x, 0.01, p.z); posts.push(g, b); const w = new THREE.BoxGeometry(0.018, 0.018, 0.15), d = rail.dir(k); w.rotateY(Math.atan2(d.x, d.z) + Math.PI / 2); w.translate(p.x, p.y - 0.012, p.z); posts.push(w); }
  add(join(...posts), mats.metal, road);
  scene.add(road);
  return {
    arm, road, lamps,
    /** k: 0 to 1 per lamp. */
    light(i, col) { col.toArray(lamps.instanceColor.array, i * 3); lamps.instanceColor.needsUpdate = true; },
  };
}
