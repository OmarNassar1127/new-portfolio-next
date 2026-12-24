// The one eye of the checker: a measuring lens. A steel barrel with a ribbed ring that turns when it focuses, an iris of
// eight blades that opens for what it judges and snaps shut on the verdict, and a dome of coated glass in front.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {SOFTBOX} from '../shared-cards/light.js';

export const LENS_R = 0.285; // half the width of the barrel
const GLASS_R = 0.212;

export function createLens(studio) {
  const group = new THREE.Group(), {mats, clear} = studio;
  const turned = (points) => { const g = new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 72); g.rotateX(Math.PI / 2); return g; };
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  add(turned([[LENS_R, -0.16], [LENS_R, -0.004], [LENS_R - 0.008, 0.004], [0.262, 0.006], [0.262, 0.066], [0.27, 0.072], [0.27, 0.098], [0.262, 0.106], [0.228, 0.106], [0.216, 0.092], [GLASS_R, 0.05], [GLASS_R, -0.06]]), mats.metal);
  const ribs = [];
  for (let i = 0; i < 48; i++) { const g = new THREE.BoxGeometry(0.0075, 0.014, 0.046); g.translate(0, 0.264, 0.036); g.rotateZ((i / 48) * Math.PI * 2); ribs.push(g); }
  const ring = add(mergeGeometries(ribs), mats.metal);
  add(new THREE.TorusGeometry(0.2715, 0.0045, 10, 96).translate(0, 0, 0.0855), mats.hot); // the fine line of a good lens

  const flat = `varying vec2 vFloor; uniform vec4 clearAir; uniform vec3 paper; vec3 sink(vec3 c){ return mix(c, paper, clearAir.z * smoothstep(clearAir.w, clearAir.w + 1.9, distance(vFloor, clearAir.xy))); }`;
  const uniforms = {open: {value: 0.5}, clearAir: clear, paper: {value: new THREE.Color()}};
  const iris = new THREE.Mesh(new THREE.CircleGeometry(GLASS_R, 64), new THREE.ShaderMaterial({uniforms,
    vertexShader: `varying vec2 p, vFloor; void main(){ p = position.xy / ${GLASS_R}; vec4 w = modelMatrix * vec4(position, 1.); vFloor = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec2 p; uniform float open; ${flat}
      void main(){
        float best = -9., second = -9., side = 0., which = 0., turn = (1. - open) * 1.25;
        for (int i = 0; i < 8; i++) { float a = float(i) * .7853982 + turn; vec2 d = vec2(cos(a), sin(a)); float h = dot(p, d) + .16 * dot(p, vec2(-d.y, d.x)); if (h > best) { second = best; best = h; side = dot(p, vec2(-d.y, d.x)); which = float(i); } else if (h > second) second = h; }
        float r = length(p), edge = fwidth(best) * 1.2, hole = 1. - smoothstep(open - edge, open + edge, best);
        // blades: thin steel, each a little lighter on one side, a fine dark line where one lies over the next
        vec3 blade = vec3(.27, .265, .255) * (1. + .85 * side + .22 * sin(which * 2.4)) + .22 * smoothstep(.05, .0, best - open);
        blade *= mix(.45, 1., smoothstep(.0, .035, best - second)) * mix(1., .35, smoothstep(.72, 1., r));
        // behind them: deep glass with a warm coating
        vec3 deep = mix(vec3(.012, .011, .012), vec3(.17, .055, .02), smoothstep(.1, 1., r / max(open, .05)) * .75);
        deep += vec3(.5, .2, .08) * exp(-pow(length(p - vec2(-.16, .2) * open) / (.13 * open + .02), 2.)) * .55;
        gl_FragColor = vec4(sink(mix(blade, deep, hole)), 1.); }`}));
  iris.position.z = 0.012;
  const dome = new THREE.SphereGeometry(0.36, 40, 12, 0, Math.PI * 2, 0, Math.asin(GLASS_R / 0.36));
  dome.rotateX(Math.PI / 2);
  dome.translate(0, 0, 0.062 - 0.36 * Math.cos(Math.asin(GLASS_R / 0.36)));
  const glass = new THREE.Mesh(dome, new THREE.ShaderMaterial({uniforms, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 n, e; varying vec2 vFloor; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vFloor = w.xz; n = mat3(modelMatrix) * normal; e = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 n, e; ${flat} ${SOFTBOX}
      void main(){ vec3 N = normalize(n), E = normalize(e); float f = pow(1. - max(dot(N, E), 0.), 3.), s = softbox(reflect(-E, N)); vec3 tint = mix(vec3(1., .93, .86), vec3(1., .62, .42), f);
        gl_FragColor = vec4(mix(tint, paper, clearAir.z * smoothstep(clearAir.w, clearAir.w + 1.9, distance(vFloor, clearAir.xy))), clamp(s * .62 + f * .4, 0., .92)); }`}));
  group.add(iris, glass);
  studio.scene.add(group);
  studio.onLook((look) => uniforms.paper.value.set(look.paper).convertLinearToSRGB());
  const turn = new THREE.Euler(0, 0, 0, 'YXZ'), out = new THREE.Vector3();
  /** head: x, y, z, r of the ball it sits in, yaw and tilt of its look, iris 0 to 1, scale. */
  return (head, scale) => {
    group.visible = scale > 0.01;
    group.quaternion.setFromEuler(turn.set(-head.tilt, head.yaw, 0));
    out.set(0, 0, head.r * 0.88).applyQuaternion(group.quaternion);
    group.position.set(head.x + out.x, head.y + out.y, head.z + out.z);
    group.scale.setScalar(Math.max(0.001, scale));
    uniforms.open.value = 0.1 + 0.76 * head.iris;
    ring.rotation.z = head.iris * 1.1;
  };
}
