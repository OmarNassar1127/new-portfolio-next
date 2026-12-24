// The front desk: a reception bell of polished steel. It is a real mirror: its shader works out what each point sees, the
// beads with the wave in them, the hours round them, the softboxes of the studio, the sun and the moon.
import * as THREE from 'three';
import {SOFTBOX} from '../shared-cards/light.js';
import {ORANGE} from './place.js';
import {SEA} from './sea.js';

export function createBell(place, sea, P) {
  const {scene, air, misty} = place, b = P.bell, group = new THREE.Group();
  const lathe = (pts, n = 120) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x * b, y * b))).getPoints(72), n);
  const mirror = new THREE.ShaderMaterial({
    uniforms: {...air, ...sea.uniforms, dialA: {value: P.ring - P.cube * 0.5}, dialB: {value: P.ring + P.step * 6 + P.cube * 0.5}, gap: {value: P.gap}, tint: {value: new THREE.Color('#ffffff')}},
    vertexShader: 'varying vec3 wp, wn; void main(){ vec4 w = modelMatrix * vec4(position, 1.); wp = w.xyz; wn = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 wp, wn; uniform vec3 paper, pool, lamp, lampColor, sunAt, moonAt; uniform float day, dialA, dialB, glow, gap; uniform vec4 clearAir;
      ${SEA}
      ${SOFTBOX}
      vec3 sees(vec3 p, vec3 d){
        vec3 sky = (paper + pool * .5) * mix(.92, .3, smoothstep(.05, .85, d.y)); // white at the horizon, darker overhead: that draws the shape
        if (d.y < 0.) {
          float t = max(0., p.y - .03) / -d.y; vec2 q = p.xz + d.xz * t; float r = length(q); vec3 c = sky;
          vec3 floorC = paper + pool * exp(-r * r / (seaR * seaR * 3.4));
          if (r < seaR) {
            vec3 s = seaAt(q); vec2 g = vec2(q.x / gap, q.y / (gap * .866)); float odd = mod(floor(g.y + .5), 2.); vec2 f = vec2(fract(g.x - odd * .5 + .5) - .5, fract(g.y + .5) - .5);
            float w = clamp(max(fwidth(q.x), fwidth(q.y)) / gap * 1.6, 0., 1.), dotty = mix(smoothstep(.5, .1, length(f)), .45, w);
            c = (vec3(.012) + .10 * lampColor * day + .05 * lampColor * (1. - day)) * (.35 + dotty) * (1. + 3. * max(s.x, 0.));
            c = mix(c, vec3(.89, .083, .006) * (.25 + .75 * day) + vec3(1., .16, .02) * glow * .8, clamp(s.y, 0., 1.) * (.35 + .75 * dotty));
          } else {
            float a = atan(q.x, q.y) / 6.2831853 * 24., inside = step(dialA, r) * step(r, dialB) * smoothstep(.17, .13, abs(fract(a) - .5) * r / dialA);
            c = mix(floorC * .96, floorC * .62 + .1 * day, inside);
          }
          return mix(c, sky, 1. - exp(-t * .06));
        }
        vec3 c = sky + softbox(d) * mix(vec3(.10, .13, .2), vec3(1.0, .98, .94), day);
        float s = dot(d, normalize(sunAt - p)), m = dot(d, normalize(moonAt - p));
        c += step(-.2, sunAt.y) * (vec3(3., 1.7, .7) * smoothstep(.9945, .996, s) + vec3(1., .5, .18) * .5 * pow(max(s, 0.), 40.));
        c += step(-.2, moonAt.y) * (1. - day) * (vec3(1.1, 1.2, 1.4) * smoothstep(.9945, .996, m) + vec3(.3, .4, .7) * .22 * pow(max(m, 0.), 30.));
        return c;
      }
      void main(){ vec3 N = normalize(wn), V = normalize(wp - cameraPosition), R = reflect(V, N); if (!gl_FrontFacing) discard;
        float f = pow(1. - max(dot(-V, N), 0.), 4.);
        vec3 c = sees(wp, R) * mix(vec3(.80, .795, .78), vec3(1.), f);
        c += lampColor * pow(max(dot(R, lamp), 0.), 900.) * 2.;
        c = mix(c, paper, clearAir.z * smoothstep(clearAir.w, clearAir.w + 1.9, distance(wp.xz, clearAir.xy)));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(lathe([[1, 0.2], [0.985, 0.215], [0.95, 0.24], [0.9, 0.31], [0.83, 0.44], [0.7, 0.59], [0.52, 0.71], [0.32, 0.785], [0.14, 0.81], [0, 0.812]]), mirror);
  const under = new THREE.Mesh(new THREE.CylinderGeometry(b * 0.86, b * 0.86, b * 0.14, 64), misty(new THREE.MeshStandardMaterial({color: '#050505', roughness: 0.8}), {key: 'under'}));
  under.position.y = b * 0.17;
  const foot = new THREE.Mesh(lathe([[1.0, 0], [1.005, 0.05], [1.0, 0.09], [0.97, 0.115], [0.9, 0.12], [0, 0.12]]), misty(new THREE.MeshStandardMaterial({color: '#1c1c1a', roughness: 0.3, metalness: 0.8}), {key: 'foot'}));
  const knob = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(b * 0.055, b * 0.055, b * 0.2, 24), new THREE.MeshStandardMaterial({color: '#777570', roughness: 0.2, metalness: 1}));
  stem.position.y = b * 0.86;
  const cap = new THREE.Mesh(lathe([[0, -0.045], [0.1, -0.045], [0.16, -0.03], [0.17, 0], [0.15, 0.03], [0.09, 0.046], [0, 0.05]], 48), misty(new THREE.MeshPhysicalMaterial({color: ORANGE, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.15, emissive: '#ff4a08', emissiveIntensity: 0.1}), {key: 'cap'}));
  cap.position.y = b * 0.98;
  knob.add(stem, cap);
  for (const m of [dome, under, foot, stem, cap]) m.castShadow = true;
  for (const m of [under, foot, cap]) m.receiveShadow = true;
  group.add(dome, under, foot, knob);
  scene.add(group);
  const top = b * 1.03;
  return {
    top, // the height of the button
    /** s: seconds since the last ring; down: 0 (up) to 1 (sunk under the beads). */
    pose(s, down, night) {
      const hit = s > 0 && s < 2.5 ? Math.exp(-9 * s) : 0, hum = s > 0 && s < 2.5 ? Math.exp(-2.6 * s) * Math.sin(s * 75) : 0;
      group.position.set(0, 0.035 - down * b * 1.25, P.desk);
      group.visible = down < 0.999;
      knob.position.y = -b * 0.085 * hit;
      dome.scale.set(1 + 0.007 * hum, 1 - 0.012 * hit, 1 - 0.007 * hum);
      group.rotation.set(0.012 * hum, 0, 0.012 * hum);
      cap.material.emissiveIntensity = 0.1 + 0.5 * night;
    },
  };
}
