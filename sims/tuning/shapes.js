// Turned, cut and wound metal. Edges are crisp because every bevel has its own faces; tangents run round the axis, so
// brushed steel gets the long lights of a real turned part. Everything is made around z, front towards +z.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;

/** A turned part. profile: [[radius, z], ...] walked with the metal on the left hand: closed when the ends meet. smooth: angle below which two faces share a shade. */
export function turn(profile, seg = 96, smooth = 0.5) {
  const pos = [], nor = [], tan = [], uv = [], idx = [], n = profile.length - 1, closed = Math.hypot(profile[0][0] - profile[n][0], profile[0][1] - profile[n][1]) < 1e-6;
  const face = profile.slice(0, -1).map((p, i) => { const q = profile[i + 1], dr = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dr, dz) || 1; return [dz / l, -dr / l]; });
  const soft = (a, b) => { if (!a || !b || a[0] * b[0] + a[1] * b[1] < Math.cos(smooth)) return null; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
  for (let i = 0; i < n; i++) {
    const f = face[i], before = i ? face[i - 1] : closed ? face[n - 1] : null, after = i < n - 1 ? face[i + 1] : closed ? face[0] : null, base = pos.length / 3;
    for (const [p, m, v] of [[profile[i], soft(before, f) ?? f, 0], [profile[i + 1], soft(f, after) ?? f, 1]]) for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * TAU, c = Math.cos(a), s = Math.sin(a);
      pos.push(p[0] * c, p[0] * s, p[1]); nor.push(m[0] * c, m[0] * s, m[1]); tan.push(-s, c, 0, 1); uv.push(j / seg, v);
    }
    for (let j = 0; j < seg; j++) { const a = base + j, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('tangent', new THREE.Float32BufferAttribute(tan, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

/** A flat ring from radius a to b and from z0 to z1, with bevels. */
export const ring = (a, b, z0, z1, bevel = 0.012, seg = 96) => { const e = bevel; return turn([[b - e, z0], [b, z0 + e], [b, z1 - e], [b - e, z1], [a + e, z1], [a, z1 - e], [a, z0 + e], [a + e, z0], [b - e, z0]], seg); };

/** An outline cut out of plate: holes are paths. */
export function plate(shape, thick, bevel = 0.01, curve = 48) {
  const g = new THREE.ExtrudeGeometry(shape, {depth: thick - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: curve});
  g.translate(0, 0, bevel);
  return round(g);
}

/** Gives a cut plate round walls: faces that meet at less than 30 degrees share their shade. */
function round(g) {
  const p = g.attributes.position, n = g.attributes.normal, at = new Map(), key = (i) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i); at.has(k) ? at.get(k).push(i) : at.set(k, [i]); }
  const old = n.array.slice(), tan = new Float32Array(p.count * 4);
  for (const same of at.values()) for (const i of same) {
    let x = 0, y = 0, z = 0;
    for (const j of same) if (old[i * 3] * old[j * 3] + old[i * 3 + 1] * old[j * 3 + 1] + old[i * 3 + 2] * old[j * 3 + 2] > 0.86) { x += old[j * 3]; y += old[j * 3 + 1]; z += old[j * 3 + 2]; }
    const l = Math.hypot(x, y, z) || 1;
    n.setXYZ(i, x / l, y / l, z / l);
    const r = Math.hypot(p.getX(i), p.getY(i)) || 1;
    tan.set([-p.getY(i) / r, p.getX(i) / r, 0, 1], i * 4);
  }
  g.setAttribute('tangent', new THREE.BufferAttribute(tan, 4));
  return g;
}

export const circle = (r, x = 0, y = 0) => new THREE.Path().absarc(x, y, r, 0, TAU, true);

/** The outline of a gear with n teeth around radius r. inside: for a ring gear, whose teeth point inwards. */
export function gearPath(n, r, tooth, inside = false, Kind = THREE.Shape) {
  const s = new Kind(), step = TAU / n, lo = r - tooth * (inside ? 0.9 : 1.1), hi = r + tooth * (inside ? 1.1 : 0.9);
  const at = (a, q) => [Math.cos(a) * q, Math.sin(a) * q];
  for (let i = 0; i < n; i++) for (const [f, q] of [[-0.29, lo], [-0.13, hi], [0.13, hi], [0.29, lo]]) { const [x, y] = at((i + f) * step, q); i === 0 && f === -0.29 ? s.moveTo(x, y) : s.lineTo(x, y); }
  s.closePath();
  return s;
}

/** A coil spring of length 1, to be stretched along z. */
export function spring(r, wire, turns) {
  class Coil extends THREE.Curve { getPoint(u, out = new THREE.Vector3()) { const a = u * turns * TAU; return out.set(Math.cos(a) * r, Math.sin(a) * r, u); } }
  return new THREE.TubeGeometry(new Coil(), turns * 40, wire, 8);
}

/** Several shapes as one. */
export const weld = (...list) => mergeGeometries(list.map((g) => { const f = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(f.attributes)) if (!['position', 'normal'].includes(k)) f.deleteAttribute(k); return f; }));
