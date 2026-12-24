// The sun and the moon: two real balls that rise and set behind the desk. The paper swallows them at the horizon.
import * as THREE from 'three';
import {smooth} from './model.js';

export function createHeavens(place, P) {
  const {scene, air} = place, r = P.narrow ? 0.3 : 0.36;
  const vertex = 'varying vec3 n, v, o; varying vec2 fl; void main(){ o = position; vec4 w = modelMatrix * vec4(position, 1.); fl = w.xz; n = normalize(mat3(modelMatrix) * normal); v = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }';
  const geo = new THREE.SphereGeometry(r, 64, 40);
  const sun = new THREE.Mesh(geo, new THREE.ShaderMaterial({uniforms: {paper: air.paper, fade: {value: 0}, high: {value: 1}}, vertexShader: vertex,
    fragmentShader: `varying vec3 n, v; uniform vec3 paper; uniform float fade, high; void main(){ float f = max(dot(normalize(n), normalize(v)), 0.);
      vec3 rim = mix(vec3(1., .20, .03), vec3(1., .47, .10), high), mid = mix(vec3(1., .46, .13), vec3(1., .80, .38), high); vec3 c = mix(rim, mid, smoothstep(0., .95, f)); gl_FragColor = vec4(mix(c, paper, fade), 1.);
      #include <colorspace_fragment>
    }`}));
  const moon = new THREE.Mesh(geo, new THREE.ShaderMaterial({uniforms: {paper: air.paper, fade: {value: 0}, day: air.day}, vertexShader: vertex,
    fragmentShader: `varying vec3 n, v, o; uniform vec3 paper; uniform float fade, day;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float crater(vec3 p, float s){ vec3 c = floor(p * s); float b = 0.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 q = c + vec3(x, y, z); vec3 m = q + .5 + .35 * (vec3(h(q), h(q + 9.1), h(q + 17.3)) - .5); float R = .18 + .26 * h(q + 3.7), d = length(p * s - m) / R; b += (smoothstep(1.25, 1., d) - smoothstep(1., .7, d) * 1.5) * step(.45, h(q + 5.)); } return b; }
      void main(){ vec3 N = normalize(n), p = normalize(o); float f = max(dot(N, normalize(v)), 0.), sea = smoothstep(.42, .62, noise(p * 2.2) * .7 + noise(p * 5.) * .3);
        float lit = smoothstep(-.35, .75, dot(N, normalize(vec3(-.55, .5, .75)))), rough = crater(p, 3.2) * .10 + crater(p, 6.5) * .05 + (noise(p * 14.) - .5) * .07;
        vec3 c = vec3(.80, .83, .90) * (mix(1., .66, sea) + rough) * mix(.16, 1., lit); c = mix(c, mix(c, paper, .35), day); gl_FragColor = vec4(mix(c, paper, fade), 1.);
        #include <colorspace_fragment>
      }`}));
  // the light round them, a soft disc that faces the camera
  const halo = (color) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({blending: THREE.CustomBlending, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, depthTest: false, depthWrite: false, uniforms: {color: {value: new THREE.Color(color)}, power: {value: 0}},
    vertexShader: 'varying vec2 v; void main(){ v = position.xy * 2.; vec4 m = modelViewMatrix * vec4(0., 0., 0., 1.); float s = length(modelMatrix[0].xyz); m.xy += position.xy * s; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform vec3 color; uniform float power; varying vec2 v; void main(){ float a = max(0., 1. - length(v)); gl_FragColor = vec4(color, a * a * a * power);\n#include <colorspace_fragment>\n}'})); s.renderOrder = -1; // after the paper, before everything that stands on it: the floor does not cut it
    scene.add(s); return s; };
  const sunGlow = halo('#ff9a3d'), moonGlow = halo('#8fb0ff');
  scene.add(sun, moon);
  return {
    r,
    /** fade: 0 to 1, gone into the paper. */
    pose(day, high, fade, spin) {
      sun.position.copy(air.sunAt.value); moon.position.copy(air.moonAt.value);
      sun.visible = sunGlow.visible = sun.position.y > -r * 1.2 && fade < 0.99;
      moon.visible = moonGlow.visible = moon.position.y > -r * 1.2 && fade < 0.99;
      sun.material.uniforms.fade.value = moon.material.uniforms.fade.value = fade;
      sun.material.uniforms.high.value = Math.min(1, Math.max(0, high * 1.6));
      moon.rotation.set(0.3, spin * 0.05, 0.2);
      sunGlow.position.copy(sun.position); moonGlow.position.copy(moon.position);
      sunGlow.scale.setScalar(r * 11); moonGlow.scale.setScalar(r * 9);
      const above = (y) => smooth(-r * 1.1, r * 0.6, y);
      sunGlow.material.uniforms.power.value = 0.5 * above(sun.position.y) * (1 - fade) * (place.look.dark ? 0.7 : 1); moonGlow.material.uniforms.power.value = 0.4 * above(moon.position.y) * (1 - fade) * (1 - day);
    },
  };
}
