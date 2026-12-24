// The sea: thousands of steel beads on pins. A voice runs through it as a wave: every bead rises with the loudness of the
// sentence at the moment the sound reaches it. Behind the wave the answer stays standing in beads. All of it is worked out
// on the graphics chip from a few numbers, so the sea costs no script time. seaAt() is the same sum for things that float.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {SAMPLES, SPEECH, TALK, clamp, ripple, speech} from './model.js';

export const SOUND = 2.3; // how fast a voice runs through the beads, units per second
const WAVES = 8, WORDS = 4, ROWS = TALK.length + 2;
export const RIPPLE = TALK.length, SHOUT = TALK.length + 1; // rows of the voices picture: the bell, and one short word
export const voices = TALK.map((q, i) => speech(q.say, 31 + i));
const rows = [...voices.map((v) => v.wave), ripple(), speech('Yes, hello', 5).wave];

/** The sum both the beads and the mirror of the bell do. wave: since, row, height, colour (1 orange, -1 pale as the moon). word: since, since it was wiped, height, colour. */
export const SEA = `
  uniform sampler2D voices; uniform sampler2D word0, word1, word2, word3; uniform vec4 wave[${WAVES}], word[${WORDS}], dents[5]; uniform float seaR, now, swell, desk;
  float loud(float s, float row){ return texture2D(voices, vec2(clamp(s / ${SPEECH.toFixed(1)}, 0., 1.), (row + .5) / ${ROWS}.)).r; }
  float written(int i, vec2 p){ vec2 uv = p / (2. * seaR) + .5; uv.y = 1. - uv.y; return i == 0 ? texture2D(word0, uv).r : i == 1 ? texture2D(word1, uv).r : i == 2 ? texture2D(word2, uv).r : texture2D(word3, uv).r; }
  // x: height, y: how orange, z: the height of the letters alone
  vec3 seaAt(vec2 p){
    float r = distance(p, vec2(0., desk)), h = 0., hot = 0., letters = 0.;
    for (int i = 0; i < ${WAVES}; i++) { vec4 w = wave[i]; float s = w.x - r / ${SOUND.toFixed(2)}; if (w.z > 0. && s > 0. && s < ${SPEECH.toFixed(1)}) { float e = loud(s, w.y); h += e * w.z * (1. - .3 * r / (seaR - desk)); hot = max(hot, w.w * smoothstep(.12, .5, e)); } }
    float calm = 1.;
    for (int i = 0; i < ${WORDS}; i++) { vec4 w = word[i]; float s = w.x - r / ${SOUND.toFixed(2)}, b = w.y - r / ${SOUND.toFixed(2)}; if (w.z > 0. && s > 0. && b < .3) { float a = smoothstep(.36, .62, written(i, p)); float k = (1. - exp(-9. * s) * cos(13. * s)) * (1. - smoothstep(0., .28, b)); letters += a * k * w.z; hot = mix(hot, w.w, a * clamp(k, 0., 1.)); calm = min(calm, 1. - .5 * a * k); } }
    h = h * calm + letters;
    h += swell * (sin(p.x * 2.1 + now * 1.1) * sin(p.y * 1.7 - now * .8) + .6 * sin((p.x + p.y) * 3.3 - now * 1.7)) * (1. - clamp(letters * 6., 0., 1.));
    for (int i = 0; i < 5; i++) { vec4 d = dents[i]; vec2 q = p - d.xy; h -= d.z * exp(-dot(q, q) / (d.w * d.w)); }
    return vec3(max(h, -.02), hot, letters);
  }`;

