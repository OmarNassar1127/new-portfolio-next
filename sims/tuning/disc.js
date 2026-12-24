// The disc with the instructions, engraved in circles: the part that aims. The old lines are planed off, and every
// mistake that hits the disc writes its share of a new line, hot at first. All words are the recorded ones.
import * as THREE from 'three';
import {T} from './film.js';
import {HITS, OLD_RULES, RULES} from './model.js';
import {ring, turn} from './shapes.js';
import {clamp, mix, smooth} from '../shared-cards/util.js';

export const DISC = 0.86, WRITE = 0.75; // its radius, and the seconds one mistake writes
const RINGS = [0.755, 0.615, 0.475], SIZE = [0.104, 0.1, 0.092], PX = 2048, FACE = 0.252;

/**
 * Letters a line on a circle around the middle of the canvas, over the top or (low) under the bottom, always from left to
 * right. paint(x) gives the colour at x, 0 to 1 along the line. Returns {long, at(x)}: its length and the place of x, in
 * radians, clockwise from the top.
 */
function letter(g, line, unit, paint) {
  const r = RINGS[line.ring] * unit, size = (line.size ?? SIZE[line.ring]) * unit, chars = [...line.text], side = line.low ? -1 : 1;
  g.font = `680 ${size}px "Mona Sans"`;
  const ends = chars.map((_, i) => g.measureText(chars.slice(0, i + 1).join('')).width + i * size * 0.02), total = ends.at(-1), reach = line.low ? r + size * 0.36 : r - size * 0.36; // the letters stand on their own base line
  const at = (x) => (line.low ? Math.PI : 0) + (side * (x - 0.5) * total) / reach;
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  chars.forEach((c, i) => { const x = (i ? ends[i - 1] : 0) / total, mid = (x + ends[i] / total) / 2; g.save(); g.rotate(at(mid)); g.translate(0, -reach); if (line.low) g.rotate(Math.PI); g.fillStyle = paint(mid); g.fillText(c, 0, 0); g.restore(); });
  return {long: total / reach, at};
}

