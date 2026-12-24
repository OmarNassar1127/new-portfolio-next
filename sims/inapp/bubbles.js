// The messages. One shape that can be a speech bubble of any width, a tile on the ground, the head of a pin, a window, a
// letter or a block of the number: the graphics chip gets its half sizes and pulls the corners there. The question is on the front, the answer on
// the back, so an answer is a flip.
import * as THREE from 'three';
import {tint} from '../shared-cards/number.js';

export const TYPE = {size: 0.088, line: 0.104, cellW: 1.24, cellH: 0.27, padX: 0.066};
/** Signs for the head of a pin: how to draw them in a box of 1 by 1 round the middle. */
export const SIGNS = ['key', 'why', 'yes', 'bolt', 'park'];
const DRAW = {
  key(c) { c.lineWidth = 0.13; c.beginPath(); c.arc(-0.22, 0, 0.19, 0, 7); c.moveTo(-0.03, 0); c.lineTo(0.44, 0); c.lineTo(0.44, 0.2); c.moveTo(0.22, 0); c.lineTo(0.22, 0.16); c.stroke(); },
  why(c) { c.beginPath(); c.roundRect(-0.085, -0.46, 0.17, 0.58, 0.07); c.fill(); c.beginPath(); c.arc(0, 0.34, 0.11, 0, 7); c.fill(); },
  yes(c) { c.lineWidth = 0.16; c.beginPath(); c.moveTo(-0.36, 0.02); c.lineTo(-0.1, 0.28); c.lineTo(0.38, -0.27); c.stroke(); },
  bolt(c) { c.beginPath(); [[0.12, -0.5], [-0.28, 0.08], [-0.02, 0.08], [-0.12, 0.5], [0.28, -0.1], [0.02, -0.1]].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); },
  park(c) { c.font = '760 1.1px "Mona Sans", sans-serif'; c.textAlign = 'center'; c.fillText('P', 0.02, 0.4); },
};
const BEV = 0.013, COLS = 8;

