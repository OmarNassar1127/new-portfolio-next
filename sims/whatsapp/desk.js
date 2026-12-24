// The person at the desk, for the conversations that need one: a table with a lamp and a laptop, a chair, and a figure
// like the ones in an architect's model. No face; the head follows the cards that come in.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {DESK, PLATE, TURN, place} from './town.js';

const Y0 = PLATE.h + 0.06; // the floor of the little office
const paint = (g, c) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); q.deleteAttribute('uv'); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
const slab = (w, h, d, x, y, z, c, r = 0.008) => { const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, h * 0.45, w * 0.45, d * 0.45)); g.translate(x, y, z); return paint(g, c); };
const limb = (a, b, r0, r1, c) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), l = p.distanceTo(q), parts = [new THREE.CylinderGeometry(r1, r0, l, 14, 1, true), new THREE.SphereGeometry(r0, 14, 10), new THREE.SphereGeometry(r1, 14, 10)]; parts[1].translate(0, -l / 2, 0); parts[2].translate(0, l / 2, 0); const g = mergeGeometries(parts.map((k) => paint(k, c))); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g; };

export function createDesk(studio) {
  const WOOD = [0.98, 0.97, 0.94], INK = [0.1, 0.1, 0.1], WOOL = [0.2, 0.2, 0.2], SKIN = [0.93, 0.89, 0.83], group = new THREE.Group(), [x, z] = place(DESK.x, DESK.z);
  group.position.set(x, Y0, z); group.rotation.y = TURN;
  const mat = studio.misty(new THREE.MeshStandardMaterial({roughness: 0.62, vertexColors: true})), add = (parts, parent = group) => { const m = new THREE.Mesh(mergeGeometries(parts), mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const top = 0.253, dz = 0.16;
  add([slab(0.98, 0.022, 0.42, 0, top - 0.011, dz, WOOD), slab(0.022, top - 0.02, 0.36, -0.46, (top - 0.02) / 2, dz, WOOD), slab(0.022, top - 0.02, 0.36, 0.46, (top - 0.02) / 2, dz, WOOD), slab(0.92, 0.12, 0.014, 0, 0.17, dz + 0.14, WOOD),
    slab(0.2, 0.008, 0.14, -0.02, top + 0.004, dz - 0.03, INK, 0.003),
    slab(0.2, 0.022, 0.19, -0.02, 0.146, -0.2, INK), slab(0.18, 0.2, 0.02, -0.02, 0.3, -0.305, INK), limb([-0.02, 0.01, -0.2], [-0.02, 0.14, -0.2], 0.012, 0.012, INK), slab(0.2, 0.012, 0.03, -0.02, 0.012, -0.2, INK), slab(0.03, 0.012, 0.2, -0.02, 0.012, -0.2, INK),
    limb([-0.075, 0.175, -0.19], [-0.08, 0.17, -0.03], 0.034, 0.028, INK), limb([0.035, 0.175, -0.19], [0.04, 0.17, -0.03], 0.034, 0.028, INK), limb([-0.08, 0.17, -0.03], [-0.08, 0.03, 0.0], 0.027, 0.02, INK), limb([0.04, 0.17, -0.03], [0.04, 0.03, 0.0], 0.027, 0.02, INK),
    limb([-0.43, top, dz - 0.12], [-0.4, top + 0.2, dz - 0.14], 0.006, 0.006, INK), limb([-0.4, top + 0.2, dz - 0.14], [-0.29, top + 0.29, dz - 0.06], 0.006, 0.006, INK), slab(0.09, 0.014, 0.09, -0.43, top + 0.007, dz - 0.12, INK, 0.006)]);
  const lid = slab(0.2, 0.13, 0.007, 0, 0.065, 0, INK, 0.003); lid.rotateX(0.32); lid.translate(-0.02, top + 0.006, dz + 0.04); add([lid]);
  // the lamp and its light on the table
  const hood = new THREE.CylinderGeometry(0.02, 0.052, 0.06, 20, 1, true); hood.rotateX(0.35); hood.rotateZ(0.3); hood.translate(-0.275, top + 0.27, dz - 0.04); const shell = add([paint(hood, INK)]); shell.material = mat.clone(); shell.material.side = THREE.DoubleSide; studio.misty(shell.material);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 10), studio.misty(new THREE.MeshStandardMaterial({color: '#fff', emissive: '#ffb45e', emissiveIntensity: 1.6}))); bulb.position.set(-0.268, top + 0.252, dz - 0.034); group.add(bulb);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.36, 40), new THREE.MeshBasicMaterial({color: '#ffb768', transparent: true, depthWrite: false, toneMapped: false, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })()})); pool.rotation.x = -Math.PI / 2; pool.position.set(-0.2, top + 0.002, dz + 0.02); pool.scale.set(1, 0.6, 1); group.add(pool);

  // the figure: body and arms, and the head apart
  const body = new THREE.Group(); body.position.set(-0.02, 0.16, -0.2); group.add(body);
  const chest = new THREE.LatheGeometry([[0, 0], [0.06, 0.004], [0.068, 0.05], [0.074, 0.12], [0.078, 0.165], [0.06, 0.196], [0.026, 0.212], [0.02, 0.235], [0, 0.236]].map(([a, b]) => new THREE.Vector2(a, b)), 24); chest.scale(1, 1, 0.68);
  const S = 0.178, H = top - 0.16 + 0.022;
  add([paint(chest, WOOL), limb([-0.082, S, 0], [-0.112, 0.082, 0.075], 0.027, 0.023, WOOL), limb([-0.112, 0.082, 0.075], [-0.06, H, 0.2], 0.022, 0.016, WOOL), limb([0.082, S, 0], [0.115, 0.082, 0.075], 0.027, 0.023, WOOL), limb([0.115, 0.082, 0.075], [0.07, H, 0.2], 0.022, 0.016, WOOL), limb([-0.06, H, 0.2], [-0.045, H - 0.004, 0.222], 0.016, 0.013, SKIN), limb([0.07, H, 0.2], [0.055, H - 0.004, 0.222], 0.016, 0.013, SKIN)], body);
  const head = new THREE.Group(); head.position.set(0, 0.225, 0.004); body.add(head);
  const skull = new THREE.SphereGeometry(0.047, 24, 18); skull.scale(0.9, 1.12, 1); skull.translate(0, 0.055, 0.004);
  const hair = new THREE.SphereGeometry(0.0515, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.56); hair.scale(0.95, 1.1, 1); hair.rotateX(-0.5); hair.translate(0, 0.058, -0.003);
  const band = new THREE.TorusGeometry(0.053, 0.0045, 8, 24, Math.PI); band.translate(0, 0.058, 0); const mic = limb([0.05, 0.045, 0.01], [0.03, 0.02, 0.05], 0.003, 0.004, [0.7, 0.7, 0.68]);
  add([paint(skull, SKIN), limb([0, -0.02, 0], [0, 0.02, 0.002], 0.021, 0.02, SKIN), paint(hair, INK), paint(band, [0.7, 0.7, 0.68]), slab(0.014, 0.03, 0.026, -0.049, 0.05, 0, [0.7, 0.7, 0.68], 0.005), slab(0.014, 0.03, 0.026, 0.049, 0.05, 0, [0.7, 0.7, 0.68], 0.005), mic], head);
  studio.scene.add(group);
  studio.onLook((look) => { mat.color.set(look.dark ? '#8f8d85' : '#e6e5df'); shell.material.color.copy(mat.color); pool.material.opacity = look.dark ? 0.6 : 0.4; bulb.material.emissiveIntensity = look.dark ? 2.2 : 1.2; });
  return {
    group,
    /** t: the clock; busy: 0 nothing comes in, 1 cards come in. */
    pose(t, busy) { head.rotation.set(-0.12 * busy + 0.22 * (1 - busy) + 0.09 * busy * Math.sin(t * 4.1), (0.35 * Math.sin(t * 1.9) + 0.25) * busy + 0.06 * Math.sin(t * 0.7), 0); body.rotation.x = 0.05 + 0.03 * Math.sin(t * 1.1) + 0.03 * busy; },
  };
}