export function createDisc(studio, coarse) {
  const px = coarse ? 1536 : PX, unit = px / 2 / DISC, canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  const g = canvas.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, px, px); g.translate(px / 2, px / 2);
  g.globalCompositeOperation = 'lighter'; // red: the old lines; green: the new ones; blue: when they are written
  OLD_RULES.forEach((line) => letter(g, line, unit, () => '#f00'));
  const span = T.hits + WRITE - T.hit, code = (time) => Math.round(clamp((time - T.hit) / span) * 255);
  RULES.forEach((rule, j) => {
    const hits = HITS.filter((h) => h.rule === j), {long, at} = letter(g, rule, unit, (x) => { const h = hits.findLast((q) => x >= q.part - 1e-6) ?? hits[0]; return `rgb(0,255,${code(h.at + ((x - h.part) / h.size) * WRITE)})`; });
    for (const h of hits) { h.angle = at(h.part); h.r = RINGS[rule.ring]; } // a mistake hits where its share of the line begins
    // a fine line closes the circle on both sides
    if (rule.low) return;
    const under = RULES.find((q) => q.ring === rule.ring && q.low), half = letter(document.createElement('canvas').getContext('2d'), under, unit, () => '#000').long / 2, r = RINGS[rule.ring] * unit;
    g.lineWidth = 0.006 * unit; g.strokeStyle = `rgb(0,150,${Math.round(code(T.hits + 0.3) * 0.588)})`;
    for (const s of [1, -1]) { const a = long / 2 + 0.09, b = Math.PI - half - 0.09; if (b < a + 0.04) continue; g.beginPath(); g.arc(0, 0, r, -Math.PI / 2 + s * a, -Math.PI / 2 + s * b, s < 0); g.stroke(); }
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = coarse ? 4 : 8;

  const uniforms = {words: {value: tex}, wipe: {value: 0}, now: {value: 0}, swap: {value: 0}, sinceHit: {value: HITS.map(() => new THREE.Vector4(0, 0, 0, 9))}, ink: {value: new THREE.Color('#1b1a18')}};
  const steel = studio.misty(new THREE.MeshPhysicalMaterial({color: '#e4e2dc', metalness: 0.82, roughness: 0.36, anisotropy: 0.85})), base = steel.onBeforeCompile;
  steel.onBeforeCompile = (s, r) => {
    base(s, r);
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlat = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vFlat; uniform sampler2D words; uniform float wipe, now, swap; uniform vec4 sinceHit[${HITS.length}]; uniform vec3 ink;
      float gOld, gNew, gHeat;
      vec2 cut(vec2 uv){ vec3 w = texture2D(words, uv).rgb; float r = length(uv - .5) * 2.; return vec2(w.r * max(swap, smoothstep(wipe + .012, wipe - .012, r)), (1. - swap) * w.g * smoothstep(0., .02, now - w.b / max(w.g, .02))); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 uv = vFlat.xy / ${(2 * DISC).toFixed(3)} + .5; float face = smoothstep(${(FACE - 0.004).toFixed(3)}, ${FACE.toFixed(3)}, vFlat.z), rad = length(vFlat.xy);
        vec2 here = cut(uv) * face; gOld = here.x; gNew = here.y;
        vec3 w = texture2D(words, uv).rgb; gHeat = gNew * smoothstep(.34, 0., now - w.b / max(w.g, .02)) * step(now, 1.2);
        // turned grooves, as fine as on a record
        diffuseColor.rgb *= 1. - face * (.05 + .05 * sin(rad * 420.)) * (1. - .7 * smoothstep(.5, 4., fwidth(rad * 420.)));
        // light on the far lip of every letter, shade on the near one
        vec2 o = normalize(uv - .5 + 1e-5) * .0011; float lip = dot(cut(uv + o) - cut(uv - o), vec2(1.)) * face;
        diffuseColor.rgb = mix(diffuseColor.rgb, ink, gOld * .92); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.74, .085, .003), gNew);
        diffuseColor.rgb *= 1. - .35 * lip;`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - max(gOld, gNew);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += gNew * vec3(.16, .018, 0.) + gHeat * vec3(1.6, .62, .16);
        if (wipe < 1.05 && wipe > .13) { float e = rad / ${DISC.toFixed(3)} - wipe; totalEmissiveRadiance += vec3(1.5, .45, .08) * face * smoothstep(.0, .012, e) * exp(-max(e, 0.) * 26.); } // the edge that planes the old lines off
        for (int i = 0; i < ${HITS.length}; i++) { vec4 h = sinceHit[i]; if (h.w < 0. || h.w > .9) continue; float d = distance(vFlat.xy, h.xy); totalEmissiveRadiance += vec3(1., .26, .04) * (exp(-d * d / .006) * exp(-h.w * 5.) * 1.6 + smoothstep(.03, 0., abs(d - h.w * .75)) * exp(-h.w * 6.) * .55) * face; }`);
  };
  steel.customProgramCacheKey = () => 'tuning-disc';
  studio.onLook((look) => { steel.envMapIntensity = look.dark ? 3.1 : 1.5; });
  const group = new THREE.Group();
  const body = new THREE.Mesh(turn([[DISC - 0.012, 0.205], [DISC, 0.217], [DISC, 0.24], [DISC - 0.012, FACE], [0.18, FACE], [0.172, 0.244], [0.172, 0.205], [DISC - 0.012, 0.205]], 160), steel);
  body.castShadow = body.receiveShadow = true;
  group.add(body);
  return {
    group, face: FACE,
    /** Where a mistake hits, in the frame of the disc. */
    spot: (h) => [h.r * Math.sin(h.angle), h.r * Math.cos(h.angle), FACE + 0.02],
    pose(t) {
      uniforms.swap.value = smooth(T.home + 0.1, T.home + 0.6, t); // the loop starts again with the old lines
      uniforms.wipe.value = mix(1.1, 0.1, smooth(T.hit - 0.62, T.hit - 0.02, t));
      uniforms.now.value = t < T.hit ? -1 : (t - T.hit) / span;
      HITS.forEach((h, i) => { const [x, y] = this.spot(h); uniforms.sinceHit.value[i].set(x, y, 0, t - h.at); });
    },
    dispose() { tex.dispose(); },
  };
}