/** Corner rings: every point knows its corner, its direction out of the round, and how far the edge is cut there. */
function shape(arc) {
  const corner = [], dir = [], cut = [], nor = [], tail = [], idx = [], ring = (z, inset, back, nz) => {
    const start = corner.length / 2;
    for (let q = 0; q < 4; q++) for (let i = 0; i <= arc; i++) {
      const a = (q + i / arc) * Math.PI / 2, x = Math.cos(a), y = Math.sin(a), s = Math.sqrt(1 - nz * nz);
      corner.push(q === 0 || q === 3 ? 1 : -1, q < 2 ? 1 : -1); dir.push(x, y); cut.push(inset, z * 1, back); nor.push(x * s, y * s, nz * z); tail.push(0, 0, 0);
    }
    return start;
  };
  const n = 4 * (arc + 1), rows = [];
  for (const [z, list] of [[1, [[BEV, 0, 1], [BEV * 0.62, BEV * 0.08, 0.92], [BEV * 0.29, BEV * 0.29, 0.707], [BEV * 0.08, BEV * 0.62, 0.38], [0, BEV, 0]]], [-1, [[0, BEV, 0], [BEV * 0.08, BEV * 0.62, 0.38], [BEV * 0.29, BEV * 0.29, 0.707], [BEV * 0.62, BEV * 0.08, 0.92], [BEV, 0, 1]]]]) for (const [inset, back, nz] of list) rows.push(ring(z, inset, back, nz));
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const a = rows[r] + i, b = rows[r] + ((i + 1) % n), c = rows[r + 1] + i, d = rows[r + 1] + ((i + 1) % n); idx.push(a, c, b, b, c, d); }
  for (const [r, flip] of [[ring(1, BEV, 0, 1), false], [ring(-1, BEV, 0, 1), true]]) for (let i = 1; i < n - 1; i++) idx.push(...(flip ? [r, r + i + 1, r + i] : [r, r + i, r + i + 1]));
  // the little tail, bottom left on the front: a curved wedge
  const T = []; for (let i = 0; i <= 8; i++) { const u = i / 8; T.push([-0.012 - 0.052 * u ** 1.5, 0.01 - 0.062 * u ** 0.8]); } for (let i = 8; i >= 0; i--) { const u = i / 8; T.push([0.062 - 0.126 * u ** 0.62, 0.01 - 0.062 * u ** 1.25]); }
  const face = (z) => { const s = corner.length / 2; for (const [x, y] of T) { corner.push(-1, -1); dir.push(0, 0); cut.push(0, z, 0); nor.push(0, 0, z); tail.push(x, y, 1); } return s; };
  const f = face(1), b = face(-1), m = T.length;
  for (let i = 0; i < 8; i++) { const j = m - 1 - i; idx.push(f + i, f + i + 1, f + j, f + i + 1, f + j - 1, f + j, b + i, b + j, b + i + 1, b + i + 1, b + j, b + j - 1); }
  const rim = [1, -1].map((z) => { const s = corner.length / 2; T.forEach(([x, y], i) => { const p = T[(i + m - 1) % m], q = T[(i + 1) % m], nx = q[1] - p[1], ny = p[0] - q[0], l = Math.hypot(nx, ny) || 1; corner.push(-1, -1); dir.push(0, 0); cut.push(0, z, 0); nor.push(-nx / l, -ny / l, 0); tail.push(x, y, 1); }); return s; });
  for (let i = 0; i < m; i++) { const j = (i + 1) % m; idx.push(rim[0] + i, rim[0] + j, rim[1] + i, rim[0] + j, rim[1] + j, rim[1] + i); }
  const g = new THREE.InstancedBufferGeometry(), A = (k, v, n2) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, n2));
  A('position', new Float32Array((corner.length / 2) * 3), 3); A('normal', nor, 3); A('corner', corner, 2); A('dir', dir, 2); A('cut', cut, 3); A('tail', tail, 3);
  g.setIndex(idx);
  return g;
}

const HEAD = 'attribute vec4 iBox, iInfo; attribute vec2 corner, dir; attribute vec3 cut, tail; varying vec3 vLocal; varying vec4 vInfo; varying float vSide; varying vec2 vHalf;';
const BODY = `vec3 transformed;
  { float rr = iBox.w; vec2 off = dir * max(rr - cut.x, 0.); transformed = vec3(corner * (iBox.xy - rr) + off, cut.y * (iBox.z - cut.z * min(1., iBox.z / ${(BEV * 1.4).toFixed(4)})));
    if (tail.z > .5) transformed = vec3(-iBox.x + rr * .55, -iBox.y, cut.y * iBox.z * .82) + vec3(tail.xy * iInfo.w, 0.);
    vLocal = transformed; vInfo = iInfo; vSide = cut.y; vHalf = iBox.xy; }`;

