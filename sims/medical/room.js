// The place: a closed glass room that reads. Four steel posts, five panes, and a frame that rides up along the posts with
// a sheet of light in it. In the middle a plinth. Nothing gets out: the glass answers when a sheet hits it.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {SOFTBOX} from '../shared-cards/light.js';
import {TABLE} from './model.js';

const HITS = 8;
export function createRoom(studio, room) {
  const {scene, clear} = studio, {x: X, z: Z, y: TOP} = room;
  const bar = (w, h, d, x, y, z, r = 0.008) => { const g = new RoundedBoxGeometry(w, h, d, 2, r); g.translate(x, y, z); return g; };
  const add = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m; };
  const steelMat = studio.misty(new THREE.MeshStandardMaterial({roughness: 0.3, metalness: 0.8}));
  const P = 0.05, parts = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(bar(P, TOP, P, sx * X, TOP / 2, sz * Z));
  for (const y of [P / 2, TOP - P / 2]) for (const s of [-1, 1]) parts.push(bar(X * 2, P, P, 0, y, s * Z), bar(P, P, Z * 2, s * X, y, 0));
  add(mergeGeometries(parts), steelMat);

  // the reading frame: a flat steel ring just inside the glass, with a thin line of light on its inner side
  const f = 0.045, ix = X - 0.055, iz = Z - 0.055, frame = new THREE.Group();
  const steel = new THREE.Mesh(mergeGeometries([-1, 1].flatMap((s) => [bar(ix * 2, 0.03, f, 0, 0, s * (iz - f / 2), 0.01), bar(f, 0.03, iz * 2, s * (ix - f / 2), 0, 0, 0.01)])), steelMat);
  steel.castShadow = steel.receiveShadow = true;
  const line = new THREE.Mesh(mergeGeometries([-1, 1].flatMap((s) => [bar(ix * 2, 0.01, f + 0.012, 0, 0, s * (iz - f / 2), 0.003), bar(f + 0.012, 0.01, iz * 2, s * (ix - f / 2), 0, 0, 0.003)])), new THREE.MeshBasicMaterial({color: '#ff5a1c', toneMapped: false, fog: false, transparent: true}));
  const light = new THREE.Mesh(new THREE.PlaneGeometry((ix - f) * 2, (iz - f) * 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: {power: {value: 0}, rim: {value: new THREE.Vector2(ix - f, iz - f)}},
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 p; uniform float power; uniform vec2 rim; void main(){ vec2 e = rim - abs(p.xz); float d = min(e.x, e.y); gl_FragColor = vec4(1., .33, .08, power * (.2 + .42 * exp(-d * 4.))); }'}));
  frame.add(steel, line, light);
  scene.add(frame);

  // glass: long calm lights of the studio, a breath of smoke so you feel it is there, and rings where something hits
  const hits = Array.from({length: HITS}, () => new THREE.Vector4(0, -9, 0, 9));
  const uniforms = {clearAir: clear, paper: {value: new THREE.Color()}, smoke: {value: 0.1}, shine: {value: 1}, hits: {value: hits}};
  const glass = new THREE.ShaderMaterial({uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 w, n; void main(){ vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; n = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * q; }',
    fragmentShader: `varying vec3 w, n; uniform vec3 paper; uniform float smoke, shine; uniform vec4 clearAir, hits[${HITS}]; ${SOFTBOX}
      void main(){ vec3 N = normalize(n), E = normalize(cameraPosition - w); if (dot(N, E) < 0.) N = -N;
        vec3 bump = vec3(0.); float flash = 0.;
        for (int i = 0; i < ${HITS}; i++) { vec3 d = w - hits[i].xyz; float r = length(d), age = hits[i].w; if (age > 1.2) continue; float x = r - age * 2.1, k = exp(-x * x * 90.) * exp(-age * 3.6); bump += d / (r + .02) * k * .5 * sign(x); flash += k; }
        N = normalize(N + bump * .5);
        float f = pow(1. - max(dot(N, E), 0.), 4.), s = softbox(reflect(-E, N));
        float a = smoke + shine * (s * (.13 + .6 * f) + f * .16) + flash * .16;
        vec3 c = mix(vec3(.36, .37, .37) * (smoke > .0 ? 1. : 0.), vec3(1.), clamp((shine * (s * (.13 + .6 * f) + f * .16) + flash * .16) / a, 0., 1.));
        a *= 1. - clearAir.z * 1.1 * smoothstep(clearAir.w, clearAir.w + 1.9, distance(w.xz, clearAir.xy));
        gl_FragColor = vec4(c, clamp(a, 0., 1.)); }`});
  const pane = (w, h, x, y, z, turn, up = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass); m.position.set(x, y, z); m.rotation.set(up, turn, 0); m.renderOrder = 3; scene.add(m); return m; };
  for (const s of [-1, 1]) { pane(X * 2, TOP, 0, TOP / 2, s * Z, 0); pane(Z * 2, TOP, s * X, TOP / 2, 0, Math.PI / 2); }
  pane(X * 2, Z * 2, 0, TOP - 0.01, 0, 0, Math.PI / 2);

  const plinth = new RoundedBoxGeometry(0.86, 4, 0.98, 4, 0.03);
  plinth.translate(0, -2, 0);
  const stone = studio.misty(new THREE.MeshStandardMaterial({roughness: 0.85}), true), misty = stone.onBeforeCompile;
  stone.onBeforeCompile = (s) => { misty(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = 1. - exp(-1.5 * outgoingLight);\n#include <opaque_fragment>'); }; // its top never burns out
  stone.customProgramCacheKey = () => 'stone';
  add(plinth, stone).position.y = TABLE;

  studio.onLook((look) => { steelMat.color.set(look.dark ? '#77766f' : '#1a1a18'); stone.color.set(look.dark ? '#2b2b28' : '#c6c4bd'); uniforms.paper.value.set(look.paper); uniforms.smoke.value = look.dark ? 0.035 : 0.034; uniforms.shine.value = look.dark ? 0.55 : 1; line.material.color.set(look.dark ? '#ff6a2c' : '#ff4d0c'); });
  let turnHit = 0;
  return {
    /** y: how high the frame hangs; power: how bright it reads (0 to 1). gone: how far the ending has closed. */
    read(y, power, gone) {
      frame.position.y = y;
      light.material.uniforms.power.value = power;
      light.visible = power > 0.01;
      line.material.opacity = Math.max(0.0, (0.25 + 0.75 * power) * (1 - gone));
      line.visible = line.material.opacity > 0.01;
    },
    hit(x, y, z) { hits[turnHit++ % HITS].set(x, y, z, 0); },
    ring(dt) { for (const h of hits) h.w += dt; },
    /** The one hit that belongs to the film. */
    storyHit(x, y, z, age) { hits[HITS - 1].set(x, y, z, age < 0 ? 9 : age); turnHit %= HITS - 1; },
  };
}
