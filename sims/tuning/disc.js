// The disc with the instructions, engraved in circles: the part that aims. The old lines are planed off, and every
// mistake that hits the disc writes its share of a new line, hot at first. All words are the recorded ones.
import * as THREE from 'three';
import {T} from './film.js';
import {HITS, OLD_LINES, RULES} from './model.js';
import {ring, turn} from './shapes.js';
import {clamp, mix, smooth} from '../shared-cards/util.js';

export const DISC = 0.86, WRITE = 0.75; // its radius, and the seconds one mistake writes
const RINGS = [0.775, 0.665, 0.555, 0.445, 0.335], SIZE = 0.078, OLD = [[0.765, 0.092], [0.625, 0.092], [0.485, 0.092]], PX = 2048, FACE = 0.252;

/** Writes text on a circle, clockwise from angle `from`. paint(x) gives the colour at x, 0 to 1 along the text. Returns its length in radians. */
function around(g, text, r, size, from, paint, gap = 0) {
  g.font = `620 ${size}px "Mona Sans"`;
  const chars = [...text], wide = chars.map((c, i) => g.measureText(chars.slice(0, i + 1).join('')).width - g.measureText(chars.slice(0, i).join('')).width + gap), total = wide.reduce((a, b) => a + b, 0);
  let x = 0;
  if (paint) chars.forEach((c, i) => {
    const a = from + (x + (wide[i] - gap) / 2) / r;
    g.save(); g.rotate(a); g.translate(0, -r); g.fillStyle = paint(x / total); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, 0, 0); g.restore();
    x += wide[i];
  });
  return total / r;
}

