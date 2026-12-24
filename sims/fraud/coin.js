// The coins: glazed copper-orange, with a ribbed edge and their amount struck into both faces. One draw call.
import * as THREE from 'three';
import {HISTORY, euro} from './model.js';

const COLS = 4, ROWS = 4;
// late = HISTORY + 1: a plain coin with only a euro sign, for the coins that look at you out of the number

/** The relief of all twelve amounts and the plain coin: r, g the slope, b how deep a place lies. */
function relief(size) {
  const c = document.createElement('canvas'), W = c.width = size * COLS, H = c.height = size * ROWS, g = c.getContext('2d', {willReadFrequently: true});
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  for (let i = 0; i <= HISTORY; i++) {
    const x = ((i % COLS) + 0.5) * size, y = (Math.floor(i / COLS) + 0.5) * size, text = i < HISTORY ? `€${euro(i + 1)}` : '€', u = size / 2;
    g.strokeStyle = g.fillStyle = '#fff';
    g.lineWidth = u * 0.06; g.beginPath(); g.arc(x, y, u * 0.8, 0, 7); g.stroke();
    for (let k = 0; k < 48; k++) { const a = (k / 48) * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * u * 0.71, y + Math.sin(a) * u * 0.71, u * 0.014, 0, 7); g.fill(); }
    g.font = `760 ${u * [0, 1.15, 0, 0.78, 0.6][text.length]}px "Mona Sans", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const m = g.measureText(text);
    g.fillText(text, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  }
  const src = g.getImageData(0, 0, W, H), n = W * H, a = new Float32Array(n), b = new Float32Array(n), r = Math.max(1, Math.round(size / 150));
  for (let i = 0; i < n; i++) a[i] = src.data[i * 4] / 255;
  for (let pass = 0; pass < 2; pass++) { // soft shoulders, like metal that was pressed
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -r; k <= r; k++) s += a[y * W + Math.min(W - 1, Math.max(0, x + k))]; b[y * W + x] = s / (2 * r + 1); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -r; k <= r; k++) s += b[Math.min(H - 1, Math.max(0, y + k)) * W + x]; a[y * W + x] = s / (2 * r + 1); }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, dx = a[y * W + Math.min(W - 1, x + 1)] - a[y * W + Math.max(0, x - 1)], dy = a[Math.max(0, y - 1) * W + x] - a[Math.min(H - 1, y + 1) * W + x], k = size / 60;
    src.data[i * 4] = 128 - 127 * Math.max(-1, Math.min(1, dx * k)); src.data[i * 4 + 1] = 128 - 127 * Math.max(-1, Math.min(1, dy * k)); src.data[i * 4 + 2] = 255 * a[i]; src.data[i * 4 + 3] = 255;
  }
  g.putImageData(src, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
  return t;
}

export function createCoins(studio, n, coarse) {
  const tex = relief(coarse ? 256 : 384);
  const P = [[0, -0.5], [0.86, -0.5], [0.93, -0.5], [0.975, -0.45], [1, -0.33], [1, 0.33], [0.975, 0.45], [0.93, 0.5], [0.86, 0.5], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(P, coarse ? 40 : 64);
  geo.rotateX(Math.PI / 2); // the coin looks along z
  const cell = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  geo.setAttribute('iCell', cell);
  const mat = studio.misty(new THREE.MeshPhysicalMaterial({roughness: 0.27, metalness: 0.62, clearcoat: 0.35, clearcoatRoughness: 0.2, envMapIntensity: 1.5}));
  const misty = mat.onBeforeCompile, warm = {value: 0.1}; // warm: how much a coin shines by itself
  mat.onBeforeCompile = (s) => {
    misty(s);
    s.uniforms.relief = {value: tex}; s.uniforms.warm = warm;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float iCell; varying vec3 vC, vTx, vTy; varying float vCell;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvC = position; vCell = iCell; mat3 toEye = mat3(modelViewMatrix) * mat3(instanceMatrix); vTx = normalize(toEye * vec3(1., 0., 0.)); vTy = normalize(toEye * vec3(0., 1., 0.));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D relief; uniform float warm; varying vec3 vC, vTx, vTy; varying float vCell;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float side = sign(vC.z), face = smoothstep(.46, .49, abs(vC.z)) * smoothstep(.9, .86, length(vC.xy));
        vec2 at = clamp(vec2(vC.x * side, vC.y) * .5 + .5, .004, .996); at = (vec2(mod(vCell, ${COLS}.), ${ROWS - 1}. - floor(vCell / ${COLS}. + .001)) + at) / vec2(${COLS}., ${ROWS}.);
        vec3 cut = texture2D(relief, at).rgb;
        diffuseColor.rgb *= mix(1., mix(.66, 1.2, cut.b), face);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * warm;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 slope = (cut.xy * 2. - 1.) * face;
        float ribs = 84., around = atan(vC.y, vC.x), fine = 1. - smoothstep(.35, 1.1, (fwidth(vC.x) + fwidth(vC.y)) * ribs * .5);
        vec3 along = normalize(vTy * vC.x - vTx * vC.y);
        normal = normalize(normal + (vTx * slope.x * side + vTy * slope.y) * .9 + along * sin(around * ribs) * .5 * fine * (1. - smoothstep(.3, .36, abs(vC.z))));`);
  };
  mat.customProgramCacheKey = () => 'coin';
  const mesh = studio.many(geo, mat, n);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
  let cold = 0.1;
  const hot = new THREE.Color(), waste = new THREE.Color(), col = new THREE.Color(), m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), q = new THREE.Quaternion(), s3 = new THREE.Vector3();
  studio.onLook((look) => { hot.set(look.piece.real); waste.set(look.dark ? '#a5a49c' : look.piece.waste); cold = look.dark ? 0.2 : 0.16; });
  return {
    mesh,
    /** p: {x, y, z, r radius, d thickness, q [x, y, z, w], late, tone -1..1, lost 0..1}. r 0: not there. */
    set(i, p) {
      mesh.setMatrixAt(i, m4.compose(v3.set(p.x, p.y, p.z), q.set(p.q.x, p.q.y, p.q.z, p.q.w), s3.set(p.r, p.r, p.r ? p.d : 0)));
      if (!p.r) return;
      cell.array[i] = p.late - 1;
      col.copy(hot).lerp(waste, p.lost).multiplyScalar(1 + 0.05 * p.tone).toArray(mesh.instanceColor.array, i * 3);
    },
    /** 0: cold metal, 1: straight out of the blow. */
    heat(k) { warm.value = cold + 1.1 * k; },
    send() { mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = cell.needsUpdate = true; },
    dispose: () => tex.dispose(),
  };
}
