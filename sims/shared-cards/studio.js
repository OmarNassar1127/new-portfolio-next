// The studio every card stands in: one renderer, one soft sun with real shade, a floor that is the page itself, and the
// materials of the hero. Light and dark of the site are two sets of colours; setDark swaps them without a rebuild.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

export const ORANGE = '#f2500f'; // the one accent: only for what the picture is about
const LOOK = {
  light: {paper: '#f4f4f2', block: '#dddcd6', metal: '#1a1a18', ball: '#161614', piece: {raw: '#262624', waste: '#c9c8c1', real: '#f2541a', calm: '#1a1a18'}, shade: 0.3, shadow: '#2a2012', env: 0.6, sun: 2.1, glow: 0.2, dark: false},
  dark: {paper: '#0e0e0d', block: '#2b2b28', metal: '#3a3a36', ball: '#e4e3dc', piece: {raw: '#dddcd4', waste: '#44443f', real: '#f2541a', calm: '#e4e3dc'}, shade: 0.7, shadow: '#000000', env: 0.36, sun: 1.5, glow: 0.42, dark: true},
};

/** coarse: a phone or tablet, which gets a smaller shadow picture. */
export function createStudio(canvas, {dark = false, coarse = false} = {}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  scene.background = new THREE.Color();
  scene.fog = new THREE.Fog('#fff', 9, 26);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  const sun = new THREE.DirectionalLight('#fff8ee', 2.1);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(coarse ? 1024 : 2048);
  sun.shadow.radius = 4;
  sun.shadow.normalBias = 0.02;
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);

  // the floor hides what is below it and only shows shade, so the picture has no edge
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshBasicMaterial({toneMapped: false, fog: false}));
  const shade = new THREE.Mesh(paper.geometry, new THREE.ShadowMaterial({polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false}));
  for (const m of [paper, shade]) { m.rotation.x = -Math.PI / 2; scene.add(m); }
  shade.receiveShadow = true;

  // the ending: a circle of clear air round the number, and outside it everything sinks into the paper
  const clear = {value: new THREE.Vector4(0, 0, 0, 1)}; // x, z of the middle, how far closed (0 to 1), radius
  /** Lets a material take part in the ending. up: also darkens it downwards from y = 0, so a crowd of blocks has depth. */
  const misty = (mat, up = false) => {
    mat.onBeforeCompile = (s) => {
      s.uniforms.clearAir = clear;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFloor; varying float vUp;').replace('#include <project_vertex>', `#include <project_vertex>
        vec4 onFloor = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          onFloor = instanceMatrix * onFloor;
        #endif
        vFloor = (modelMatrix * onFloor).xz; vUp = position.y;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFloor; varying float vUp; uniform vec4 clearAir;')
        .replace('#include <color_fragment>', `#include <color_fragment>${up ? '\ndiffuseColor.rgb *= mix(.5, 1., smoothstep(-1.5, -.02, vUp));' : ''}`)
        .replace('#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, clearAir.z * smoothstep(clearAir.w, clearAir.w + 1.9, distance(vFloor, clearAir.xy)));');
    };
    mat.customProgramCacheKey = () => `misty${up}`;
    return mat;
  };
  const mats = {
    hot: new THREE.MeshPhysicalMaterial({color: ORANGE, roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.35, envMapIntensity: 0.55, emissive: '#ff4a08', emissiveIntensity: 0.2}), // orange balls
    steel: new THREE.MeshPhysicalMaterial({roughness: 0.42, metalness: 0.2, clearcoat: 0.25, clearcoatRoughness: 0.35}), // the dark balls of the hero
    metal: new THREE.MeshStandardMaterial({roughness: 0.32, metalness: 0.7}), // bodies of machines
    block: misty(new THREE.MeshStandardMaterial({roughness: 0.82}), true), // off-white blocks; the top of the shape must lie at y = 0
    piece: new THREE.MeshStandardMaterial({roughness: 0.5, metalness: 0.05}), // cubes; colour per piece, see look.piece
  };
  for (const m of [mats.hot, mats.steel, mats.metal, mats.piece]) misty(m);
  const listeners = [];
  let look = LOOK.light;
  const setDark = (d) => {
    look = d ? LOOK.dark : LOOK.light;
    scene.background.set(look.paper); scene.fog.color.set(look.paper); paper.material.color.set(look.paper);
    mats.block.color.set(look.block); mats.metal.color.set(look.metal); mats.steel.color.set(look.ball); mats.hot.emissiveIntensity = look.glow;
    shade.material.opacity = look.shade; shade.material.color.set(look.shadow); scene.environmentIntensity = look.env; sun.intensity = look.sun;
    listeners.forEach((f) => f(look));
  };
  setDark(dark);

  const many = (geo, mat, n, {cast = true, take = true} = {}) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = cast; m.receiveShadow = take; m.frustumCulled = false; scene.add(m); return m; };
  return {
    renderer, scene, camera, mats, misty, clear, setDark,
    get look() { return look; },
    /** f(look) runs now and at every switch between light and dark. */
    onLook(f) { listeners.push(f); f(look); },
    /** n copies of one shape in one draw call. */
    many,
    /** n balls in one draw call. set(array, from) reads x, y, z, size for each ball. fine: rounder, for a close-up. */
    balls(n, radius, mat = mats.steel, fine = false) {
      const mesh = many(new THREE.SphereGeometry(radius, fine ? 28 : coarse ? 10 : 14, fine ? 18 : coarse ? 7 : 9), mat, n), M = mesh.instanceMatrix.array;
      for (let i = 0; i < n; i++) M[i * 16 + 15] = 1;
      return {mesh, set(arr, from = 0, count = n) {
        mesh.count = count;
        for (let i = 0; i < count; i++) { const k = i * 16, j = (from + i) * 4; M[k] = M[k + 5] = M[k + 10] = arr[j + 3]; M[k + 12] = arr[j]; M[k + 13] = arr[j + 1]; M[k + 14] = arr[j + 2]; }
        mesh.instanceMatrix.needsUpdate = true;
      }};
    },
    /** From `near` to `far` in front of the camera everything sinks into the paper. */
    mist(near, far) { scene.fog.near = near; scene.fog.far = far; },
    /** The ending: k from 0 (open) to 1 (only what stands within r of x, z is left). */
    alone(k, r, x = 0, z = 0) { clear.value.set(x, z, k * 0.9, r); },
    /** The sun looks at a point; r is how far around it there is shade. Small in a close-up: sharp. */
    light(x, y, z, r) {
      sun.target.position.set(x, y, z); sun.position.set(x - 5.2, y + 9, z + 2.6);
      const c = sun.shadow.camera;
      c.left = c.bottom = -r; c.right = c.top = r; c.near = 0.5; c.far = 24; c.updateProjectionMatrix();
      sun.target.updateMatrixWorld();
    },
    /** up: how far the picture moves up in its frame, so the button below covers nothing (a share of the height). */
    size(w, h, ratio, up = 0) { renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.setViewOffset(w, h, 0, h * up, w, h); },
    draw() { renderer.render(scene, camera); },
    warm: () => renderer.compileAsync(scene, camera),
    dispose() {
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); if (o.isInstancedMesh) o.dispose(); });
      scene.environment.dispose(); sun.shadow.map?.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
