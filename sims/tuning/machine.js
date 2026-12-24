// The machine: a ball bearing as tall as a person, with a planetary gear and the engraved disc in its heart. Fifty balls
// ride in its cage; it throws them out at the top, one per notch. Around local z; the face looks to +z, and it throws
// towards local +x. Parts know where they sit and how far they float out when the machine takes itself apart.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {T} from './film.js';
import {N} from './model.js';
import {circle, gearPath, plate, ring, spring, turn, weld} from './shapes.js';
import {clamp, dent, easeInOut, mix, smooth} from '../shared-cards/util.js';

export const BALL = 0.098, RING = 1.06, STEP = (2 * Math.PI) / N, ROW = 0.11; // ball, circle of the balls, one notch, half between the rows
export const RAISE = 0.5; // how steep it throws
export const LET_GO = Math.PI / 2 + RAISE; // where a ball leaves the circle
const TUBE = 1.08; // how far the mouth is from there
export const AXLE = 1.52; // height of the axle

/** The place of the ball in notch k when the wheel has turned `turn` notches, in the frame of the machine. */
export const seat = (k, turn, out) => { const a = LET_GO + (k - turn) * STEP; out[0] = RING * Math.cos(a); out[1] = RING * Math.sin(a); out[2] = k % 2 ? -ROW : ROW; return out; };
export const MOUTH = [RING * Math.cos(LET_GO) + TUBE * Math.sin(LET_GO), RING * Math.sin(LET_GO) - TUBE * Math.cos(LET_GO), 0];

const ORDER = ['back', 'crown', 'planets', 'arms', 'inner', 'outer', 'cage', 'spring', 'bezel', 'disc', 'cap'], CAGE = 0.72;
/** How far part `name` is out at t, 0 to 1: out with ease, back like something heavy that finds its seat. */
const openAt = (name, t) => { const k = ORDER.indexOf(name) / (ORDER.length - 1), a = T.open + 0.45 + 0.55 * (1 - k), b = T.close + 0.75 * k; return t < b ? easeInOut((t - a) / 1.0) : 1 - clamp((t - b) / 0.42) ** 2.4; };
const reachOf = (narrow) => (narrow ? 0.86 : 1); // a narrow picture takes the parts less far apart
/** Where the cage is along the axis; the balls ride in with it. */
export const cageAt = (t, narrow) => CAGE * reachOf(narrow) * openAt('cage', t);