/** list: [{q, a}], one per message; `/` in a text is a new line. */
export function createBubbles(studio, list, {coarse, big = 1}) {
  const n = list.length, geo = shape(coarse ? 5 : 8), box = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), info = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  geo.setAttribute('iBox', box); geo.setAttribute('iInfo', info);

  // every text once in one big picture; only one channel, it is a mask
  const rows = Math.ceil(((n + SIGNS.length) * 2) / COLS), cw = coarse ? 400 : 500, ch = Math.round((cw * TYPE.cellH) / TYPE.cellW), sheet = document.createElement('canvas'), ctx = sheet.getContext('2d', {willReadFrequently: false});
  sheet.width = cw * COLS; sheet.height = ch * rows;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, sheet.width, sheet.height);
  const write = (c, text, x, y, w, h) => { // in the middle of its place; returns the width in world units
    const k = w / TYPE.cellW, font = (size, bold) => { c.font = `${bold} ${size * k}px "Mona Sans", sans-serif`; try { c.letterSpacing = `${-0.012 * size * k}px`; } catch { /* older Safari */ } };
    const lines = text.split('/').map((l) => { const button = l[0] === '>', t = button ? l.slice(1) : l; font(button ? 0.07 : TYPE.size, button ? 680 : 620); return {t, button, w: c.measureText(t).width + (button ? 0.09 * k : 0)}; }), wide = Math.max(...lines.map((l) => l.w)), left = x + (w - wide) / 2, high = lines.reduce((s2, l) => s2 + (l.button ? 0.136 : TYPE.line), 0);
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    let at = y + h / 2 - (high / 2) * k;
    for (const l of lines) {
      font(l.button ? 0.07 : TYPE.size, l.button ? 680 : 620);
      c.fillStyle = '#fff';
      if (l.button) { // a button: a filled pill, the words are cut out of it
        c.beginPath(); c.roundRect(left, at + 0.026 * k, l.w, 0.11 * k, 0.055 * k); c.fill();
        c.fillStyle = '#000'; c.fillText(l.t, left + 0.045 * k, at + 0.106 * k); at += 0.136 * k;
      } else { c.fillText(l.t, left, at + (TYPE.line / 2 + TYPE.size * 0.34) * k); at += TYPE.line * k; }
    }
    return wide / k;
  };
  const widths = list.map((m, i) => [m.q, m.a].map((text, s) => { const c = i * 2 + s; return write(ctx, text, (c % COLS) * cw, Math.floor(c / COLS) * ch, cw, ch) / 2 + TYPE.padX; }));
  SIGNS.forEach((name, i) => [0, 1].forEach((side) => { const c = (n + i) * 2 + side; ctx.save(); ctx.translate((c % COLS + 0.5) * cw, (Math.floor(c / COLS) + 0.5) * ch); ctx.scale((0.118 * cw) / TYPE.cellW, (0.118 * cw) / TYPE.cellW); ctx.fillStyle = ctx.strokeStyle = '#fff'; ctx.lineCap = ctx.lineJoin = 'round'; ctx.textBaseline = 'alphabetic'; try { ctx.letterSpacing = '0px'; } catch { /* older Safari */ } DRAW[name](ctx); ctx.restore(); }));
  const mask = (canvas) => { const t = new THREE.CanvasTexture(canvas); t.format = THREE.RedFormat; t.colorSpace = THREE.NoColorSpace; t.anisotropy = coarse ? 4 : 8; return t; };
  const atlas = mask(sheet), near = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = coarse ? 1024 : 1792; c.height = Math.round((c.width * TYPE.cellH) / TYPE.cellW); return {c, tex: mask(c)}; });
  const u = {atlas: {value: atlas}, nearQ: {value: near[0].tex}, nearA: {value: near[1].tex}, nearId: {value: -1}, heat: {value: 0.12}, scale: {value: big}};

  const mat = studio.misty(new THREE.MeshPhysicalMaterial({roughness: 0.55, clearcoat: 0.22, clearcoatRoughness: 0.25})), first = mat.onBeforeCompile;
  mat.onBeforeCompile = (s) => {
    first(s);
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <begin_vertex>', BODY);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D atlas, nearQ, nearA; uniform float nearId, heat, scale; varying vec3 vLocal; varying vec4 vInfo; varying float vSide; varying vec2 vHalf;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 uv = vec2(vLocal.x * sign(vSide), vLocal.y) / scale / vec2(${TYPE.cellW}, ${TYPE.cellH}) + .5, gx = dFdx(uv), gy = dFdy(uv);
        float c = vInfo.x * 2. + step(vSide, 0.), ink = 0.;
        if (vInfo.x > -.5 && abs(vSide) > .99 && uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1. && vInfo.z > .01) {
          if (abs(vInfo.x - nearId) < .5) ink = vSide > 0. ? textureGrad(nearQ, uv, gx, gy).r : textureGrad(nearA, uv, gx, gy).r;
          else { vec2 g = vec2(${COLS}., ${rows}.); ink = textureGrad(atlas, (vec2(mod(c, g.x), g.y - 1. - floor(c / g.x)) + clamp(uv, .004, .996)) / g, gx / g, gy / g).r; }
        }
        ink *= max(vInfo.z, 0.);
        // a letter: the flap, two thin lines from the corners to the middle
        if (vInfo.x < -.5) { vec2 p = vLocal.xy / vHalf; float d = abs(p.y + .18 - abs(p.x) * 1.18), w = fwidth(d); ink = abs(vSide) > .99 ? smoothstep(.055 + w, .055 - w, d) * step(p.y, 1.1) * vInfo.z * .75 : 0.; }
        // as a window it gets the bars of a window
        float bars = 0.; if (vInfo.z < 0. && abs(vSide) > .5) { vec2 p = abs(vLocal.xy), w = fwidth(p) * .7 + 1e-5; bars = max(smoothstep(.0035 + w.x, .0035 - w.x, p.x), smoothstep(.0035 + w.y, .0035 - w.y, p.y)) * -vInfo.z; vec2 rim = vHalf - p; bars = max(bars, smoothstep(.009 + w.x, .009 - w.x, min(rim.x, rim.y)) * -vInfo.z); }
        vec3 base = diffuseColor.rgb, letters = dot(base, vec3(.2126, .7152, .0722)) > .19 ? vec3(.008, .006, .005) : vec3(.93, .92, .89);
        diffuseColor.rgb = mix(mix(base, letters, ink), vec3(.78, .76, .7), bars);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vInfo.y * heat * (1. - ink) * (1. - bars);');
  };
  mat.customProgramCacheKey = () => 'bubble';
  const mesh = studio.many(geo, mat, n);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial();
  mesh.customDepthMaterial.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <begin_vertex>', BODY); };

  const tones = {raw: new THREE.Color(), solved: new THREE.Color(), person: new THREE.Color()}, col = new THREE.Color();
  studio.onLook((look) => { tones.raw.set(look.dark ? '#f4f3eb' : look.piece.raw); tones.solved.set(look.piece.real); tones.person.set(look.dark ? '#8d8c84' : '#d3d2cb'); u.heat.value = look.dark ? 0.55 : 0.16; });
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), m4 = new THREE.Matrix4();
  return {
    mesh, widths, big,
    /** p: x, y, z, qx, qy, qz, qw, half width, half height, half depth, corner, done (0 raw, 1 judged), letters (below 0: the bars of a window), tail, size, glow, sign (0: its own words, 1 and up: SIGNS, -1: a letter). */
    set(i, p, o, solved, tone) {
      const s = p[o + 14];
      mesh.setMatrixAt(i, m4.compose(v.set(p[o], p[o + 1], p[o + 2]), q.set(p[o + 3], p[o + 4], p[o + 5], p[o + 6]).normalize(), one.setScalar(s)));
      box.setXYZW(i, p[o + 7], p[o + 8], p[o + 9], Math.min(p[o + 10], p[o + 7], p[o + 8]));
      const sign = Math.round(p[o + 16]); info.setXYZW(i, sign < 0 ? -1 : sign ? n + sign - 1 : i, solved ? p[o + 11] * (1 + p[o + 15]) : 0, p[o + 12], p[o + 13]);
      tint(col.copy(tones.raw).lerp(solved ? tones.solved : tones.person, p[o + 11]), tone).toArray(mesh.instanceColor.array, i * 3);
    },
    done() { mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = box.needsUpdate = info.needsUpdate = true; },
    /** The message that is seen from close by gets sharp letters. */
    sharp(i) {
      if (u.nearId.value === i) return;
      u.nearId.value = i;
      if (i < 0) return;
      near.forEach(({c, tex}, s) => { const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); write(x, s ? list[i].a : list[i].q, 0, 0, c.width, c.height); tex.needsUpdate = true; });
    },
    dispose() { atlas.dispose(); near.forEach((k) => k.tex.dispose()); mesh.customDepthMaterial.dispose(); },
  };
}
