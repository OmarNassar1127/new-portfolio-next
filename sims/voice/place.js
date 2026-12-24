// The place: like shared-cards/studio.js, but its light moves. One lamp is the sun by day and the moon by night, the
// paper of the page turns with it, and everything is a function of the hour. Taken from studio.js: misty, many, alone.
import * as THREE from 'three';
import {createLamps, photoStudio} from '../shared-cards/light.js';
import {mix, smooth} from '../shared-cards/util.js';
import {heaven} from './model.js';

export const ORANGE = '#f2500f';
const C = (hex) => new THREE.Color(hex);
const LOOK = {
  light: {paper: C('#f4f4f2'), gold: C('#f3d3b2'), night: C('#10131b'), dusk: C('#9189ab'), pool: C('#000000'), moonpool: C('#1b2230'), ball: C('#2c2b28'), cube: C('#e2e0d9'), nightCube: C('#e2e0d9'), dark: false},
  dark: {paper: C('#0e0e0d'), gold: C('#130e0a'), night: C('#0e0e0d'), dusk: C('#0e0e0d'), pool: C('#5a564e'), moonpool: C('#1a1f2a'), ball: C('#343330'), cube: C('#d6d4cc'), nightCube: C('#d6d4cc'), dark: true},
};
const SUN = {noon: C('#fff6e8'), low: C('#ffb066')}, MOON = C('#a9c1ff');
const STUDIO = new THREE.Vector3(-5.2, 9, 3.4).normalize(); // the light every film of the set ends in

