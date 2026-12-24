// A small hatchback, drawn by formulas: one smooth body, one glasshouse, four wheels and a door that opens. Glass, seams,
// lamps and wheel arches are painted by the shader from the place on the car, so they stay sharp at any distance.
// One unit is the length of the car; x points to the front, y up, z to the side.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {clamp, mix, smooth} from '../shared-cards/util.js';

export const CAR = {l: 0.66, w: 0.44, h: 0.365}; // l: world units; w and h: shares of the length
const LOW = 0.05, AXLE = [0.31, -0.315], WHEEL = 0.084;
const curve = (pts) => (x) => { let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i++; const [a, b] = [pts[i], pts[i + 1]], [p, q] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 2)]], h = b[0] - a[0], u = clamp((x - a[0]) / h), m0 = ((b[1] - p[1]) / (b[0] - p[0] || 1)) * h, m1 = ((q[1] - a[1]) / (q[0] - a[0] || 1)) * h; return (2 * u ** 3 - 3 * u * u + 1) * a[1] + (u ** 3 - 2 * u * u + u) * m0 + (3 * u * u - 2 * u ** 3) * b[1] + (u ** 3 - u * u) * m1; };
const hood = curve([[-0.5, 0.215], [-0.47, 0.238], [-0.3, 0.246], [0, 0.236], [0.2, 0.23], [0.34, 0.212], [0.45, 0.182], [0.5, 0.15]]);
const roof = curve([[-0.485, 0.236], [-0.445, 0.29], [-0.375, 0.336], [-0.25, 0.358], [-0.1, 0.365], [0.02, 0.352], [0.1, 0.318], [0.18, 0.272], [0.245, 0.224]]);
const plan = (x) => { const u = Math.abs(x) / 0.5, n = x > 0 ? 4.2 : 6; return (CAR.w / 2) * Math.max(0, 1 - u ** n) ** (1 / (x > 0 ? 2.6 : 3.4)); };
/** Half the width of the car at a place on its side. */
function side(x, y) {
  const b = hood(x), c = (LOW + b) / 2, h = (b - LOW) / 2, v = (y - c) / h, n = 4.2, low = Math.abs(v) < 1 ? plan(x) * (1 - Math.abs(v) ** n) ** (1 / n) : 0;
  if (y < b - 0.02 || x > 0.24 || x < -0.48) return low;
  const r = roof(x);
  return Math.max(low, glass(x, clamp((y - b + 0.02) / Math.max(0.001, r - b + 0.02)))); // the outer one of body and glasshouse
}
const glass = (x, u) => { const e = clamp(1 - Math.abs((x + 0.12) / 0.372) ** 9) ** (1 / 5), wide = mix(0.196, 0.152, u) * (1 - 0.1 * smooth(0, 0.25, x)); return wide * e * (1 - u ** 7) ** (1 / 7); };

/** A closed skin over stations along x; ring(x, k) gives [y, z] for k from 0 (bottom, middle) to 1 (top, middle). */
function skin(x0, x1, nx, nk, ring, part) {
  const pos = [], idx = [], stride = 2 * nk + 1;
  for (let i = 0; i <= nx; i++) {
    const x = mix(x0, x1, 0.5 - 0.5 * Math.cos((Math.PI * i) / nx));
    for (let j = -nk; j <= nk; j++) { const [y, z] = ring(x, 1 - Math.abs(j) / nk); pos.push(x, y, j < 0 ? -z : z); }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < 2 * nk; j++) { const a = i * stride + j, b = a + 1, c = a + stride, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return tag(g, part);
}
const tag = (g, part) => { const n = g.attributes.position.count; g.deleteAttribute('uv'); g.setAttribute('part', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1)); return g; };
const bow = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);

export function carGeometry(fine = false) {
  const q = fine ? 1 : 0.55, body = skin(-0.5, 0.5, Math.round(56 * q), Math.round(22 * q), (x, k) => {
    const a = (k - 0.5) * Math.PI, b = hood(x), end = 1 - 0.16 * smooth(0.44, 0.5, Math.abs(x)), c = (LOW + b) / 2, h = ((b - LOW) / 2) * end, n = 4.2;
    return [c + h * bow(Math.sin(a), n), plan(x) * bow(Math.cos(a), n)];
  }, 0);
  const house = skin(-0.485, 0.245, Math.round(44 * q), Math.round(18 * q), (x, k) => {
    // k from the belt line up over the edge of the roof to the middle
    const a = (k * Math.PI) / 2, s = bow(Math.sin(a), 5), b = hood(x) - 0.02, r = Math.max(b, roof(x)), wide = mix(0.196, 0.152, s) * (1 - 0.1 * smooth(0, 0.25, x)), e = clamp(1 - Math.abs((x + 0.12) / 0.372) ** 9) ** (1 / 5);
    return [mix(b, r, s), wide * e * bow(Math.cos(a), 5)];
  }, 1);
  const wheels = [];
  for (const x of AXLE) for (const s of [-1, 1]) {
    const tyre = new THREE.LatheGeometry([[0.02, -0.03], [0.066, -0.03], [0.079, -0.026], [WHEEL, -0.016], [WHEEL, 0.016], [0.079, 0.026], [0.066, 0.03], [0.058, 0.024]].map(([a, b]) => new THREE.Vector2(a, b)), fine ? 40 : 22);
    const rim = new THREE.LatheGeometry([[0.058, 0.025], [0.053, 0.016], [0.03, 0.02], [0, 0.023]].map(([a, b]) => new THREE.Vector2(a, b)), fine ? 40 : 22);
    for (const [g, p] of [[tyre, 2], [rim, 3]]) { g.rotateX((s * Math.PI) / 2); g.translate(x, WHEEL, s * 0.186); if (s < 0) { /* the lathe is closed on the outside both ways */ } wheels.push(tag(g, p)); }
  }
  const mirror = (s) => { const g = new THREE.SphereGeometry(1, 10, 8); g.scale(0.014, 0.016, 0.026); g.translate(0.128, 0.256, s * 0.212); return tag(g, 4); };
  return mergeGeometries([body, house, ...wheels, mirror(1), mirror(-1)].map((g) => (g.index ? g : g)));
}

