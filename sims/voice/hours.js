// The week: 168 blocks, one for every hour, like the marks on the dial of a watch: 24 hours round, 7 days outward. An hour
// that has passed is orange. At the end the same 168 blocks stand up as "24/7": five by eight cells per sign, three deep.
import * as THREE from 'three';
import {jump, landed, lastFall, numberCells, pieceShape, tint} from '../shared-cards/number.js';
import {DAY, FIRST, T, WEEK, clamp, easeInOut, hourAt, hourPlace, mix, rng, smooth, two} from './model.js';

const DEPTH = 3;
/** The places of the 168 blocks in the number, bottom row first; the last one is at the top right in front. */
export function cells() {
  const flat = numberCells('24/7', {deep: 1, seed: 12}), out = [];
  for (const c of flat) for (let z = 0; z < DEPTH; z++) out.push({...c, z: z - 1, tone: ((c.tone * 7.3 + z * 0.61 + 9) % 2) - 1});
  out.sort((a, b) => a.y - b.y || a.k - b.k || a.z - b.z);
  const last = out.reduce((b, c, i) => (c.y === 7 && c.z === 1 && (b < 0 || c.x > out[b].x) ? i : b), -1);
  out.push(...out.splice(last, 1));
  return out;
}

export function createHours(place, P) {
  const spots = cells(), R = rng(21), n = WEEK, cell = P.sea * (P.narrow ? 0.0868 : 0.0828), size = cell * 0.957, grow = size / P.cube;
  const width = 23 * cell, floor = 0.05 + size / 2;
  // when each hour has passed: the clock read backwards
  const pass = new Float32Array(n);
  for (let k = 0, t = 0; k < n; k++) { while (hourAt(t) < FIRST + k + 0.999 && t < T.week) t += 1 / 240; pass[k] = t; }
  const list = Array.from({length: n}, (_, k) => {
    const hour = (FIRST + k) % WEEK, c = spots[k], from = hourPlace(hour, P), last = k === n - 1;
    const end = last ? T.land : mix(T.build + 0.95, T.last, (k / n) ** 0.9), fly = last ? 1.15 : 0.85 + R() * 0.12;
    return {k, hour, c, from, last, end, fly, back: T.open + 0.12 + (7 - c.y) * 0.06 + R() * 0.25, high: 0.9 + R() * 0.7, spin: (R() - 0.5) * 5, tone: c.tone, turn: (R() - 0.5) * 0.05};
  });

  // every block carries its own hour, pressed into its sides
  const CW = 96, sheet = document.createElement('canvas'), g = sheet.getContext('2d');
  sheet.width = CW * 24; sheet.height = CW * 7;
  g.fillStyle = '#fff'; g.fillRect(0, 0, sheet.width, sheet.height);
  g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,.5)';
  for (let i = 0; i < n; i++) { const x = (i % 24) * CW + CW / 2, y = Math.floor(i / 24) * CW; g.font = '700 27px "Mona Sans"'; g.fillText(DAY[Math.floor(i / 24)], x, y + 45); g.fillText(two(i % 24), x, y + 73); }
  const tex = new THREE.CanvasTexture(sheet);
  tex.anisotropy = 8;
  const geo = pieceShape(P.cube), cellOf = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2);
  list.forEach((h, i) => cellOf.setXY(i, h.hour % 24, 6 - Math.floor(h.hour / 24)));
  geo.setAttribute('cellOf', cellOf);
  const glow = {value: 0};
  const mat = place.misty(new THREE.MeshPhysicalMaterial({roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.18}), {
    key: 'hour', vertex: 'attribute vec2 cellOf; varying vec2 vMark;', body: 'vMark = (clamp(uv, .01, .99) + cellOf) / vec2(24., 7.);',
    fragment: 'varying vec2 vMark; uniform sampler2D marks; uniform float glow;', color: 'diffuseColor.rgb *= mix(1., texture2D(marks, vMark).r, .75);',
    glow: 'totalEmissiveRadiance += diffuseColor.rgb * glow * smoothstep(.12, .5, diffuseColor.r - diffuseColor.b);',
  }, {marks: {value: tex}, glow});
  const mesh = place.many(geo, mat, n);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), at = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color(), hot = new THREE.Color('#f2541a');
  return {
    list, width, cell, count: n, pass,
    /** meet: {hour, k, s}: an hour that is booked; k: 0 to 1, s: seconds since. lift(i): how far a visitor's finger pulls hour i up. */
    pose(t, {meets = [], lift = null, night = 0} = {}) {
      glow.value = 0.45 * night;
      for (const h of list) {
        const f = h.from, home = P.cube / 2, u = clamp((t - h.end + h.fly) / h.fly), b = easeInOut(clamp((t - h.back) / 0.95));
        const since = t - pass[h.k];
        let x = f.x, y = home, z = f.z, yaw = f.yaw + h.turn, tip = 0, big = 1, orange = clamp(since / 0.12) * (1 - smooth(0.35, 0.8, b));
        if (since > 0 && since < 0.5) y += 0.1 * P.cube / 0.2 * Math.sin((Math.PI * since) / 0.5);
        for (const o of meets) if (o.hour === h.hour) { orange = Math.max(orange, o.k); y -= P.cube * 0.42 * o.k * (o.s < 0.6 ? 1 + 0.7 * Math.exp(-7 * o.s) * Math.cos(16 * o.s) : 1) * (1 - u); }
        if (lift && lift.hour === h.hour) { y += lift.k * P.cube * 0.7; }
        if (u > 0) {
          const nx = h.c.x * cell, ny = floor + h.c.y * cell, nz = h.c.z * cell, k = h.last ? smooth(0, 0.5, u) : easeInOut(Math.min(1, u * 1.12)), air = 1 - b;
          if (h.last) { const hang = lastFall(clamp((u - 0.35) / 0.65)); y = mix(mix(y, ny + 0.85, smooth(0, 0.42, u)), ny, hang); }
          else y = mix(y, ny, k) + Math.sin(Math.PI * Math.min(1, u * 1.02)) * h.high * (u < 1 ? 1 : 0);
          x = mix(x, nx, k); z = mix(z, nz, k);
          let d = f.yaw; d -= Math.round(d / Math.PI) * Math.PI;
          yaw = mix(d, h.turn, k) + h.spin * Math.sin(Math.PI * k) * (h.last ? 0 : 1); tip = h.last ? 0 : Math.sin(Math.PI * Math.min(1, u)) * h.spin * 0.4;
          big = mix(1, grow, k) * (u >= 1 ? landed(t - h.end) : 1);
          y += jump(t - T.land, h.c.y) * cell / 0.225;
          if (b > 0) { x = mix(x, f.x, b); z = mix(z, f.z, b); y = mix(y, home, b) + Math.sin(Math.PI * b) * h.high * 0.8; big = mix(big, 1, b); yaw = mix(yaw, d, b); if (air <= 0) yaw = f.yaw + h.turn; }
        }
        m.compose(at.set(x, y, z), q.setFromEuler(e.set(tip, yaw, 0)), s3.setScalar(big));
        mesh.setMatrixAt(h.k, m);
        tint(col.copy(place.look.cube).lerp(hot, clamp(orange)), h.tone).toArray(mesh.instanceColor.array, h.k * 3);
      }
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    },
    dispose() { tex.dispose(); },
  };
}
