// The file: a cover, a back, and 96 sheets. On the edge of every sheet stands one line of ink. Crooked it means nothing;
// knocked straight you read the number.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {COVER, H, RIGHT, TABLE, W} from './model.js';

// block letters, drawn as strokes on a grid: x to the right, y down, the letter is 1 high
const S = 0.21, GLYPH = {
  1: [0.44, [[[0, 0], [0.44, 0], [0.44, 1], [0.2, 1], [0.2, 0.24], [0, 0.24]]]],
  W: [0.98, [[[0, 0], [0.24, 0], [0.3, 0.62], [0.385, 0.12], [0.595, 0.12], [0.68, 0.62], [0.74, 0], [0.98, 0], [0.83, 1], [0.57, 1], [0.49, 0.5], [0.41, 1], [0.15, 1]]]],
  E: [0.56, [[[0, 0], [0.56, 0], [0.56, S], [0.24, S], [0.24, 0.39], [0.52, 0.39], [0.52, 0.6], [0.24, 0.6], [0.24, 1 - S], [0.56, 1 - S], [0.56, 1], [0, 1]]]],
  K: [0.66, [[[0, 0], [0.24, 0], [0.24, 0.37], [0.4, 0], [0.655, 0], [0.45, 0.45], [0.67, 1], [0.41, 1], [0.29, 0.66], [0.24, 0.76], [0.24, 1], [0, 1]]]],
};
/** "1 WEEK" as a picture: white where there is ink. One row of pixels is far less than one sheet. */
export function drawNumber(text = '1 WEEK') {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = 1024; c.height = RIGHT * 6;
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff';
  const gap = 0.085, space = 0.26;
  let wide = -gap;
  for (const s of text) wide += (s === ' ' ? space : GLYPH[s][0]) + gap;
  const kx = (c.width * 0.9) / wide, ky = c.height * 0.75;
  let x = c.width * 0.05;
  for (const s of text) {
    if (s !== ' ') for (const pts of GLYPH[s][1]) { g.beginPath(); pts.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * kx, c.height * 0.125 + b * ky)); g.closePath(); g.fill(); }
    x += ((s === ' ' ? space : GLYPH[s][0]) + gap) * kx;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
  return t;
}

export function createBook(studio, number) {
  const geo = new THREE.BoxGeometry(W, 1, H), line = new THREE.InstancedBufferAttribute(new Float32Array(RIGHT), 1);
  geo.setAttribute('iLine', line);
  for (let i = 0; i < RIGHT; i++) line.setX(i, i);
  const tone = {value: new THREE.Color()}, airy = {value: 0}; // airy: 1 on the light site, where paper is white
  const mat = studio.misty(new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.8, clearcoat: 0}));
  const misty = mat.onBeforeCompile;
  mat.onBeforeCompile = (s) => {
    misty(s);
    Object.assign(s.uniforms, {number: {value: number}, paperTone: tone, airy});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float iLine; varying vec3 vIn, vSide; varying float vLine;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = position; vSide = normal; vLine = iLine;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D number; uniform vec3 paperTone; uniform float airy; varying vec3 vIn, vSide; varying float vLine; float ink = 0.;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float up = vIn.y + .5, grain = fract(sin(vLine * 12.9898) * 43758.5453);
        diffuseColor.rgb = paperTone * (.93 + .07 * grain);
        if (abs(vSide.y) < .5) {
          float wide = fwidth(up); // from close by you see every sheet, from far away one calm block
          diffuseColor.rgb *= mix(1., mix(.5, 1., smoothstep(0., .3, min(up, 1. - up) * 1.6 + .02)), 1. - smoothstep(.25, .9, wide));
        }
        if (vSide.z > .5) { ink = smoothstep(.35, .65, texture2D(number, vec2(vIn.x / ${W} + .5, (vLine + .5) / ${RIGHT}.)).r); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.888, .089, .010) * (.9 + .1 * grain) * diffuseColor.r / max(paperTone.r, .01), ink); }`)
      .replace('#include <opaque_fragment>', 'outgoingLight = 1. - exp(-1.6 * outgoingLight); outgoingLight = mix(mix(outgoingLight, pow(outgoingLight, vec3(.62)), airy * (1. - ink)), vec3(.9, .1, .012), ink * .6);\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => 'leaves';
  const mesh = studio.many(geo, mat, RIGHT);
  studio.onLook((look) => { tone.value.set(look.dark ? '#dedcd4' : '#fbfaf6'); airy.value = look.dark ? 0 : 1; });
  const add = (g) => { const m = new THREE.Mesh(g, studio.mats.metal); m.castShadow = m.receiveShadow = true; studio.scene.add(m); return m; };
  const front = add(new RoundedBoxGeometry(W + 0.05, COVER, H + 0.05, 3, 0.008));
  const back = add(new RoundedBoxGeometry(W + 0.05, COVER, H + 0.05, 3, 0.008).translate(0, TABLE + COVER / 2, 0));

  // two steel plates come up beside the pile and knock it straight
  const plate = new RoundedBoxGeometry(0.02, 0.3, 0.42, 3, 0.008).translate(0, 0.15, 0), knock = [-1, 1].map(() => add(plate));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), half = new THREE.Quaternion(0, 0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3();
  return {
    mesh, back, front, knock,
    /** Leaf k at x, z, turned by a; there is only one when it has landed. over: turned to the left. */
    leaf(k, x, y, z, a, thick, over = false) { q.setFromAxisAngle(Y, a); if (over) q.multiply(half); mesh.setMatrixAt(k, m.compose(v.set(x, y - thick / 2, z), q, one.set(thick > 0 ? 1 : 0, thick, thick > 0 ? 1 : 0))); },
    done() { mesh.instanceMatrix.needsUpdate = true; },
    /** up: 0 sunk in the plinth, 1 beside the pile. gap: how far the plates stand from the paper. */
    plates(up, gap) { knock.forEach((p, i) => { p.visible = up > 0.01; p.position.set((i ? 1 : -1) * (W / 2 + 0.035 + 0.01 + gap), TABLE - 0.31 + 0.31 * up, 0); }); },
    dispose() { number.dispose(); },
  };
}