export const DOOR = {front: 0.158, back: -0.1};
/** The front door, on the -z side, where the street sees it; it turns round its front edge, at x = DOOR.front. */
export function doorGeometry() {
  const nx = 14, ny = 40, pos = [], idx = [], at = [];
  const top = (x) => Math.min(roof(x) - 0.014, 0.344, 0.256 + (0.162 - x) * 0.87), // under the roof and behind the front pillar
     P = (i, j, k) => { const x = mix(DOOR.back, DOOR.front, i / nx), y = mix(0.075, top(x), j / ny); return [x, y, -side(x, y) + (k ? 0.02 : -0.0035)]; };
  for (let k = 0; k < 2; k++) for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const p = P(i, j, k); at.push(...p); pos.push(p[0] - DOOR.front, p[1], p[2] + side(DOOR.front, 0.15)); }
  const I = (i, j, k) => k * (nx + 1) * (ny + 1) + i * (ny + 1) + j;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { idx.push(I(i, j, 0), I(i + 1, j, 0), I(i, j + 1, 0), I(i + 1, j, 0), I(i + 1, j + 1, 0), I(i, j + 1, 0)); idx.push(I(i, j, 1), I(i, j + 1, 1), I(i + 1, j, 1), I(i + 1, j, 1), I(i, j + 1, 1), I(i + 1, j + 1, 1)); }
  for (let i = 0; i < nx; i++) for (const j of [0, ny]) { const a = I(i, j, 0), b = I(i + 1, j, 0), c = I(i, j, 1), d = I(i + 1, j, 1); idx.push(...(j ? [a, b, c, b, d, c] : [a, c, b, b, c, d])); }
  for (let j = 0; j < ny; j++) for (const i of [0, nx]) { const a = I(i, j, 0), b = I(i, j + 1, 0), c = I(i, j, 1), d = I(i, j + 1, 1); idx.push(...(i ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('onCar', new THREE.Float32BufferAttribute(at, 3));
  for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  g.setIndex(idx);
  g.computeVertexNormals();
  g.setAttribute('part', new THREE.BufferAttribute(new Float32Array(pos.length / 3).fill(5), 1));
  g.hinge = -side(DOOR.front, 0.15);
  return g;
}

/** Paint for the body and the door. Each car has its colour (instanceColor) and `state`: lamps on, orange light, door open. */
export function paint(studio) {
  const mat = studio.misty(new THREE.MeshPhysicalMaterial({roughness: 0.3, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide})), first = mat.onBeforeCompile;
  mat.onBeforeCompile = (s) => {
    first(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float part; attribute vec3 state; varying float vPart; varying vec3 vCar, vState, vAcross;
      #ifdef DOOR
        attribute vec3 onCar;
      #endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vPart = part; vState = state; vAcross = normal; vCar = position;
      #ifdef DOOR
        vCar = onCar;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vPart; varying vec3 vCar, vState, vAcross; float matte, chrome, lampOn; vec3 lampColor;
      float inside(float d){ return clamp(.5 - d / max(fwidth(d), 1e-5), 0., 1.); }
      float boxy(vec2 p, vec2 a, vec2 b, float r){ vec2 q = abs(p - (a + b) * .5) - (b - a) * .5 + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 c = vCar, body = diffuseColor.rgb, dark = vec3(.012); matte = .3; chrome = .25; lampOn = 0.; lampColor = vec3(0.);
      float flank = abs(normalize(vAcross).z);
      if (vPart > 1.5 && vPart < 2.5) { diffuseColor.rgb = vec3(.014); matte = .75; chrome = 0.; }
      else if (vPart > 2.5 && vPart < 3.5) { float w = c.x > 0. ? ${AXLE[0]} : ${AXLE[1]}; vec2 q = c.xy - vec2(w, ${WHEEL}); float a = atan(q.y, q.x), r = length(q), gap = inside(boxy(vec2(mod(a, 1.2566) - .6283, r), vec2(-.36, .021), vec2(.36, .049), .012)); diffuseColor.rgb = mix(vec3(.42), vec3(.02), gap); matte = .3; chrome = .7 * (1. - gap); }
      else if (vPart > 3.5 && vPart < 4.5) { diffuseColor.rgb = body; }
      else {
        // the glass: side windows with a pillar between them, windscreen and back window
        float high = step(.5, vPart) * (vPart > 4.5 ? step(.238, c.y) : 1.);
        float up = (c.y - .252) / .1, lean = c.x + up * .115; // the front pillar leans back
        float win = max(boxy(vec2(c.x, c.y), vec2(-.40 + .0, .252), vec2(.5, .338), .014), max(lean - .185, -(c.x + .395) + up * .035));
        win = max(win, -(abs(c.x + .108) - .009));
        float front = max(max(abs(c.z) - .168 + .3 * (c.y - .25), .243 - c.y), c.y - .345), rear = max(max(abs(c.z) - .14, .262 - c.y), c.y - .335);
        float across = c.x > 0. || vPart > 4.5 ? front : rear;
        float pane = high * (flank > .62 || vPart > 4.5 ? inside(win) : (abs(c.x + .12) > .13 ? inside(across) : 0.));
        // seams, sill, arches, grille
        float edge = .0016, seam = 0.;
        if (flank > .5 && c.y > .07 && c.y < .25) { for (int i = 0; i < 3; i++) { float x = i == 0 ? ${DOOR.front} : i == 1 ? ${DOOR.back} : -.345 + .3 * max(0., .16 - c.y); seam = max(seam, inside(abs(c.x - x) - edge)); } seam = max(seam, inside(abs(c.y - .078) - edge) * step(-.33, c.x) * step(c.x, .158)); seam = max(seam, .55 * inside(boxy(c.xy, vec2(-.082, .205), vec2(-.03, .213), .004))); seam = max(seam, .55 * inside(boxy(c.xy, vec2(-.325, .205), vec2(-.273, .213), .004))); }
        float arch = flank > .35 ? max(inside(length(c.xy - vec2(${AXLE[0]}, ${WHEEL})) - .1), inside(length(c.xy - vec2(${AXLE[1]}, ${WHEEL})) - .1)) : 0.;
        float sill = inside(c.y - .072);
        float grille = c.x > .3 ? inside(boxy(c.zy, vec2(-.13, .078), vec2(.13, .112), .014)) : inside(boxy(c.zy, vec2(-.045, .11), vec2(.045, .138), .004)) * 0.;
        float plate = c.x < -.3 ? inside(boxy(c.zy, vec2(-.062, .15), vec2(.062, .178), .004)) : inside(boxy(c.zy, vec2(-.055, .118), vec2(.055, .142), .004));
        plate *= step(.4, abs(c.x));
        float lampF = step(.424, c.x) * inside(boxy(vec2(abs(c.z), c.y), vec2(.1, .146), vec2(.26, .17), .01));
        float lampR = step(c.x, -.4) * inside(boxy(vec2(abs(c.z), c.y), vec2(.118, .168), vec2(.26, .212), .01));
        float hole = 0.;
        #ifndef DOOR
          hole = vState.z * step(c.z, -.02) * step(.35, flank) * inside(max(boxy(c.xy, vec2(${DOOR.back}, .075), vec2(${DOOR.front}, .346), .01), lean - .158));
        #endif
        diffuseColor.rgb = mix(body, body * .22, seam);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .7, .62), plate);
        float black = max(max(arch, sill), max(grille, pane));
        diffuseColor.rgb = mix(diffuseColor.rgb, dark, black);
        { float eye = lampF * inside(length(vec2(abs(c.z) - .148, c.y - .158)) - .0085); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.03), vec3(.75), eye), lampF); } diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.32, .02, .01), lampR);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .022, .018), hole);
        matte = mix(mix(.3, .7, max(max(arch, sill), max(grille, hole))), .05, pane); chrome = .25 * (1. - max(black, hole));
        lampOn = max(lampF, lampR) * vState.x; lampColor = lampF > lampR ? vec3(1., .86, .66) * 2.2 : vec3(1., .08, .02) * 1.5;
        lampColor = mix(lampColor, vec3(1., .26, .03) * 2., vState.y); lampOn = max(lampOn, max(lampF, lampR) * vState.y);
        lampColor = mix(lampColor, vec3(1., .66, .34) * (.03 + .2 * smoothstep(.16, .34, c.y)), step(.5, hole)); lampOn = max(lampOn, hole); // the light inside
        #ifdef DOOR
          if (!gl_FrontFacing) diffuseColor.rgb = mix(vec3(.05), dark, pane);
        #endif
      }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = matte;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = chrome;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lampColor * lampOn;');
  };
  mat.customProgramCacheKey = () => 'car';
  const door = mat.clone();
  door.onBeforeCompile = mat.onBeforeCompile;
  door.defines = {...mat.defines, DOOR: 1};
  door.customProgramCacheKey = () => 'car door';
  return {mat, door};
}
