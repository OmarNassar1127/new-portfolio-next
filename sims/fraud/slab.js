// The invoices: A4 sheets of dark steel, 15 cm thick, with the words inlaid in white. And the same sheet in shards, each
// with its own bit of the words.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {rng} from '../shared-cards/util.js';
import {AMOUNT, HISTORY, SLAB} from './model.js';

const {w, h, d} = SLAB, BLANK = [0.012, 0.5];
/** Where the bead of payment i sits on the sheet, from its middle. */
export const beadAt = (i) => [(i - (HISTORY - 1) / 2) * 0.0722, -0.555];

/** r: white inlay, g: the grain of brushed steel. */
const WORDS = {en: ['Invoice', 'Rental car', '1 month', `Last ${HISTORY} payments`], nl: ['Factuur', 'Huurauto', '1 maand', `Laatste ${HISTORY} betalingen`]};
function face(size, lang) {
  const [invoice, car, month, last] = WORDS[lang];
  const c = document.createElement('canvas'), W = c.width = size, H = c.height = Math.round(size * h), g = c.getContext('2d'), u = W / 1000, R = rng(3);
  g.fillStyle = 'rgb(0,128,0)'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,${R() < 0.5 ? 70 : 190},0,${0.05 + 0.1 * R()})`; g.fillRect((R() - 0.3) * W, R() * H, (0.2 + R() * 0.8) * W, u * (0.6 + R() * 1.6)); }
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = g.strokeStyle = 'rgb(255,0,0)';
  const text = (s, x, y, px, weight, align = 'left', space = -0.02) => { g.font = `${weight} ${px * u}px "Mona Sans", sans-serif`; g.textAlign = align; g.letterSpacing = `${space * px * u}px`; g.fillText(s, x * u, y * u); };
  text(invoice, 78, 214, 168, 720, 'left', -0.04);
  // the car this month is for
  g.save(); g.translate(716 * u, 96 * u); g.scale(1.02 * u, 1.02 * u);
  g.beginPath(); g.moveTo(8, 92); g.lineTo(8, 66); g.quadraticCurveTo(10, 54, 26, 51); g.lineTo(54, 46); g.lineTo(84, 18); g.quadraticCurveTo(92, 10, 106, 10); g.lineTo(140, 10); g.quadraticCurveTo(152, 10, 160, 20); g.lineTo(180, 46); g.quadraticCurveTo(204, 50, 204, 70); g.lineTo(204, 92); g.closePath();
  g.lineWidth = 11; g.lineJoin = 'round'; g.stroke();
  g.restore();
  g.save(); g.globalCompositeOperation = 'source-over';
  for (const x of [768, 876]) { g.fillStyle = 'rgb(0,128,0)'; g.beginPath(); g.arc(x * u, 190 * u, 34 * u, 0, 7); g.fill(); g.fillStyle = 'rgb(255,128,0)'; g.beginPath(); g.arc(x * u, 190 * u, 21 * u, 0, 7); g.fill(); }
  g.restore();
  const line = (y) => g.fillRect(78 * u, y * u, 844 * u, 5 * u);
  line(306);
  text(car, 78, 402, 68, 560); text(month, 922, 402, 68, 560, 'right');
  line(456);
  text(`€${AMOUNT.toLocaleString(lang === 'nl' ? 'nl-NL' : 'en-US')}`, 66, 830, 300, 760, 'left', -0.055);
  text(last, 78, 1160, 62, 560);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
  return t;
}

/** Cuts the sheet into n shards, smaller where the hammer hits. Each: its outline and its middle. */
function shards(n, seed) {
  const R = rng(seed), seeds = [];
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + R() * 0.7, r = 0.95 * ((i + 0.5) / n) ** 0.95; seeds.push([Math.cos(a) * r * 0.62 + (R() - 0.5) * 0.05, Math.sin(a) * r * 0.86 + (R() - 0.5) * 0.05]); }
  const inside = seeds.filter(([x, y]) => Math.abs(x) < w / 2 && Math.abs(y) < h / 2);
  return inside.map(([sx, sy]) => {
    let poly = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    for (const [ox, oy] of inside) {
      if (ox === sx && oy === sy) continue;
      const nx = ox - sx, ny = oy - sy, k = (ox * ox + oy * oy - sx * sx - sy * sy) / 2, far = ([x, y]) => x * nx + y * ny - k, cut = [];
      poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], da = far(a), db = far(b); if (da <= 0) cut.push(a); if (da * db < 0) { const s = da / (da - db); cut.push([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]); } });
      poly = cut;
      if (poly.length < 3) break;
    }
    return poly;
  }).filter((p) => p.length > 2).map((poly) => ({poly, x: poly.reduce((s, p) => s + p[0], 0) / poly.length, y: poly.reduce((s, p) => s + p[1], 0) / poly.length}));
}

export function createSlabs(studio, count, coarse, lang) {
  const tex = face(coarse ? 720 : 1100, lang), mat = studio.misty(new THREE.MeshStandardMaterial({roughness: 0.34, metalness: 0.85}));
  const paint = {value: new THREE.Color()}, glow = {value: new THREE.Color()}, night = {value: 0}, misty = mat.onBeforeCompile;
  mat.vertexColors = false;
  mat.onBeforeCompile = (s) => {
    misty(s);
    Object.assign(s.uniforms, {sheet: {value: tex}, paint, glow, night});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aFace; varying vec2 vFace; varying vec3 vCut;\n#ifdef USE_INSTANCING\nattribute vec3 iCut;\n#endif')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFace = aFace; vCut = vec3(1., 1., 0.);\n#ifdef USE_INSTANCING\nvCut = iCut;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D sheet; uniform vec3 paint, glow; uniform float night; varying vec2 vFace; varying vec3 vCut;')
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        vec2 ink = texture2D(sheet, vFace).rg;
        roughnessFactor = clamp(roughnessFactor + (ink.g - .5) * .5, .1, 1.); roughnessFactor = mix(roughnessFactor, .55, ink.r);
        metalnessFactor *= 1. - ink.r; diffuseColor.rgb = mix(diffuseColor.rgb, paint, ink.r);
        // where it will break: a ring round every payment to come
        vec2 room = vec2(${(w * 0.93).toFixed(3)}, ${(h * 0.95).toFixed(3)}), cell = room / max(vCut.xy, 1.), at = (vFace - .5) * vec2(${w.toFixed(3)}, ${h.toFixed(3)}) + room * .5;
        vec2 near = (fract(at / cell) - .5) * cell; float r = min(cell.x, cell.y) * .47, off = abs(length(near) - r), px = fwidth(at.x) + fwidth(at.y);
        float inside = step(0., at.x) * step(0., at.y) * step(at.x, room.x) * step(at.y, room.y) * step(.02, vFace.x), ring = vCut.z * inside * smoothstep(.006 + px, .003, off);
        metalnessFactor *= 1. - ring;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += paint * ink.r * night + glow * (ring + vCut.z * inside * .22 * exp(-off * 34.)); diffuseColor.rgb *= 1. - ring;');
  };
  mat.customProgramCacheKey = () => 'sheet';

  const geo = new RoundedBoxGeometry(w, h, d, 3, 0.022), pos = geo.attributes.position, nor = geo.attributes.normal, uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i += 3) { // three corners per triangle: only the front carries the words
    const front = [0, 1, 2].every((k) => nor.getZ(i + k) > 0.2);
    for (let k = 0; k < 3; k++) uv.set(front ? [pos.getX(i + k) / w + 0.5, pos.getY(i + k) / h + 0.5] : BLANK, (i + k) * 2);
  }
  geo.setAttribute('aFace', new THREE.BufferAttribute(uv, 2));
  const cut = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
  geo.setAttribute('iCut', cut);
  const whole = studio.many(geo, mat, count);

  // ── the shards ────────────────────────────────────────────────────────────────────────────────────────────────────
  // sheets: 0 the front of the big strike, 1 its back, 2.. the fronts of the quick ones. All in one mesh, moved here.
  const sheets = [[coarse ? 70 : 92, 5, 1], [coarse ? 24 : 34, 8, -1], ...[11, 12, 13, 14].map((s) => [coarse ? 18 : 26, s, 1])].map(([n, seed, side]) => ({side, list: shards(n, seed)}));
  const P = [], N = [], F = [], I = [], all = [];
  sheets.forEach((sheet, k) => sheet.list.forEach((s, i) => {
    const R = rng(k * 991 + i), from = P.length / 3, z = 0.022, q = s.poly, add = (x, y, zz, nx, ny, nz, f) => { P.push(x - s.x, y - s.y, zz); N.push(nx, ny, nz); F.push(...(f ? [x / w + 0.5, y / h + 0.5] : BLANK)); return P.length / 3 - 1; };
    for (const e of [1, -1]) { const at = q.map(([x, y]) => add(x, y, z * e, 0, 0, e, e === 1 && sheet.side === 1)); for (let j = 1; j < q.length - 1; j++) I.push(at[0], at[e > 0 ? j : j + 1], at[e > 0 ? j + 1 : j]); }
    q.forEach((a, j) => { const b = q[(j + 1) % q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, v = [add(...a, z, nx, ny, 0), add(...a, -z, nx, ny, 0), add(...b, z, nx, ny, 0), add(...b, -z, nx, ny, 0)]; I.push(v[0], v[1], v[2], v[2], v[1], v[3]); });
    all.push({k, side: sheet.side, x: s.x, y: s.y, from, to: P.length / 3, r: Math.hypot(s.x, s.y), a: R(), b: R(), c: R(), e: R(), axis: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize()});
  }));
  const P0 = new Float32Array(P), N0 = new Float32Array(N), broken = new THREE.BufferGeometry(), place = new THREE.BufferAttribute(new Float32Array(P.length), 3), normal = new THREE.BufferAttribute(new Float32Array(N.length), 3);
  broken.setAttribute('position', place); broken.setAttribute('normal', normal); broken.setAttribute('aFace', new THREE.BufferAttribute(new Float32Array(F), 2)); broken.setIndex(I);
  const bits = new THREE.Mesh(broken, mat);
  bits.frustumCulled = false; bits.castShadow = bits.receiveShadow = true;
  studio.scene.add(bits);

  studio.onLook((look) => { mat.color.set(look.dark ? '#46453f' : look.metal); paint.value.set(look.dark ? '#f1f0ea' : '#f4f3ee'); night.value = look.dark ? 0.32 : 0.04; glow.value.set('#ff4a10').multiplyScalar(look.dark ? 1.25 : 1.1); });
  const m4 = new THREE.Matrix4(), e = new THREE.Matrix3(), at = new THREE.Vector3(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(1, 1, 1), none = new THREE.Matrix4().makeScale(0, 0, 0), o = {x: 0, y: 0, z: 0, turn: 0, size: 0};
  return {
    all, beads: null,
    /** cutK: how bright the rings are, for cols x rows payments. */
    set(i, x, y, z, tilt = 0, cols = 1, rows = 1, cutK = 0) { whole.setMatrixAt(i, m4.compose(at.set(x, y, z), q4.setFromAxisAngle(at.clone().set(1, 0, 0), tilt), s3)); cut.setXYZ(i, cols, rows, cutK); },
    hide(i) { whole.setMatrixAt(i, none); },
    /** move(shard, o) fills o: x, y, z, turn round its axis, size. */
    pose(move) {
      const p = place.array, n = normal.array;
      let any = false;
      for (const s of all) {
        o.size = 0;
        move(s, o);
        if (!o.size) { if (s.shown) p.fill(0, s.from * 3, s.to * 3); s.shown = false; continue; }
        any = s.shown = true;
        const E = e.setFromMatrix4(m4.makeRotationAxis(s.axis, o.turn)).elements;
        for (let i = s.from * 3; i < s.to * 3; i += 3) {
          const a = P0[i] * o.size, b = P0[i + 1] * o.size, c = P0[i + 2] * o.size, u = N0[i], v = N0[i + 1], t = N0[i + 2];
          p[i] = E[0] * a + E[3] * b + E[6] * c + o.x; p[i + 1] = E[1] * a + E[4] * b + E[7] * c + o.y; p[i + 2] = E[2] * a + E[5] * b + E[8] * c + o.z;
          n[i] = E[0] * u + E[3] * v + E[6] * t; n[i + 1] = E[1] * u + E[4] * v + E[7] * t; n[i + 2] = E[2] * u + E[5] * v + E[8] * t;
        }
      }
      if (any || bits.visible) place.needsUpdate = normal.needsUpdate = true;
      bits.visible = any;
    },
    send() { whole.instanceMatrix.needsUpdate = cut.needsUpdate = true; },
    dispose: () => tex.dispose(),
  };
}
