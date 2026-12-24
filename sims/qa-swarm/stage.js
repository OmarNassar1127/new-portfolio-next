// What stands in the studio for this film: 72 phones on 72 columns, 1,600 balls, 301 cubes and the eyes, all as instances.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {SOFTBOX} from '../shared-cards/light.js';
import {pieceShape, tint} from '../shared-cards/number.js';
import {createStudio} from '../shared-cards/studio.js';
import {COLS, ROWS, drawAtlas, drawSharp, speak} from './app.js';
import {EYEBEADS} from './cubes.js';
import {createLens} from './lens.js';
import {BEADS, PHONES, TOTAL} from './model.js';
import {BEAD_R, PHONE} from './swarm.js';

const COLUMN = 3.6;

const rounded = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };

export function createStage(canvas, {dark, coarse, lang}) {
  speak(lang);
  speak(lang);
  const studio = createStudio(canvas, {dark, coarse}), {scene, mats, many} = studio;
  const columnGeo = new RoundedBoxGeometry(0.6, COLUMN, 0.4, 3, 0.045);
  columnGeo.translate(0, -COLUMN / 2, 0);
  const columns = many(columnGeo, mats.block, PHONES);
  const slab = new THREE.ExtrudeGeometry(rounded(PHONE.w - 0.02, PHONE.h - 0.02, 0.075), {depth: PHONE.d - 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3, curveSegments: 10});
  slab.translate(0, PHONE.h / 2, -(PHONE.d - 0.02) / 2);
  // the back: a plate with two lenses, for whoever turns the theatre round
  const plate = new THREE.ExtrudeGeometry(rounded(0.2, 0.2, 0.055), {depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 8});
  plate.translate(0.12, PHONE.h - 0.14, -PHONE.d / 2 - 0.014);
  const camera = (x, y) => { const g = new THREE.CylinderGeometry(0.036, 0.036, 0.02, 20).toNonIndexed(); g.rotateX(Math.PI / 2); g.translate(x, y, -PHONE.d / 2 - 0.022); return g; };
  const bodyGeo = mergeGeometries([slab, plate, camera(0.075, PHONE.h - 0.095), camera(0.165, PHONE.h - 0.185)]);
  const bodies = many(bodyGeo, mats.metal, PHONES);

  // ── the screens: one draw call; each phone knows which two screens it slides between, its tap and its agent ──────
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = coarse ? 4 : 8; return t; };
  const atlas = tex(drawAtlas());
  // the close-up phone has two sharp screens of its own: the one that leaves and the one that arrives
  const sharp = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = 704; c.height = 1496; return {canvas: c, tex: tex(c), cell: -1}; });
  const screenGeo = new THREE.InstancedBufferGeometry();
  { const s = new THREE.ShapeGeometry(rounded(PHONE.sw, PHONE.sh, 0.058), 10); screenGeo.index = s.index; screenGeo.setAttribute('position', s.attributes.position); }
  const data = {};
  for (const [k, n] of [['iA', 4], ['iB', 4], ['iC', 4], ['iD', 2]]) { data[k] = new THREE.InstancedBufferAttribute(new Float32Array(PHONES * n), n); data[k].setUsage(THREE.DynamicDrawUsage); screenGeo.setAttribute(k, data[k]); }
  const places = new THREE.InstancedBufferAttribute(new Float32Array(PHONES * 16), 16);
  screenGeo.setAttribute('iM', places);
  screenGeo.instanceCount = PHONES;
  const screenMat = new THREE.ShaderMaterial({
    uniforms: {clearAir: studio.clear, atlas: {value: atlas}, pairA: {value: sharp[0].tex}, pairB: {value: sharp[1].tex}, close: {value: -1}, fogC: {value: new THREE.Color()}, fogR: {value: new THREE.Vector2()}, dim: {value: 1}},
    vertexShader: `attribute mat4 iM; attribute vec4 iA, iB, iC; attribute vec2 iD; varying vec2 vUv; varying vec4 vA, vB, vC; varying vec2 vD; varying float vFog; varying vec3 vN, vE; varying vec2 vFloor; flat varying int vId;
      void main(){ vUv = position.xy / vec2(${PHONE.sw}, ${PHONE.sh}) + .5; vA = iA; vB = iB; vC = iC; vD = iD; vId = gl_InstanceID;
        vec4 w = iM * vec4(position, 1.); vFloor = w.xz; vec4 m = viewMatrix * w; vFog = -m.z; vN = normalize(mat3(iM) * vec3(0., 0., 1.)); vE = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform sampler2D atlas, pairA, pairB; uniform int close; uniform vec3 fogC; uniform vec2 fogR; uniform float dim; uniform vec4 clearAir; varying vec2 vFloor; varying vec2 vUv; varying vec4 vA, vB, vC; varying vec2 vD; varying float vFog; varying vec3 vN, vE; flat varying int vId;
      ${SOFTBOX}
      const vec2 SZ = vec2(${PHONE.sw}, ${PHONE.sh}); const vec3 HOT = vec3(.949, .329, .102);
      vec3 cell(float c, float side, vec2 uv, vec2 dx, vec2 dy){ vec2 m = clamp(.75 * (abs(dx) + abs(dy)), .003, .04); uv = clamp(uv, m, 1. - m); // far away the screens next to it in the atlas must not leak in
       
        if (vId == close) return side < .5 ? textureGrad(pairA, uv, dx, dy).rgb : textureGrad(pairB, uv, dx, dy).rgb;
        vec2 s = 1. / vec2(${COLS}., ${ROWS}.); return textureGrad(atlas, (vec2(mod(c, ${COLS}.), ${ROWS - 1}. - floor(c / ${COLS}.)) + uv) * s, dx * s, dy * s).rgb; }
      void main(){ vec2 uv = clamp(vUv, 0., 1.), dx = dFdx(vUv), dy = dFdy(vUv);
        // glass gives a little under the finger
        vec2 q = (uv - vB.xy) * SZ; float d = length(q), age = vB.z, push = exp(-age * 7.) * vB.w;
        uv += q / SZ * push * .16 * exp(-d * d / .012);
        float p = vA.z, e = 1. - p; vec3 col = uv.x > e || p > .98 ? cell(vA.y, 1., vec2(uv.x - e, uv.y), dx, dy) : cell(vA.x, 0., vec2(uv.x + p * .35, uv.y), dx, dy) * (1. - .35 * p);
        if (p > 0. && p < 1.) col *= 1. - .3 * smoothstep(.09, 0., e - uv.x) * step(uv.x, e);
        // the ring of a tap
        float r = .05 + age * .62; col = mix(col, HOT, vB.w * smoothstep(.02, .0, abs(d - r)) * max(0., 1. - age * 2.6) * .85);
        // the agent throws warm light and a small shade on the glass
        vec2 a = (uv - vC.xy) * SZ; float h = vC.z, l = length(a);
        col = mix(col, col * vec3(1., .72, .55) + HOT * .3, vC.w * exp(-l * l / (.016 + h * .1)) * .6 / (1. + h * 5.));
        vec2 b = a + vec2(-.012 - h * .25, .03 + h * .35); col *= 1. - vC.w * .55 * smoothstep(.095 + h * .5, .015, length(b)) / (1. + h * 9.);
        // on: the picture opens from the first tap. off: dark glass
        float on = smoothstep(0., .12, vD.x * 1.25 - d); col = mix(vec3(.055, .055, .052), col * dim, on);
        col = mix(col, HOT, max(vD.y, 0.));
        vec3 N = normalize(vN), E = normalize(vE); float f = pow(1. - max(dot(N, E), 0.), 3.); col += f * .2 + softbox(reflect(-E, N)) * (.10 + .5 * f);
        col = mix(col, fogC, max(smoothstep(fogR.x, fogR.y, vFog), clearAir.z * smoothstep(clearAir.w, clearAir.w + 1.9, distance(vFloor, clearAir.xy)))); gl_FragColor = vec4(col, 1.); }`,
  });
  const screens = new THREE.Mesh(screenGeo, screenMat);
  screens.frustumCulled = false;
  scene.add(screens);

  // ── balls, eyes, cubes ──────────────────────────────────────────────────────────────────────────────────────────
  const beads = studio.balls(BEADS, BEAD_R, mats.hot), near = studio.balls(18, BEAD_R, mats.hot, true); // the agent in close-up is rounder
  const checker = studio.balls(EYEBEADS, BEAD_R);
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), studio.misty(new THREE.MeshStandardMaterial({color: '#0c0c0b', roughness: 1}))); // no light leaks through the checker
  core.castShadow = true;
  scene.add(core);
  const eyes = many(new THREE.SphereGeometry(1, 20, 14), studio.misty(new THREE.MeshPhysicalMaterial({color: '#0f0f0e', roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15})), PHONES * 2 + 2, {cast: false, take: false});
  const lens = createLens(studio);
  const cubes = many(pieceShape(), mats.piece, TOTAL.flagged);
  cubes.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(TOTAL.flagged * 3), 3);

  // a warm glow round each agent, drawn as soft discs that always face the camera
  const haloGeo = new THREE.InstancedBufferGeometry();
  { const p = new THREE.PlaneGeometry(1, 1); haloGeo.index = p.index; haloGeo.setAttribute('position', p.attributes.position); }
  const haloAt = new THREE.InstancedBufferAttribute(new Float32Array((PHONES + 1) * 4), 4);
  haloGeo.setAttribute('iP', haloAt);
  haloGeo.instanceCount = PHONES + 1;
  const haloMat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {power: {value: 0.3}, clearAir: studio.clear},
    vertexShader: 'uniform vec4 clearAir; attribute vec4 iP; varying vec2 v; varying float k; void main(){ v = position.xy * 2.; k = 1. - clearAir.z * smoothstep(clearAir.w, clearAir.w + 1.9, distance(iP.xz, clearAir.xy)); vec4 m = viewMatrix * vec4(iP.xyz, 1.); m.xy += position.xy * iP.w; m.z += .02; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform float power; varying vec2 v; varying float k; void main(){ float a = max(0., 1. - length(v)); gl_FragColor = vec4(1., .36, .1, a * a * power * k); }'});
  const halos = new THREE.Mesh(haloGeo, haloMat);
  halos.frustumCulled = false;
  scene.add(halos);

  const tones = [0, 1, 2, 3].map(() => new THREE.Color());
  studio.onLook((look) => {
    const paper = new THREE.Color(look.paper).convertLinearToSRGB();
    screenMat.uniforms.fogC.value.copy(paper);
    screenMat.uniforms.dim.value = look.dark ? 0.94 : 1;
    haloMat.uniforms.power.value = look.dark ? 0.85 : 0.3;
    haloMat.blending = look.dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    haloMat.needsUpdate = true;
    [look.piece.raw, look.piece.waste, look.piece.real, look.piece.calm].forEach((c, i) => tones[i].set(c));
  });

  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), q5 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), ax = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const e4 = new THREE.Euler(0, 0, 0, 'YXZ');

  return {
    ...studio, studio, core, lens, halos: haloAt,
    setPhone(i, p) {
      e4.set(-p.lean, p.yaw, 0);
      m4.compose(v3.set(p.x, p.y, p.z), q4.setFromEuler(e4), s3.set(1, 1, 1));
      bodies.setMatrixAt(i, m4);
      m4.multiply(new THREE.Matrix4().makeTranslation(0, PHONE.h / 2, PHONE.d / 2 + 0.0015)).toArray(places.array, i * 16);
      columns.setMatrixAt(i, m4.compose(v3, q4.setFromAxisAngle(Y, p.yaw), s3));
    },
    setScreen(i, a, b, p, tapU, tapV, age, hit, u, v, h, there, on, flash) {
      data.iA.setXYZW(i, a, b, p, 0); data.iB.setXYZW(i, tapU, tapV, age, hit); data.iC.setXYZW(i, u, v, h, there); data.iD.setXY(i, on, flash);
    },
    /** The phone that gets its own sharp screens. */
    closeUp(i, a, b) {
      screenMat.uniforms.close.value = i;
      if (i < 0) return;
      const slot = (cell, keep) => { // only a screen that is new gets drawn and sent to the graphics chip
        let s = sharp.find((q) => q.cell === cell);
        if (!s) { s = sharp[0].cell === keep ? sharp[1] : sharp[0]; s.cell = cell; drawSharp(s.canvas, cell); s.tex.needsUpdate = true; }
        return s.tex;
      };
      screenMat.uniforms.pairA.value = slot(a, b);
      screenMat.uniforms.pairB.value = slot(b, a);
    },
    /** close: the first and last ball of the agent in close-up. */
    setBalls(arr, close) {
      beads.set(arr);
      checker.set(arr, BEADS);
      near.set(arr, close ? close[0] : 0, close ? close[1] - close[0] : 0);
      if (close) { const M = beads.mesh.instanceMatrix.array; for (let i = close[0]; i < close[1]; i++) M[i * 16] = M[i * 16 + 5] = M[i * 16 + 10] = 0; }
    },
    setCube(i, f, o) {
      q4.setFromAxisAngle(ax.fromArray(f.axis), o[4]).premultiply(q5.setFromAxisAngle(Y, o[5]));
      if (o[6]) q4.multiply(q5.setFromAxisAngle(X, o[6]));
      cubes.setMatrixAt(i, m4.compose(v3.set(o[0], o[1], o[2]), q4, s3.setScalar(o[3])));
      const k = Math.min(2, Math.floor(o[7]));
      tint(col.copy(tones[k]).lerp(tones[k + 1], o[7] - k), f.tone).toArray(cubes.instanceColor.array, i * 3);
    },
    setEye(i, x, y, z, s, high, yaw, lean) {
      e4.set(-lean, yaw, 0);
      eyes.setMatrixAt(i, m4.compose(v3.set(x, y, z), q4.setFromEuler(e4), s3.set(s, high, s)));
    },
    mist(near, far) { studio.mist(near, far); screenMat.uniforms.fogR.value.set(near, far); },
    draw() {
      for (const m of [columns, bodies, eyes, cubes]) m.instanceMatrix.needsUpdate = true;
      cubes.instanceColor.needsUpdate = places.needsUpdate = haloAt.needsUpdate = true;
      for (const k in data) data[k].needsUpdate = true;
      studio.draw();
    },
    dispose() { atlas.dispose(); sharp.forEach((q) => q.tex.dispose()); studio.dispose(); },
  };
}