export function createMachine(studio, disc, narrow) {
  const {scene, mats, misty} = studio;
  const bright = misty(new THREE.MeshPhysicalMaterial({color: '#cfcdc6', metalness: 1, roughness: 0.3, anisotropy: 0.75}));
  const satin = misty(new THREE.MeshPhysicalMaterial({color: '#8f8d87', metalness: 1, roughness: 0.34, anisotropy: 0.6}));
  const plain = misty(new THREE.MeshStandardMaterial({color: '#d2d0c9', metalness: 1, roughness: 0.28})); // for small parts without a grain
  const dark = misty(new THREE.MeshPhysicalMaterial({metalness: 0.9, roughness: 0.33, anisotropy: 0.6}));
  const root = new THREE.Group(), stand = new THREE.Group(), parts = {};
  scene.add(root, stand);
  studio.onLook((look) => { dark.color.set(look.dark ? '#4a4944' : '#2b2a27'); plain.envMapIntensity = look.dark ? 2 : 1.2; bright.envMapIntensity = look.dark ? 2.2 : 1.45; satin.envMapIntensity = look.dark ? 1.5 : 1; });
  const mesh = (geo, mat, into) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; into.add(m); return m; };
  /** out: how far it floats out along the axis; spin: turns while apart; rate: how it turns with the wheel. */
  const part = (name, out, {spin = 0, rate = 0} = {}, ...pieces) => { const g = new THREE.Group(); root.add(g); for (const [geo, mat] of pieces) mesh(geo, mat, g); return (parts[name] = {g, out, spin, rate}); };

  // ── from the back to the front ──────────────────────────────────────────────────────────────────────────────────
  const back = new THREE.Shape(circle(1.0).getPoints(120));
  back.holes.push(circle(0.13));
  for (let k = 0; k < 6; k++) { // windows with round ends
    const a0 = (k * Math.PI) / 3 + 0.16, a1 = a0 + Math.PI / 3 - 0.32, p = new THREE.Path();
    p.absarc(0, 0, 0.84, a0, a1, false); p.absarc(Math.cos(a1) * 0.62, Math.sin(a1) * 0.62, 0.0, a1, a1, false); p.absarc(0, 0, 0.36, a1 - 0.12, a0 + 0.12, true); p.closePath();
    back.holes.push(p);
  }
  const backGeo = plate(back, 0.05, 0.012); backGeo.translate(0, 0, -0.29);
  part('back', -1.75, {spin: 0.6}, [backGeo, dark], [ring(0.13, 0.2, -0.33, -0.2, 0.012, 48), bright]);

  const gearRing = new THREE.Shape(circle(0.93).getPoints(140)); gearRing.holes.push(gearPath(60, 0.72, 0.036, true, THREE.Path));
  const gearRingGeo = plate(gearRing, 0.1, 0.008); gearRingGeo.translate(0, 0, -0.21);
  part('crown', -1.28, {spin: -0.8}, [gearRingGeo, bright]);

  const planets = part('planets', -0.92, {spin: 0.5});
  const planet = new THREE.Shape(gearPath(20, 0.24, 0.036).getPoints());
  planet.holes.push(circle(0.06)); for (let k = 0; k < 5; k++) planet.holes.push(circle(0.034, 0.135 * Math.cos(k * 1.2566), 0.135 * Math.sin(k * 1.2566)));
  const planetGeo = plate(planet, 0.09, 0.008, 20); planetGeo.translate(0, 0, -0.205);
  planets.wheels = [0, 1, 2].map((k) => { const m = mesh(planetGeo, satin, planets.g), a = (k * 2 * Math.PI) / 3 + 0.4; m.position.set(0.48 * Math.cos(a), 0.48 * Math.sin(a), 0); return m; });
  const sun = new THREE.Shape(gearPath(20, 0.24, 0.036).getPoints()); sun.holes.push(circle(0.1));
  const sunGeo = plate(sun, 0.12, 0.008, 20); sunGeo.translate(0, 0, -0.22);
  planets.sun = mesh(sunGeo, dark, planets.g);

  const arms = new THREE.Shape();
  for (let k = 0; k < 3; k++) { const a = (k * 2 * Math.PI) / 3 + 0.4; arms.absarc(Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0.12, a - 1.35, a + 1.35, false); arms.absarc(Math.cos(a + 1.047) * 0.42, Math.sin(a + 1.047) * 0.42, 0.24, a + 1.047 + Math.PI + 0.75, a + 1.047 + Math.PI - 0.75, true); }
  arms.closePath(); arms.holes.push(circle(0.1));
  for (let k = 0; k < 3; k++) { const a = (k * 2 * Math.PI) / 3 + 0.4; arms.holes.push(circle(0.045, Math.cos(a) * 0.48, Math.sin(a) * 0.48)); }
  const armsGeo = plate(arms, 0.045, 0.01, 20); armsGeo.translate(0, 0, -0.095);
  part('arms', -0.6, {spin: -0.7}, [armsGeo, dark]);

  part('inner', -0.24, {spin: 0.5, rate: 2}, [turn([[0.95, -0.22], [0.968, -0.2], [0.968, -0.175], [0.955, -0.15], [0.948, -0.11], [0.955, -0.06], [0.968, -0.02], [0.968, 0.02], [0.955, 0.06], [0.948, 0.11], [0.955, 0.15], [0.968, 0.175], [0.968, 0.2], [0.95, 0.22], [0.89, 0.22], [0.875, 0.205], [0.875, -0.205], [0.89, -0.22], [0.95, -0.22]], 128, 0.9), dark]);

  // the outer race: a groove for each row, fine teeth outside, and the mouth where the balls leave
  const race = turn([[1.26, -0.23], [1.3, -0.2], [1.3, -0.075], [1.285, -0.06], [1.285, 0.06], [1.3, 0.075], [1.3, 0.2], [1.26, 0.23], [1.172, 0.23], [1.157, 0.215], [1.157, 0.18], [1.17, 0.15], [1.177, 0.11], [1.17, 0.06], [1.157, 0.02], [1.157, -0.02], [1.17, -0.06], [1.177, -0.11], [1.17, -0.15], [1.157, -0.18], [1.157, -0.215], [1.172, -0.23], [1.26, -0.23]], 160, 0.6);
  const mouth = ring(0.115, 0.158, -0.2, 0.16, 0.012, 40), lip = ring(0.112, 0.19, 0.1, 0.17, 0.014, 40), foot = new RoundedBoxGeometry(0.34, 0.3, 0.36, 3, 0.04);
  foot.translate(0, 0.02, -0.3);
  const toMouth = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.sin(LET_GO), -Math.cos(LET_GO), 0))).setPosition(...MOUTH);
  for (const g of [mouth, lip, foot]) g.applyMatrix4(toMouth);
  const outer = part('outer', 0.26, {spin: 0}, [race, dark], [weld(mouth, foot), mats.metal], [lip, plain]);
  const tooth = new RoundedBoxGeometry(0.034, 0.05, 0.1, 2, 0.008), teeth = new THREE.InstancedMesh(tooth, plain, 100), m4 = new THREE.Matrix4();
  for (let k = 0; k < 100; k++) { const a = (k + 0.5) * STEP / 2; teeth.setMatrixAt(k, m4.makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(1.29, 0, 0))); }
  teeth.castShadow = teeth.receiveShadow = true; outer.g.add(teeth);

  // the cage: three thin rings with a pin between every two balls
  const pins = new THREE.InstancedMesh(ring(0, 0.014, -0.22, 0.22, 0.004, 10), bright, N);
  const cage = part('cage', CAGE, {spin: -0.6, rate: 1}, [weld(ring(1.02, 1.1, -0.232, -0.212, 0.005, 128), ring(1.02, 1.1, 0.212, 0.232, 0.005, 128)), plain]);
  for (let k = 0; k < N; k++) { const a = LET_GO + (k + 0.5) * STEP; pins.setMatrixAt(k, m4.makeTranslation(RING * Math.cos(a), RING * Math.sin(a), 0)); }
  pins.castShadow = pins.receiveShadow = true; cage.g.add(pins);

  const coil = part('spring', 1.05, {spin: 0});
  coil.wire = mesh(spring(0.21, 0.017, 7), plain, coil.g);

  const bezel = part('bezel', 1.5, {spin: 0.5, rate: 1}, [ring(0.865, 1.0, 0.2, 0.262, 0.016, 128), dark]);
  const screw = weld(turn([[0.036, 0], [0.036, 0.022], [0.03, 0.03], [0.017, 0.03], [0.017, 0.012], [0, 0.012]], 24), ring(0, 0.017, -0.16, 0.004, 0.003, 12));
  const screws = new THREE.InstancedMesh(screw, plain, 12);
  screws.castShadow = screws.receiveShadow = true; screws.frustumCulled = false; bezel.g.add(screws);

  part('disc', 2.1, {spin: 0, rate: 1}).g.add(disc.group);
  part('cap', 2.5, {spin: 1.2, rate: 1}, [turn([[0.15, 0.2], [0.165, 0.215], [0.165, 0.27], [0.13, 0.315], [0.06, 0.315], [0.045, 0.3], [0.045, 0.28], [0, 0.28]], 64), dark], [ring(0.066, 0.12, 0.31, 0.322, 0.004, 48), bright]);

  // ── what stays on the floor ─────────────────────────────────────────────────────────────────────────────────────
  const foot2 = mesh(new RoundedBoxGeometry(1.5, 0.2, 1.05, 4, 0.05), studio.mats.block, stand); foot2.position.set(0, 0.1, -0.35);
  const post = new THREE.Shape(); post.moveTo(-0.3, 0.12); post.lineTo(-0.17, AXLE); post.absarc(0, AXLE, 0.2, Math.PI, 0, true); post.lineTo(0.3, 0.12); post.closePath(); post.holes.push(circle(0.1, 0, AXLE));
  const postGeo = plate(post, 0.16, 0.02, 24); postGeo.translate(0, 0, -0.62); mesh(postGeo, dark, stand);
  const axle = weld(ring(0, 0.085, -0.7, -0.22, 0.012, 32), ring(0.09, 0.15, -0.5, -0.42, 0.01, 40)); axle.translate(0, AXLE, 0); mesh(axle, plain, stand);

  const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  return {
    root, stand, plain,
    /** Where the disc sits along the axis. */
    discAt: (t) => parts.disc.out * reachOf(narrow) * openAt('disc', t), disc: parts.disc.g,
    /** All seats closed this second: how hard the machine is shaken by parts that fall into place. */
    knock: (t) => ORDER.reduce((s, _, i) => s + dent(t - T.close - 0.075 * i - 0.42, 16, 40), 0),
    /** Puts every part where it is at t. turn: how many notches the wheel has turned. */
    pose(t, turn) {
      for (const k of ORDER) {
        const p = parts[k], o = openAt(k, t), wheel = -turn * STEP * p.rate;
        p.g.position.set(0, 0, p.out * o * reachOf(narrow));
        p.g.rotation.z = (p.rate ? wheel : 0) + p.spin * Math.PI * 2 * smooth(T.open + 0.4, T.shut, t);
      }
      const geared = turn * STEP;
      planets.sun.rotation.z = -geared * 3; planets.wheels.forEach((w) => { w.rotation.z = geared * 3 + Math.PI / 20; });
      const c = openAt('spring', t), long = mix(0.12, 0.62, c) * (1 + 0.12 * dent(t - T.open - 1.7, 3, 14));
      coil.wire.scale.set(1, 1, long); coil.wire.position.z = -long / 2;
      const loose = smooth(0, 1, openAt('bezel', t));
      for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6 + 0.13; screws.setMatrixAt(i, mat.compose(v.set(0.932 * Math.cos(a), 0.932 * Math.sin(a), 0.262 + 0.42 * loose + 0.05 * loose * Math.sin(i * 2.4)), q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), loose * 14), one)); }
      screws.instanceMatrix.needsUpdate = true;
    },
  };
}
