// Builds the town from the plan: canal houses, church, pavement, trees made of beads, street lamps. Everything that never
// moves becomes one shape with colours per corner, so the whole town is a handful of draw calls.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {mix, rng, sunflower} from '../shared-cards/util.js';
import {BAYS, CARS, DAY, DESK, FLOOR, FRONT, HOUSES, LAMPS, PLATE, POST, POSTS, TREES, TURN, dayAt, place, turnOf, windowsOf} from './town.js';

const STONE = {wall: [0.98, 0.97, 0.95], frame: [1.12, 1.12, 1.1], roof: [0.2, 0.2, 0.2], dark: [0.17, 0.17, 0.165], pave: [0.62, 0.615, 0.6], kerb: [0.8, 0.8, 0.78], line: [0.95, 0.94, 0.9], slot: [0.19, 0.19, 0.185]};
const plain = (g, color) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(color, i * 3); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); q.setAttribute('color', new THREE.BufferAttribute(c, 3)); return q; };
const box = (w, h, d, x, y, z, color) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return plain(g, color); };
const flat = (pts, depth, color) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), {depth, bevelEnabled: false}); g.computeVertexNormals(); return plain(g, color); };
const shade = (c, k) => c.map((v) => v * k);

/** The outline of a gable above the walls: half of it, from the outside in. Widths in shares of half the house. */
function gable(shape, w, h) {
  const a = w / 2, half = [];
  if (shape === 'step') { const n = 4, up = 0.062; for (let i = 0; i < n; i++) half.push([a * (1 - i / n) , h + 0.02 + i * up], [a * (1 - i / n), h + 0.02 + (i + 1) * up]); half[0][1] = h; }
  else if (shape === 'neck') { half.push([a, h], [a, h + 0.03]); for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI / 2; half.push([a * (0.46 + 0.5 * (1 - Math.sin(t))), h + 0.03 + 0.09 * (1 - Math.cos(t))]); } half.push([a * 0.46, h + 0.24], [a * 0.56, h + 0.24], [a * 0.56, h + 0.262], [0.0001, h + 0.315]); }
  else if (shape === 'bell') { half.push([a, h], [a, h + 0.03]); for (let i = 0; i <= 14; i++) { const t = i / 14; half.push([a * mix(0.94, 0.34, t * t * (3 - 2 * t)), h + 0.03 + 0.2 * t]); } for (let i = 1; i <= 6; i++) { const t = (i / 6) * Math.PI / 2; half.push([a * 0.34 * Math.cos(t) + 0.0001, h + 0.23 + 0.05 * Math.sin(t)]); } }
  else if (shape === 'spout') half.push([a, h], [a, h + 0.015], [a * 0.2, h + 0.225], [a * 0.2, h + 0.285]);
  else half.push([a, h], [a, h + 0.07]);
  return half;
}