export function createSea(place, P) {
  const {scene, coarse} = place, at = [], row = P.gap * 0.866, n = Math.ceil(P.sea / row);
  for (let j = n; j >= -n; j--) for (let i = -n; i <= n; i++) { const x = (i + (j & 1) * 0.5) * P.gap, z = j * row, r = Math.hypot(x, z); if (r < P.sea - 0.03) at.push([x, z]); }
  const size = P.gap * 0.455; // the list runs from the front to the back, so what is hidden costs nothing

  const data = new Float32Array(SAMPLES * ROWS);
  rows.forEach((r, i) => data.set(r, i * SAMPLES));
  const half = new Uint16Array(data.length);
  data.forEach((v, i) => { half[i] = THREE.DataUtils.toHalfFloat(v); });
  const voicePicture = new THREE.DataTexture(half, SAMPLES, ROWS, THREE.RedFormat, THREE.HalfFloatType);
  voicePicture.minFilter = voicePicture.magFilter = THREE.LinearFilter;
  voicePicture.needsUpdate = true;

  // the words, drawn once as pictures of the whole sea; a bead looks up whether a letter stands on it
  const pictures = Array.from({length: WORDS}, () => {
    const c = document.createElement('canvas');
    c.width = c.height = coarse ? 384 : 512;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.flipY = true;
    return {canvas: c, tex: t, text: null};
  });
  function write(slot, text) {
    const p = pictures[slot];
    if (p.text === text) return;
    p.text = text;
    const g = p.canvas.getContext('2d'), s = p.canvas.width, u = s / (2 * P.sea); // u: points per unit
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
    // as big as fits: the two front corners of the word stay inside the round sea. Letters on the ground are stretched, like words on a road
    g.font = '800 100px "Mona Sans"';
    const m = g.measureText(text).width / 71, stretch = P.narrow ? 1.35 : 1.5, top = P.desk + P.bell * 1.3, most = P.sea * 0.44; // m: width of the word for letters 1 high
    let cap = most;
    while (Math.hypot((cap * m) / 2, top + cap * stretch) > P.sea * 0.95) cap *= 0.99;
    const k = (cap * u) / 71, mid = top + (cap * stretch) / 2;
    g.translate(s / 2, s / 2 + mid * u);
    g.scale(k, k * stretch);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillText(text, 0, 71 / 2);
    p.tex.needsUpdate = true;
  }

  const uniforms = {
    voices: {value: voicePicture}, word0: {value: pictures[0].tex}, word1: {value: pictures[1].tex}, word2: {value: pictures[2].tex}, word3: {value: pictures[3].tex},
    wave: {value: Array.from({length: WAVES}, () => new THREE.Vector4())}, word: {value: Array.from({length: WORDS}, () => new THREE.Vector4())},
    dents: {value: Array.from({length: 5}, () => new THREE.Vector4(0, 0, 0, 1))}, seaR: {value: P.sea}, desk: {value: P.desk}, now: {value: 0}, swell: {value: 0.006}, glow: {value: 0},
  };

  // a bead: the ball is moved by the wave, the pin under it gets longer
  const pin = (sides, rings, rod) => {
    const ball = new THREE.SphereGeometry(size, sides, rings, 0, Math.PI * 2, 0, Math.PI * 0.8), stick = new THREE.CylinderGeometry(size * 0.42, size * 0.42, 1, rod, 1, true);
    ball.translate(0, size, 0); stick.translate(0, -0.5 + size * 0.6, 0);
    const g = mergeGeometries([ball, stick]), y = g.attributes.position, lift = new Float32Array(y.count);
    for (let i = 0; i < y.count; i++) { lift[i] = y.getY(i) < -0.2 ? 0 : 1; if (!lift[i]) y.setY(i, 0); }
    g.setAttribute('lift', new THREE.BufferAttribute(lift, 1));
    return g;
  };
  const vertex = `attribute float lift; varying vec3 vSea; varying float vTop; ${SEA}`;
  const body = `vec2 seaP = instanceMatrix[3].xz; vSea = seaAt(seaP); vTop = position.y / ${(2 * size).toFixed(4)} * lift; transformed.y += vSea.x * lift;`;
  const mat = place.misty(new THREE.MeshStandardMaterial({roughness: 0.24, metalness: 0.6, envMapIntensity: 1.5}), {
    key: 'sea', vertex, body, taps: 6, // beads are too small to show the grain of a rough shade
    fragment: 'varying vec3 vSea; varying float vTop; uniform float glow; uniform vec3 lamp, lampColor;',
    color: `float dark = mix(.22, 1., smoothstep(-.05, .75, vTop)); // between the beads it is dark
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.89, .083, .006), clamp(vSea.y, 0., 1.)) * dark;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .68, .8) * dark, clamp(-vSea.y, 0., 1.));`,
    glow: `totalEmissiveRadiance += vec3(1., .16, .02) * clamp(vSea.y, 0., 1.) * glow * mix(.22, 1., vTop) * min(1., mix(.4, 1., smoothstep(0., .3, vSea.x)) + vSea.z * 7.) + vec3(.34, .43, .66) * clamp(-vSea.y, 0., 1.) * mix(.25, 1., vTop);
      { // the low sun and the moon lay a path of light over the beads, as over water
        vec3 eye = normalize(vec3(vFloor.x, 0., vFloor.y) - cameraPosition), back = reflect(eye, vec3(0., 1., 0.));
        totalEmissiveRadiance += lampColor * pow(max(dot(back, lamp), 0.), 26.) * smoothstep(.62, 1., vTop) * .55 * (1. - min(1., abs(vSea.y))); }`,
  }, {...uniforms, lamp: place.air.lamp, lampColor: place.air.lampColor});
  const beads = place.many(pin(coarse ? 8 : 10, coarse ? 5 : 6, 4), mat, at.length, {cast: false});
  // the shade is drawn from a simpler bead
  const ghost = place.many(pin(6, 4, 3), new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}), at.length, {take: false});
  const deep = new THREE.MeshDepthMaterial();
  deep.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${vertex}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${body}`);
  };
  ghost.customDepthMaterial = deep;
  ghost.onBeforeRender = () => { ghost.count = 0; }; // only in the shade, never in the picture itself
  ghost.onAfterRender = () => { ghost.count = at.length; };
  const m = new THREE.Matrix4();
  at.forEach(([x, z], i) => { m.makeTranslation(x, 0, z); beads.setMatrixAt(i, m); ghost.setMatrixAt(i, m); });

  // the tray under it: a dark bed with a steel rim
  const bed = new THREE.Mesh(new THREE.CircleGeometry(P.sea, 96), place.misty(new THREE.MeshStandardMaterial({color: '#0b0b0a', roughness: 0.9}), {key: 'bed'}));
  bed.rotation.x = -Math.PI / 2; bed.position.y = 0.004; bed.receiveShadow = true;
  const w = P.sea * 0.022, h = 0.052, rimShape = [[0, 0], [0, h * 0.7], [w * 0.25, h], [w * 0.75, h], [w, h * 0.7], [w, 0]].map(([x, y]) => new THREE.Vector2(P.sea - 0.02 + x, y)).reverse(); // from the outside in, so it faces out
  const rim = new THREE.Mesh(new THREE.LatheGeometry(rimShape, 160), place.misty(new THREE.MeshStandardMaterial({color: '#8d8c88', roughness: 0.24, metalness: 0.95}), {key: 'rim'}));
  rim.castShadow = rim.receiveShadow = true;
  scene.add(bed, rim);

  /** The height of the sea at a place, for what floats on it (without the letters). */
  function heightAt(x, z) {
    const r = Math.hypot(x, z - P.desk);
    let y = 0;
    for (const v of uniforms.wave.value) { const s = v.x - r / SOUND; if (v.z > 0 && s > 0 && s < SPEECH) y += rows[Math.round(v.y)][Math.floor(clamp(s / SPEECH) * (SAMPLES - 1))] * v.z * (1 - (0.3 * r) / (P.sea - P.desk)); }
    return y;
  }
  return {
    uniforms, write, heightAt, count: at.length, bed, rim,
    /** list: [since, row, height, colour] of every voice that runs now; words: [slot, since, since wiped, height, colour]. */
    set(list, words, time, glow) {
      uniforms.wave.value.forEach((v, i) => { const q = list[i]; if (q) v.set(...q); else v.set(-1, 0, 0, 0); });
      uniforms.word.value.forEach((v) => v.set(-1, -9, 0, 0));
      for (const [slot, ...q] of words) uniforms.word.value[slot].set(...q);
      uniforms.now.value = time; uniforms.glow.value = glow;
      mat.color.copy(place.look.ball);
    },
    /** What presses the beads down: [x, z, how deep, how wide]. */
    press(list) { uniforms.dents.value.forEach((v, i) => { const d = list[i]; if (d) v.set(...d); else v.set(0, 0, 0, 1); }); },
    dispose() { voicePicture.dispose(); pictures.forEach((p) => p.tex.dispose()); },
  };
}