export function createDisc(studio, coarse) {
  const px = coarse ? 1536 : PX, unit = px / 2 / DISC, canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  const g = canvas.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, px, px); g.translate(px / 2, px / 2);
  g.globalCompositeOperation = 'lighter'; // red: the old lines; green: the new ones; blue: when they are written
  OLD_LINES.forEach((line, i) => { const [r, s] = OLD[i], long = around(g, line, r * unit, s * unit, 0, null); around(g, line, r * unit, s * unit, -long / 2 + i * 0.2, () => '#f00'); });
  // where each mistake must hit: the start of its share of the line. hit.angle: clockwise from the top of the disc
  const starts = {}, span = T.hits + WRITE - T.hit;
  RULES.forEach((rule, j) => {
    const r = RINGS[rule.ring] * unit, mates = RULES.filter((q) => q.ring === rule.ring), k = mates.indexOf(rule), long = around(g, rule.text, r, SIZE * unit, 0, null);
    const from = mates.length > 1 ? (k * 2 * Math.PI) / mates.length - long / 2 : -long / 2 + rule.ring * 0.9;
    starts[j] = {from, long, r: RINGS[rule.ring]};
    around(g, rule.text, r, SIZE * unit, from, (x) => { const h = HITS.find((q) => q.rule === j && x >= q.part - 1e-6 && x < q.part + q.size + 1e-6), at = (h.at - T.hit + ((x - h.part) / h.size) * WRITE) / span; return `rgb(0,255,${Math.round(clamp(at) * 255)})`; });
    // a fine line fills the rest of the circle
    g.beginPath(); g.lineWidth = 0.005 * unit;
    const a = from + long + 0.06, b = mates.length > 1 ? from + Math.PI - 0.06 : from + 2 * Math.PI - 0.06, end = Math.max(...HITS.filter((h) => h.rule === j).map((h) => h.at)) - T.hit + WRITE;
    if (b > a) { g.strokeStyle = `rgb(0,150,${Math.round(clamp(end / span) * 150)})`; g.arc(0, 0, r, a - Math.PI / 2, b - Math.PI / 2); g.stroke(); }
  });
  for (const h of HITS) { const s = starts[h.rule]; h.angle = s.from + s.long * h.part; h.r = s.r; }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = coarse ? 4 : 8;

  const uniforms = {words: {value: tex}, wipe: {value: 0}, now: {value: 0}, sinceHit: {value: HITS.map(() => new THREE.Vector4(0, 0, 0, 9))}, ink: {value: new THREE.Color('#1b1a18')}};
  const steel = studio.misty(new THREE.MeshPhysicalMaterial({color: '#e4e2dc', metalness: 0.82, roughness: 0.36, anisotropy: 0.85})), base = steel.onBeforeCompile;
  steel.onBeforeCompile = (s, r) => {
    base(s, r);
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlat = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vFlat; uniform sampler2D words; uniform float wipe, now; uniform vec4 sinceHit[${HITS.length}]; uniform vec3 ink;
      float gOld, gNew, gHeat;
      vec2 cut(vec2 uv){ vec3 w = texture2D(words, uv).rgb; float r = length(uv - .5) * 2.; return vec2(w.r * smoothstep(wipe + .012, wipe - .012, r), w.g * step(w.b / max(w.g, .02), now)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 uv = vFlat.xy / ${(2 * DISC).toFixed(3)} + .5; float face = smoothstep(${(FACE - 0.004).toFixed(3)}, ${FACE.toFixed(3)}, vFlat.z), rad = length(vFlat.xy);
        vec2 here = cut(uv) * face; gOld = here.x; gNew = here.y;
        vec3 w = texture2D(words, uv).rgb; gHeat = gNew * smoothstep(.34, 0., now - w.b / max(w.g, .02)) * step(now, 1.2);
        // turned grooves, as fine as on a record
        diffuseColor.rgb *= 1. - face * (.05 + .05 * sin(rad * 420.)) * (1. - .7 * smoothstep(.5, 4., fwidth(rad * 420.)));
        // light on the far lip of every letter, shade on the near one
        vec2 o = normalize(uv - .5 + 1e-5) * .0011; float lip = dot(cut(uv + o) - cut(uv - o), vec2(1.)) * face;
        diffuseColor.rgb = mix(diffuseColor.rgb, ink, gOld * .92); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .115, .006), gNew);
        diffuseColor.rgb *= 1. - .35 * lip;`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - max(gOld, gNew);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += gNew * vec3(.16, .018, 0.) + gHeat * vec3(1.6, .62, .16);
        if (wipe < 1.05 && wipe > .13) { float e = rad / ${DISC.toFixed(3)} - wipe; totalEmissiveRadiance += vec3(1.5, .45, .08) * face * smoothstep(.0, .012, e) * exp(-max(e, 0.) * 26.); } // the edge that planes the old lines off
        for (int i = 0; i < ${HITS.length}; i++) { vec4 h = sinceHit[i]; if (h.w < 0. || h.w > .9) continue; float d = distance(vFlat.xy, h.xy); totalEmissiveRadiance += vec3(1., .26, .04) * (exp(-d * d / .006) * exp(-h.w * 5.) * 1.6 + smoothstep(.03, 0., abs(d - h.w * .75)) * exp(-h.w * 6.) * .55) * face; }`);
  };
  steel.customProgramCacheKey = () => 'tuning-disc';
  studio.onLook((look) => { steel.envMapIntensity = look.dark ? 2.2 : 1.5; });
  const group = new THREE.Group();
  const body = new THREE.Mesh(turn([[DISC - 0.012, 0.205], [DISC, 0.217], [DISC, 0.24], [DISC - 0.012, FACE], [0.18, FACE], [0.172, 0.244], [0.172, 0.205], [DISC - 0.012, 0.205]], 160), steel);
  body.castShadow = body.receiveShadow = true;
  group.add(body);
  return {
    group, face: FACE,
    /** Where a mistake hits, in the frame of the disc. */
    spot: (h) => [h.r * Math.sin(h.angle), h.r * Math.cos(h.angle), FACE + 0.02],
    pose(t) {
      uniforms.wipe.value = t > T.home + 0.3 ? 1.1 : mix(1.1, 0.1, smooth(T.hit - 0.62, T.hit - 0.02, t));
      uniforms.now.value = t < T.hit || t > T.home + 0.3 ? -1 : (t - T.hit) / span;
      HITS.forEach((h, i) => { const [x, y] = this.spot(h); uniforms.sinceHit.value[i].set(x, y, 0, t - h.at); });
    },
    dispose() { tex.dispose(); },
  };
}