export function buildCity(studio, coarse) {
  const {scene, many, mats} = studio, solid = [], panes = [], R = rng(44), P = PLATE.h;
  const stand = (g, x, z, turn, y = P) => { g.applyMatrix4(new THREE.Matrix4().makeRotationY(turn)); const [a, b] = place(x, z); g.translate(a, y, b); return g; };
  const pane = (list, x, z, turn, seed) => { for (const [u, y, w, h, v] of list) { const g = new THREE.PlaneGeometry(w, h); g.translate(u, y, v); const n = g.attributes.position.count; g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(n).fill((seed * 7.13 + u * 91.7 + y * 37.3 + 9) % 1), 1)); const s = new Float32Array(n * 2); for (let i = 0; i < n; i++) s.set([w, h], i * 2); g.setAttribute('size', new THREE.BufferAttribute(s, 2)); panes.push(stand(g, x, z, turn).toNonIndexed()); } };

  for (const h of HOUSES) {
    // most are light stone, some are dark brick: a row with a rhythm
    const dark = h.tone > 0.72, wall = dark ? shade(STONE.dark, 1 + h.seed * 0.7) : shade(STONE.wall, 0.86 + 0.16 * h.seed), trim = STONE.frame, parts = [], a = h.w / 2, edge = gable(h.shape, h.w, h.h), top = Math.max(...edge.map((p) => p[1]));
    parts.push(flat([[-a, 0], [a, 0], ...edge, ...edge.map(([x, y]) => [-x, y]).reverse()], 0.045, wall));
    parts[0].translate(0, 0, -0.045);
    parts.push(box(h.w, h.h, h.d - 0.04, 0, h.h / 2, -0.04 - (h.d - 0.04) / 2, shade(wall, 0.96)));
    if (h.shape !== 'flat') { const rise = Math.min(0.24, top - h.h - 0.03), g = flat([[-a, h.h], [a, h.h], [0, h.h + rise]], h.d - 0.05, STONE.roof); g.translate(0, 0, -h.d); parts.push(g); } else parts.push(box(h.w + 0.03, 0.022, 0.05, 0, h.h + 0.066, 0, trim), box(h.w, 0.02, h.d - 0.05, 0, h.h + 0.03, -h.d / 2 - 0.02, STONE.roof));
    if (h.shape === 'step') { const n = 4; for (let i = 0; i < n; i++) for (const s of i === n - 1 ? [0] : [-1, 1]) parts.push(box(i === n - 1 ? a / 2 + 0.014 : a / n + 0.012, 0.012, 0.058, s * a * (1 - (i + 0.5) / n), h.h + 0.02 + (i + 1) * 0.062, -0.022, trim)); }
    if (h.seed > 0.35) parts.push(box(0.05, 0.13, 0.06, (h.seed > 0.7 ? 1 : -1) * a * 0.5, h.h + 0.17, -h.d * 0.62, shade(STONE.wall, 0.7)));
    // windows with a frame, the beam with its hook in the top, a door with steps
    const glass = [];
    for (const w of windowsOf(h)) { parts.push(box(w.w + 0.022, w.h + 0.022, 0.012, w.u, w.y, 0.002, trim), box(w.w + 0.034, 0.012, 0.022, w.u, w.y - w.h / 2 - 0.013, 0.006, shade(trim, 0.92))); glass.push([w.u, w.y, w.w, w.h, 0.0095]); }
    if (h.shape !== 'flat') { const y = h.h + 0.075; parts.push(box(0.074, 0.1, 0.012, 0, y, 0.002, trim)); glass.push([0, y, 0.055, 0.08, 0.0095]); parts.push(box(0.012, 0.014, 0.1, 0, y + 0.078, 0.045, STONE.dark)); }
    const s = h.seed > 0.5 ? 1 : -1, du = s * (a - 0.075);
    parts.push(box(0.096, 0.19, 0.014, du, 0.115, 0.002, trim), box(0.07, 0.16, 0.016, du, 0.1, 0.005, h.seed > 0.75 ? shade(STONE.dark, 2.4) : STONE.dark), box(0.12, 0.022, 0.06, du, 0.011, 0.03, STONE.kerb), box(h.w, 0.014, 0.014, 0, 0.222, 0.004, trim));
    const gw = h.w - 0.19, gu = -s * (h.w / 2 - 0.03 - gw / 2); parts.push(box(gw + 0.024, 0.142, 0.012, gu, 0.125, 0.002, trim)); glass.push([gu, 0.125, gw, 0.12, 0.0095]);
    // the back: plain windows, for whoever turns the plate
    for (let f = 0; f < h.floors; f++) for (const u of [-0.24, 0.24]) glass.push([u * h.w, 0.3 + f * 0.2, 0.07, 0.11, null]);
    const back = glass.filter((g) => g[4] === null), turn = turnOf(h.row), [x, z] = h.row ? [FRONT, h.x] : [h.x, FRONT];
    for (const p of parts) solid.push(stand(p, x, z, turn));
    pane(glass.filter((g) => g[4] !== null), x, z, turn, h.seed + h.x);
    pane(back.map(([u, y, w, hh]) => [u, y, w, hh, h.d + 0.004]), x, z, turn + Math.PI, h.seed + h.x + 3);
  }

  // the church on the corner: tiers that get smaller, a gallery, a round top, a clock on two sides
  const cx = FRONT - 0.34, cz = FRONT - 0.34, W = STONE.wall, F = STONE.frame, tower = [box(0.62, 1.55, 0.62, 0, 0.775, 0, shade(W, 0.94)), box(0.7, 0.045, 0.7, 0, 1.56, 0, F), box(0.46, 0.34, 0.46, 0, 1.75, 0, shade(W, 0.98)), box(0.54, 0.035, 0.54, 0, 1.93, 0, F)];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) tower.push(box(0.06, 1.5, 0.06, sx * 0.29, 0.75, sz * 0.29, F), box(0.05, 0.13, 0.05, sx * 0.3, 1.64, sz * 0.3, F));
  const turned = (pts, seg, y, color) => { const g = new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg); g.translate(0, y, 0); return plain(g, color); };
  tower.push(turned([[0.19, 0], [0.19, 0.25], [0.225, 0.25], [0.225, 0.28], [0, 0.28]], 8, 1.95, W), turned([[0.2, 0], [0.205, 0.05], [0.16, 0.12], [0.075, 0.17], [0.05, 0.24], [0.062, 0.29], [0.02, 0.37], [0.008, 0.56], [0, 0.56]], 24, 2.23, STONE.dark));
  for (const t of tower) solid.push(stand(t, cx, cz, TURN));
  const slits = []; for (const y of [0.55, 0.95]) slits.push([0, y, 0.12, 0.26, 0.312]); slits.push([-0.1, 1.75, 0.08, 0.2, 0.232], [0.1, 1.75, 0.08, 0.2, 0.232]);
  for (const k of [0, 1, 2, 3]) pane(slits, cx, cz, TURN + (k * Math.PI) / 2, 0.3 + k * 0.17);

  // the phone: a slab of metal with round corners and two buttons; its screen is drawn by wet.js
  const body = (() => { const {x, z0, z1, r} = PLATE, e = 0.05, o = new THREE.Shape(), w = x - e, a = z0 + e, c = z1 - e, q = r - e, H = PLATE.h - FLOOR; o.absarc(w - q, -(a + q), q, 0, Math.PI / 2); o.absarc(-w + q, -(a + q), q, Math.PI / 2, Math.PI); o.absarc(-w + q, -(c - q), q, Math.PI, Math.PI * 1.5); o.absarc(w - q, -(c - q), q, Math.PI * 1.5, Math.PI * 2); const g = new THREE.ExtrudeGeometry(o, {depth: H - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelSegments: 5, curveSegments: 24}); g.rotateX(-Math.PI / 2); g.translate(0, FLOOR + e, 0); g.applyMatrix4(new THREE.Matrix4().makeRotationY(TURN)); return g; })();
  const plate = new THREE.Mesh(body, studio.misty(new THREE.MeshStandardMaterial({roughness: 0.62, envMapIntensity: 0.8})));
  plate.receiveShadow = plate.castShadow = true;
  scene.add(plate);
  const buttons = [[-1.5, 0.5], [-0.7, 0.8]].map(([z, l]) => { const g = new RoundedBoxGeometry(0.05, 0.1, l, 2, 0.024), [bx, bz] = place(PLATE.x + 0.012, z); g.applyMatrix4(new THREE.Matrix4().makeRotationY(TURN)); g.translate(bx, (FLOOR + PLATE.h) / 2, bz); return g; });
  const knobs = new THREE.Mesh(mergeGeometries(buttons), mats.metal);
  scene.add(knobs);
  const slab = (x0, z0, x1, z1, y, color, r = 0.02, base = P) => { const g = new RoundedBoxGeometry(x1 - x0, y * 2, z1 - z0, 2, Math.min(r, y * 0.9)); solid.push(stand(plain(g, color), (x0 + x1) / 2, (z0 + z1) / 2, TURN, base)); };
  slab(FRONT - 0.7, FRONT - 0.7 + 0.05, 2.45, FRONT + 0.14, 0.018, STONE.pave); slab(FRONT - 0.7, FRONT + 0.1, FRONT + 0.14, 2.45, 0.018, STONE.pave); // pavement in front of the houses
  slab(-1.12, -1.12, 2.72, -0.94, 0.018, STONE.pave); slab(-1.12, -0.94, -0.92, 2.62, 0.018, STONE.pave); // round the square
  const line = (x0, z0, x1, z1) => solid.push(stand(box(x1 - x0, 0.003, z1 - z0, 0, 0.0015, 0, STONE.line), (x0 + x1) / 2, (z0 + z1) / 2, TURN));
  for (let s = -1.0; s < 2.3; s += 0.24) { line(s, -1.215, s + 0.12, -1.203); line(-1.215, s, -1.203, s + 0.12); }
  // the days of each booking: seven empty places on the ground next to the car
  for (const [x, z] of BAYS) { line(x - 0.206, z - 0.4, x - 0.196, z + 0.4); line(x + 0.38, z - 0.4, x + 0.39, z + 0.4); }
  for (const c of CARS) {
    if (c.job === 'zone') continue;
    for (let n = 0; n < DAY.count; n++) { const [x, z] = dayAt(c, n); solid.push(stand(box(DAY.size, 0.004, DAY.size, 0, 0.002, 0, STONE.slot), x, z, TURN + c.turn)); }
    if (!c.turn && c.z > -0.9 && c.x > -0.9) { const L = 0.4; line(c.x - 0.206, c.z - L, c.x - 0.196, c.z + L); }
  }
  slab(DESK.x - DESK.w / 2, DESK.z - DESK.d / 2, DESK.x + DESK.w / 2, DESK.z + DESK.d / 2, 0.03, STONE.kerb, 0.02, FLOOR);

  const stone = new THREE.Mesh(mergeGeometries(solid), studio.misty(new THREE.MeshStandardMaterial({roughness: 0.8, vertexColors: true})));
  stone.castShadow = stone.receiveShadow = true;
  scene.add(stone);

  // window glass: dark and shiny by day, some of it lit; bars are drawn, so they stay sharp
  const paneMat = studio.misty(new THREE.MeshStandardMaterial({color: '#0b0b0b', roughness: 0.12, metalness: 0.2})), lit = {value: 0.3}, first = paneMat.onBeforeCompile;
  paneMat.onBeforeCompile = (s) => {
    first(s);
    s.uniforms.lit = lit;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; attribute vec2 size; varying float vGlow; varying vec2 vPane, vSize;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow; vPane = uv * size; vSize = size;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float lit; varying float vGlow; varying vec2 vPane, vSize; float bar;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float n = max(2., floor(vSize.x / .05)), m = 2.; vec2 g = abs(fract(vPane / vSize * vec2(n, m)) - .5) * vSize / vec2(n, m), e = .5 * vSize / vec2(n, m) - .0035, w = fwidth(vPane) * .7 + 1e-5; vec2 b = smoothstep(e - w, e + w, g); bar = max(b.x, b.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8), bar); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1., .62, .27) * step(vGlow, lit) * (1. - bar) * (.55 + .45 * fract(vGlow * 57.)) * smoothstep(-.2, 1., vPane.y / vSize.y);');
  };
  paneMat.customProgramCacheKey = () => 'pane';
  const glassMesh = new THREE.Mesh(mergeGeometries(panes), paneMat);
  glassMesh.receiveShadow = true;
  scene.add(glassMesh);

  // trees: a trunk and a crown of the beads of the hero
  const per = coarse ? 46 : 64, leaf = mats.steel.clone(), crowns = studio.balls(TREES.length * per, 0.062, studio.misty(leaf)), beads = new Float32Array(TREES.length * per * 4), metal = [];
  TREES.forEach(([x, z, k], t) => { const [a, b] = place(x, z), lean = R() * 6; for (let i = 0; i < per; i++) { const [u, v, w] = sunflower(i, per), r = k * (0.17 + 0.035 * Math.sin(5 * u + lean) + 0.03 * R()); beads.set([a + u * r, P + k * 0.52 + v * r * 1.12, b + w * r, k * (0.75 + 0.4 * R())], (t * per + i) * 4); } const g = new THREE.CylinderGeometry(0.014, 0.022, k * 0.42, 8); g.translate(0, k * 0.21, 0); metal.push(stand(plain(g, [1, 1, 1]), x, z, 0)); const c = new THREE.SphereGeometry(k * 0.16, 14, 10); c.translate(a, P + k * 0.52, b); metal.push(plain(c, [0.35, 0.35, 0.35])); });
  crowns.set(beads);
  // street lamps
  const bulbs = [];
  for (const [x, z] of LAMPS) { for (const [r0, r1, h, y] of [[0.006, 0.009, 0.46, 0.23], [0.018, 0.024, 0.04, 0.02], [0.034, 0.012, 0.014, 0.525]]) { const g = new THREE.CylinderGeometry(r0, r1, h, 10); g.translate(0, y, 0); metal.push(stand(plain(g, [1, 1, 1]), x, z, 0)); } const b = new THREE.CylinderGeometry(0.026, 0.015, 0.058, 10); b.translate(0, 0.489, 0); bulbs.push(stand(plain(b, [1, 1, 1]), x, z, 0)); }
  // the posts to charge at
  for (const [x, z] of POSTS) { const g = new RoundedBoxGeometry(0.095, POST, 0.07, 3, 0.022); g.translate(0, POST / 2, 0); metal.push(stand(plain(g, [1, 1, 1]), x, z, TURN)); }
  const posts = new THREE.Mesh(mergeGeometries(metal), mats.steel);
  posts.castShadow = posts.receiveShadow = true;
  scene.add(posts);
  const bulbMat = studio.misty(new THREE.MeshStandardMaterial({color: '#e8cfa8', emissive: '#ffab55', roughness: 0.4})), bulb = new THREE.Mesh(mergeGeometries(bulbs), bulbMat);
  scene.add(bulb);

  studio.onLook((look) => {
    stone.material.color.set(look.dark ? '#33322f' : '#dddcd6');
    plate.material.color.set(look.dark ? '#1a1a18' : '#2b2a28');
    lit.value = look.dark ? 0.42 : 0.2;
    leaf.color.set(look.dark ? '#5a5953' : '#1b1b19');
    bulbMat.emissiveIntensity = look.dark ? 0.8 : 0.3;
  });
  const [tx, tz] = place(cx, cz);
  return {plate, knobs, tower: {x: tx, z: tz, y: P + 1.28, r: 0.312}, stone};
}
