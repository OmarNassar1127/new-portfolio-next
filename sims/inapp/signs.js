// What shows itself when a question is answered: the needle under a pin, the light on a post, the lines round a bay, the
// edge of the zone, and the invoices that roll down from the windows.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {clamp, easeOut, smooth} from '../shared-cards/util.js';
import {T} from './model.js';
import {FIELDS} from './story.js';
import {BAYS, PLATE, POST, POSTS, TURN, ZONE, place} from './town.js';

const LONG = 0.5, WIDE = 0.155;
export function createSigns(studio, list, coarse, bill) {
  const {many, mats, misty} = studio, P = PLATE.h, pins = list.filter((m) => m.goal.stem), bills = list.filter((m) => m.goal.what === 'invoice'), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), off = new THREE.Color(), on = new THREE.Color('#ff5a14');
  const needle = many(new THREE.CylinderGeometry(0.0075, 0.0055, 1, 10).translate(0, -0.5, 0), mats.steel, pins.length);
  // lights that are grey until somebody asks: rings on the posts, lines round the bays, the dashes of the zone
  const flat = (mesh, n) => { mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); return mesh; }, lamp = misty(new THREE.MeshStandardMaterial({roughness: 0.5, emissive: '#fff', emissiveIntensity: 1})), first = lamp.onBeforeCompile;
  lamp.onBeforeCompile = (k) => { first(k); k.fragmentShader = k.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb * .75 * smoothstep(.1, .5, diffuseColor.r - diffuseColor.b);'); };
  lamp.customProgramCacheKey = () => 'lamp';
  const ring = flat(many(new THREE.TorusGeometry(0.024, 0.0068, 10, 26), lamp, POSTS.length, {cast: false}), POSTS.length);
  const bar = (w, d, x, z) => { const g = new THREE.BoxGeometry(w, 0.008, d); g.translate(x, 0.004, z); return g; }, bay = flat(many(mergeGeometries([bar(0.52, 0.018, 0, 0.39), bar(0.52, 0.018, 0, -0.39), bar(0.018, 0.78, 0.26, 0), bar(0.018, 0.78, -0.26, 0)]), lamp, BAYS.length, {cast: false}), BAYS.length);
  const dashes = 27, zone = flat(many(new THREE.BoxGeometry(0.13, 0.006, 0.026), lamp, dashes, {cast: false}), dashes);

  // the invoices: a strip of paper that gets longer, and the roll at its end that gets thinner
  const paper = document.createElement('canvas'), c = paper.getContext('2d'); paper.width = 256; paper.height = Math.round((256 * LONG) / WIDE);
  { const w = 256, h = paper.height; c.fillStyle = '#fbfaf5'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2541a'; c.fillRect(0, 0, w, 58); c.fillStyle = '#161614'; c.font = '740 42px "Mona Sans", sans-serif'; c.fillText(bill.name, 22, 124); c.font = '520 25px "Mona Sans", sans-serif'; c.fillStyle = '#77766f';
    const row = (y, a, b, bold) => { c.font = `${bold ? 740 : 540} ${bold ? 32 : 25}px "Mona Sans", sans-serif`; c.fillStyle = bold ? '#161614' : '#55544e'; c.textAlign = 'left'; c.fillText(a, 22, y); c.textAlign = 'right'; c.fillText(b, w - 22, y); };
    row(196, `${bill.trip} 3 ${bill.month}`, '8,40'); row(250, `${bill.trip} 11 ${bill.month}`, '12,10'); row(304, `${bill.trip} 24 ${bill.month}`, '6,90'); row(358, bill.km, '9,00'); row(412, bill.plan, '9,00'); c.fillStyle = '#c9c8c1'; c.fillRect(22, 446, w - 44, 4); row(500, bill.total, '45,40', true); c.fillStyle = '#161614'; c.beginPath(); c.roundRect(22, 560, w - 44, 66, 33); c.fill(); c.fillStyle = '#fbfaf5'; c.textAlign = 'center'; c.font = '680 27px "Mona Sans", sans-serif'; c.fillText(bill.paid, w / 2, 602); }
  const tex = new THREE.CanvasTexture(paper); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const sheet = new THREE.PlaneGeometry(WIDE, 1, 1, 14).translate(0, -0.5, 0), roll = new THREE.InstancedBufferAttribute(new Float32Array(bills.length), 1); sheet.setAttribute('roll', roll);
  const mat = misty(new THREE.MeshStandardMaterial({map: tex, roughness: 0.75, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: tex})), was = mat.onBeforeCompile, grow = (k) => { k.vertexShader = k.vertexShader.replace('#include <common>', '#include <common>\nattribute float roll;').replace('#include <begin_vertex>', `float down = min(-position.y * ${LONG}, roll * ${LONG}); vec3 transformed = vec3(position.x, -down, .012 * sin(down * 9.) * (1. - roll * .6));`); };
  mat.onBeforeCompile = (k) => { was(k); grow(k); k.vertexShader = k.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = vEmissiveMapUv = vec2(uv.x, 1. - min(-position.y, roll));`); };
  mat.customProgramCacheKey = () => 'invoice';
  const papers = many(sheet, mat, bills.length); papers.customDepthMaterial = new THREE.MeshDepthMaterial({side: THREE.DoubleSide}); papers.customDepthMaterial.onBeforeCompile = grow;
  const curl = many(new THREE.CylinderGeometry(1, 1, WIDE, coarse ? 10 : 16).rotateZ(Math.PI / 2), misty(new THREE.MeshStandardMaterial({color: '#efeee8', roughness: 0.75})), bills.length);
  studio.onLook((look) => { off.set(look.dark ? '#45443f' : '#c9c8c0'); mat.color.set(look.dark ? '#b9b7ae' : '#ffffff'); mat.emissiveIntensity = look.dark ? 0.3 : 0.34; curl.material.color.set(look.dark ? '#8f8d85' : '#efeee8'); });
  const shine = (mesh, i, k) => col.copy(off).lerp(on, k).toArray(mesh.instanceColor.array, i * 3);

  return {
    /** at: the messages; leave(m): when its piece goes to the number. */
    pose(t, at, leave) {
      const rest = 1 - smooth(T.open, T.open + 0.8, t);
      pins.forEach((m, i) => {
        const o = m.i * FIELDS, g = m.goal, up = clamp((t - m.land + 0.03) / 0.05) * (1 - clamp((t - leave(m) + 0.02) / 0.12)), bottom = P + g.y - P - g.box[1] - g.stem;
        needle.setMatrixAt(i, m4.compose(v.set(at[o], at[o + 1] - at[o + 8] * 0.96, at[o + 2]), q.identity(), s.set(up, up ? Math.max(0.01, at[o + 1] - at[o + 8] * 0.96 - bottom) : 0, up)));
      });
      const lit = (m) => (m ? smooth(m.land, m.land + 0.15, t) * rest : 0), spot = (what, i) => list.find((m) => m.goal.what === what && m.goal.spot === i);
      POSTS.forEach(([a, b], i) => { const [x, z] = place(a, b + 0.037); ring.setMatrixAt(i, m4.compose(v.set(x, P + POST * 0.78, z), q.setFromAxisAngle(Y, TURN), s.setScalar(1))); shine(ring, i, lit(spot('post', i))); });
      BAYS.forEach(([a, b], i) => { const k = lit(spot('bay', i)), [x, z] = place(a + 0.09, b), age = t - spot('bay', i).land; bay.setMatrixAt(i, m4.compose(v.set(x, P, z), q.setFromAxisAngle(Y, TURN), s.set(1, 1, 1).multiplyScalar(k > 0 ? k * (1 + 0.12 * Math.exp(-6 * age) * Math.cos(14 * age)) : 0))); shine(bay, i, 1); });
      const ask = Math.min(...list.filter((m) => m.goal.what === 'zone').map((m) => m.land));
      for (let i = 0; i < dashes; i++) { const [x, z] = place(-2.6 + i * 0.2, ZONE), k = smooth(ask + i * 0.018, ask + 0.12 + i * 0.018, t) * rest; zone.setMatrixAt(i, m4.compose(v.set(x, P + 0.003, z), q.setFromAxisAngle(Y, TURN), s.setScalar(1))); shine(zone, i, k); }
      bills.forEach((m, i) => {
        const g = m.goal, k = easeOut((t - m.land - 0.05) / 1.05) * rest, bounce = 1 + 0.05 * Math.exp(-5 * Math.max(0, t - m.land - 0.7)) * Math.sin(16 * (t - m.land - 0.7)) * (t > m.land + 0.7 ? 1 : 0), nx = Math.sin(g.yaw), nz = Math.cos(g.yaw), top = g.y - g.box[1] - 0.012;
        roll.array[i] = clamp(k * bounce, 0, 1.05);
        papers.setMatrixAt(i, m4.compose(v.set(g.x + nx * 0.026, top, g.z + nz * 0.026), q.setFromAxisAngle(Y, g.yaw), s.setScalar(k > 0.01 ? 1 : 0)));
        const r = k > 0.01 ? 0.022 - 0.014 * k : 0; curl.setMatrixAt(i, m4.compose(v.set(g.x + nx * (0.03 + r * 0.6), top - LONG * roll.array[i], g.z + nz * (0.03 + r * 0.6)), q, s.set(r ? 1 : 0, r, r)));
      });
      for (const k of [needle, ring, bay, zone, papers, curl]) k.instanceMatrix.needsUpdate = true;
      for (const k of [ring, bay, zone]) k.instanceColor.needsUpdate = true;
      roll.needsUpdate = true;
    },
    dispose() { tex.dispose(); papers.customDepthMaterial.dispose(); },
  };
}