export function createPlace(canvas, P, {dark = false, coarse = false} = {}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap; // light.js makes this one soft
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  scene.background = C('#fff');
  scene.fog = new THREE.Fog('#fff', 9, 26);
  scene.environment = photoStudio(renderer);
  const lamps = createLamps(scene, coarse), taps = coarse ? 12 : 15, {sun, sky} = lamps;
  sun.shadow.radius = 0.1;

  /** What every shader of this film may ask: the light of the moment. */
  const air = {
    paper: {value: C('#fff')}, pool: {value: C('#000')}, day: {value: 1}, lamp: {value: new THREE.Vector3(0, 1, 0)}, lampColor: {value: C('#fff')},
    sunAt: {value: new THREE.Vector3()}, moonAt: {value: new THREE.Vector3()}, hot: {value: 0}, clearAir: {value: new THREE.Vector4(0, 0, 0, 1)},
  };
  const clear = air.clearAir;

  // the floor: the paper of the page, with a pool of light round the place, and the warm light of an answer on it
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShaderMaterial({
    uniforms: {...air, sea: {value: P.sea}},
    vertexShader: 'varying vec2 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 paper, pool; uniform float hot, sea; uniform vec4 clearAir; varying vec2 p;
      float grain(vec2 q){ return fract(52.9829189 * fract(dot(q, vec2(.06711056, .00583715)))); }
      void main(){ float r = length(p), k = 1. - clearAir.z * smoothstep(clearAir.w, clearAir.w + 1.9, distance(p, clearAir.xy)); vec3 c = paper + pool * exp(-r * r / (sea * sea * 3.4)) * k;
        c += vec3(1., .3, .06) * hot * exp(-max(0., r - sea * .7) * 1.5) * k; gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (grain(gl_FragCoord.xy) - .5) / 255.; }`,
  }));
  const shade = new THREE.Mesh(paper.geometry, new THREE.ShadowMaterial({polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false, color: '#1d160c'}));
  for (const m of [paper, shade]) { m.rotation.x = -Math.PI / 2; scene.add(m); }
  paper.renderOrder = -2;
  shade.receiveShadow = true;
  shade.material.defines = {SHADOW_TAPS: taps};

  /** Lets a material take part in the soft light and in the ending. extra: {vertex, body, fragment, color, glow}: pieces of shader; taps: looks at the shade, for things so small that nobody sees the difference. */
  const misty = (mat, extra = {}, uniforms = {}) => {
    mat.defines = {...mat.defines, SHADOW_TAPS: extra.taps ?? taps};
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, {clearAir: clear}, uniforms);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec2 vFloor; ${extra.vertex ?? ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${extra.body ?? ''}`)
        .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 onFloor = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          onFloor = instanceMatrix * onFloor;
        #endif
        vFloor = (modelMatrix * onFloor).xz;`);
      if (extra.taps) s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', THREE.ShaderChunk.shadowmap_pars_fragment.replaceAll('i < 12', `i < ${extra.taps}`).replaceAll('disk( i, 12,', `disk( i, ${extra.taps},`));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vFloor; uniform vec4 clearAir; ${extra.fragment ?? ''}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${extra.color ?? ''}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${extra.glow ?? ''}`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          #ifdef USE_SHADOWMAP
            float faceUp = smoothstep(-.1, .55, inverseTransformDirection(normal, viewMatrix).y);
            float openSky = mix(1., mix(.34, 1., receiveShadow ? skySeen : 1.), mix(.4, 1., faceUp));
            reflectedLight.indirectDiffuse *= openSky; reflectedLight.indirectSpecular *= mix(openSky, 1., .3);
          #endif`)
        .replace('#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, clearAir.z * smoothstep(clearAir.w, clearAir.w + 1.9, distance(vFloor, clearAir.xy)));');
    };
    mat.customProgramCacheKey = () => `voice${extra.key ?? ''}`;
    return mat;
  };

  let look = dark ? LOOK.dark : LOOK.light;
  const at = [0, 0, 0], v = new THREE.Vector3(), tone = new THREE.Color(), paperNow = air.paper.value;
  const lampTo = (l, x, y, z, d, r) => {
    const n = 2 * r, c = l.shadow.camera;
    l.target.position.set(x, y, z); l.position.set(x + d.x * n, y + d.y * n, z + d.z * n); l.target.updateMatrixWorld();
    c.left = c.bottom = -r; c.right = c.top = r; c.near = 0.01; c.far = 4 * r; c.updateProjectionMatrix();
  };
  const up = new THREE.Vector3(0.02, 1, 0.05).normalize();
  return {
    renderer, scene, camera, misty, air, coarse,
    get look() { return look; },
    setDark(d) { look = d ? LOOK.dark : LOOK.light; },
    many(geo, mat, n, {cast = true, take = true} = {}) { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = cast; m.receiveShadow = take; m.frustumCulled = false; scene.add(m); return m; },
    /**
     * The light at hour h. haste: 0 to 1, the time-lapse, where day and night come closer together so nothing flashes.
     * studio: 0 to 1, how far the light has become the one light of the set. [x, y, z, r]: shade within r of a point.
     */
    light(h, haste, studio, x, y, z, r) {
      const a = ((h - 7) / 24) * 2 * Math.PI, high = Math.sin(a), isSun = high > 0;
      const day = mix(smooth(-0.22, 0.3, high), 1, studio), soft = mix(day, 0.34 + 0.5 * day, haste), low = (1 - smooth(0.05, 0.62, Math.abs(high - 0.02))) * (high > -0.25 ? 1 : 0) * (1 - studio);
      paperNow.copy(look.night).lerp(look.paper, soft).lerp(look.dusk, 2.2 * soft * (1 - soft)).lerp(look.gold, low * 0.75 * smooth(-0.25, 0.12, high) * (1 - 0.5 * haste));
      air.pool.value.copy(look.moonpool).multiplyScalar(1 - day).add(tone.copy(look.pool).multiplyScalar(soft));
      scene.background.copy(paperNow); scene.fog.color.copy(paperNow);
      heaven(h, P, at); air.sunAt.value.fromArray(at);
      heaven(h + 12, P, at); air.moonAt.value.fromArray(at);
      const from = isSun ? air.sunAt.value : air.moonAt.value;
      v.copy(from); v.y = Math.max(v.y, 0.62) + 0.25; v.normalize().lerp(STUDIO, studio).normalize();
      lampTo(sun, x, y, z, v, r); lampTo(sky, x, y, z, up, r);
      const rise = smooth(-0.01, 0.12, Math.abs(high));
      sun.color.copy(isSun ? SUN.low : MOON); if (isSun) sun.color.lerp(SUN.noon, Math.max(studio, smooth(0.1, 0.75, high)));
      sun.intensity = mix(isSun ? 2.3 + 1.2 * low : 1.5, 1.5, studio) * Math.max(rise, studio) * (look.dark && isSun ? 0.85 : 1);
      sky.color.copy(MOON).lerp(SUN.noon, day);
      sky.intensity = mix(0.1, look.dark ? 0.45 : 0.7, soft);
      scene.environmentIntensity = mix(0.1, look.dark ? 0.4 : 0.6, soft);
      shade.material.opacity = mix(0.75, look.dark ? 0.7 : 0.5, day);
      air.day.value = soft; air.lamp.value.copy(v); air.lampColor.value.copy(sun.color).multiplyScalar(sun.intensity / 2.3);
      return {day: soft, high};
    },
    mist(near, far) { scene.fog.near = near; scene.fog.far = far; },
    alone(k, r, x = 0, z = 0) { clear.value.set(x, z, k * 0.9, r); },
    size(w, h, ratio, up = 0) { renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.setViewOffset(w, h, 0, h * up, w, h); },
    draw() { renderer.render(scene, camera); },
    warm: () => renderer.compileAsync(scene, camera),
    dispose() {
      scene.traverse((o) => { o.geometry?.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m?.map?.dispose(); m?.dispose(); }); o.customDepthMaterial?.dispose(); if (o.isInstancedMesh) o.dispose(); });
      scene.environment.dispose(); sun.shadow.map?.dispose(); sky.shadow.map?.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
