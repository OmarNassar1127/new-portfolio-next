// The screen of the phone: on top the map, a wet street, below it the chat. The town is drawn a second time, small and
// upside down, and the street shows that picture where water stands; the glass of the chat shows a little of it too. Rain
// makes rings on the street; when the rain stops in the air, the rings stop too.
import * as THREE from 'three';
import {FIELD} from './app.js';
import {PLATE, TURN} from './town.js';

export function createWet(studio, plate, app, coarse) {
  const target = new THREE.WebGLRenderTarget(2, 2, {type: THREE.HalfFloatType}), eye = new THREE.PerspectiveCamera(), matrix = new THREE.Matrix4(), mat = plate.material, first = mat.onBeforeCompile;
  target.texture.generateMipmaps = true;
  target.texture.minFilter = THREE.LinearMipmapLinearFilter;
  const u = {mirror: {value: target.texture}, mirrorAt: {value: matrix}, rain: {value: 0}, clock: {value: 0}, wet: {value: 1}, sheetMap: {value: app.sheet}, fieldMap: {value: app.typed}, frame: {value: new THREE.Color()}, glow: {value: 0}, tone: {value: 1}};
  studio.onLook((look) => { u.frame.value.set(look.dark ? '#4a4945' : '#8f8e88'); u.glow.value = look.dark ? 0.5 : 0; u.tone.value = look.dark ? 1 : 0.6; });
  mat.onBeforeCompile = (s) => {
    first(s);
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mirrorAt; varying vec4 vMirror; varying vec3 vPlace;').replace('#include <project_vertex>', '#include <project_vertex>\nvPlace = transformed; vMirror = mirrorAt * vec4(transformed, 1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D mirror, sheetMap, fieldMap; uniform float rain, clock, wet, glow, tone; uniform vec3 frame; float onSheet, onRim, onTop;
      float rbox(vec2 p, vec2 h, float r){ vec2 q = abs(p) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
      varying vec4 vMirror; varying vec3 vPlace;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
      vec2 rings(vec2 p){ vec2 sum = vec2(0.); for (int k = 0; k < 2; k++) { vec2 q = p * (5.5 + float(k) * 2.3) + float(k) * 7.7, c = floor(q); for (int j = -1; j <= 0; j++) for (int i = -1; i <= 0; i++) { vec2 g = c + vec2(i, j) + step(.5, fract(q)); float r = h21(g + 3.1), a = fract(clock * (1.1 + r) + r * 9.); vec2 d = q - g - .3 - .4 * vec2(h21(g), h21(g + 17.)); float l = length(d), w = l - a * .62; sum += d / (l + .001) * sin(w * 42.) * smoothstep(.09, 0., abs(w)) * (1. - a); } } return sum; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 plan = vec2(vPlace.x * ${Math.cos(TURN).toFixed(5)} - vPlace.z * ${Math.sin(TURN).toFixed(5)}, vPlace.x * ${Math.sin(TURN).toFixed(5)} + vPlace.z * ${Math.cos(TURN).toFixed(5)});
        onTop = smoothstep(${(PLATE.h - 0.004).toFixed(4)}, ${(PLATE.h - 0.001).toFixed(4)}, vPlace.y);
        float edge = rbox(plan - vec2(0., ${((PLATE.z0 + PLATE.z1) / 2).toFixed(4)}), vec2(${PLATE.x}, ${((PLATE.z1 - PLATE.z0) / 2).toFixed(4)}), ${PLATE.r}), px = fwidth(edge) + 1e-5;
        onRim = smoothstep(-${PLATE.rim} - px, -${PLATE.rim} + px, edge);
        // the chat slides over the map with round corners
        float sd = rbox(plan - vec2(0., ${(PLATE.sheet + 5).toFixed(3)}), vec2(${PLATE.x}, 5.), .34); onSheet = onTop * (1. - onRim) * smoothstep(px, -px, sd);
        float pool = smoothstep(.42, .66, vn(vPlace.xz * 1.5 + 3.) * .65 + vn(vPlace.xz * 4.3) * .35), grit = vn(vPlace.xz * 90.) * .5 + vn(vPlace.xz * 34.) * .5;
        diffuseColor.rgb *= mix(.82 + .36 * grit, .62, pool);
        diffuseColor.rgb *= 1. - .55 * onTop * smoothstep(.22, 0., sd); // its shade on the map
        vec2 su = vec2(plan.x / ${(PLATE.x * 2).toFixed(4)} + .5, 1. - (plan.y - ${PLATE.sheet}) / ${(PLATE.z1 - PLATE.sheet).toFixed(4)}), fu = vec2((plan.x - ${FIELD.x.toFixed(3)}) / ${FIELD.w} + .5, .5 - (plan.y - ${FIELD.z.toFixed(4)}) / ${FIELD.h});
        vec3 screen = texture2D(sheetMap, su).rgb, words = texture2D(fieldMap, fu).rgb; vec2 inF = step(abs(fu - .5), vec2(.5));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(screen, words, inF.x * inF.y) * tone, onSheet);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.006), onTop * onRim);
        diffuseColor.rgb = mix(frame, diffuseColor.rgb, onTop);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.3, mix(roughness, .32, max(onSheet, onRim)), onTop);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = .85 * (1. - onTop);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * onSheet * glow;')
      .replace('#include <opaque_fragment>', `
        if (onTop > 0.) {
          float street = 1. - max(onSheet, onRim); pool = mix(1., pool, street);
          vec2 at = vMirror.xy / vMirror.w, bump = street * rings(vPlace.xz) * rain * mix(.006, .012, pool) + street * (vec2(grit, vn(vPlace.zx * 90.)) - .5) * mix(.02, .0015, pool);
          float rough = mix(3.6, .4, pool); vec3 seen = textureLod(mirror, at + bump, rough).rgb * .5 + textureLod(mirror, at + bump * 1.4 + vec2(0., .012 * (1. - pool)), rough + .6).rgb * .5;
          vec3 E = normalize(vViewPosition); float graze = pow(1. - clamp(dot(E, normalize(vNormal)), 0., 1.), 3.);
          outgoingLight = mix(outgoingLight, seen, onTop * wet * mix(.07, .26, pool) * mix(.45, 1., street) * (.45 + 1.3 * graze));
        }
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'wet';
  const n = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), t = new THREE.Vector3(), up = new THREE.Vector3(), clearColor = new THREE.Color();
  let w = 0;
  return {
    size(width, height, ratio) { w = Math.round(width * ratio * (coarse ? 0.36 : 0.4)); target.setSize(w, Math.round((w * height) / width)); },
    /** Takes the picture; hide: things that must not be in it. */
    look(hide, rain, clock) {
      const {renderer, scene, camera} = studio;
      u.rain.value = rain; u.clock.value = clock;
      camera.updateMatrixWorld();
      p.setFromMatrixPosition(camera.matrixWorld);
      t.set(0, 0, -1).transformDirection(camera.matrixWorld).add(p);
      up.set(0, 1, 0).transformDirection(camera.matrixWorld).reflect(n);
      p.y = 2 * PLATE.h - p.y; t.y = 2 * PLATE.h - t.y;
      eye.position.copy(p); eye.up.copy(up); eye.lookAt(t); eye.updateMatrixWorld();
      eye.projectionMatrix.copy(camera.projectionMatrix); eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      const was = hide.map((o) => o.visible);
      hide.forEach((o) => { o.visible = false; });
      renderer.setRenderTarget(target);
      renderer.render(scene, eye);
      renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = false; // the shade is the same for the big picture
      hide.forEach((o, i) => { o.visible = was[i]; });
    },
    after() { studio.renderer.shadowMap.autoUpdate = true; },
    uniforms: u,
    dispose: () => target.dispose(),
  };
}
