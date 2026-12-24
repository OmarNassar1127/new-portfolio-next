// Paper. Every sheet is a thin grid that the graphics chip rolls round a cylinder (paper can bend, it cannot stretch) and
// lets flutter at its free edge. It carries a page of the atlas, throws and takes shade, and lets some light through.
import * as THREE from 'three';
import {COLS, FILM, ROWS, drawAtlas} from './pages.js';
import {H, W} from './model.js';

const BEND = `
  attribute vec4 iBend; // how much, in which direction, flutter, phase
  attribute vec4 iPage; // front, back, right or wrong, line of the number
  varying vec2 vPage; varying vec4 vKind; varying float vHigh;
  void bend(vec3 p, out vec3 at, out vec3 n) {
    vec2 d = vec2(cos(iBend.y), sin(iBend.y)); float u = dot(p.xy, d), k = iBend.x, a = k * u;
    float s = abs(k) < .01 ? u : sin(a) / k, c = abs(k) < .01 ? 0. : (1. - cos(a)) / k;
    float free = u / .4, w = 9. * u - iBend.w, wave = iBend.z * free * sin(w);
    at = vec3(p.xy + d * (s - u), c + wave);
    n = normalize(vec3(-d * (sin(a) + iBend.z * (free * 9. * cos(w) + 2.5 * sin(w))), cos(a)));
  }`;

/** number: the picture of the number, one line of it per sheet. */
export function createPaper(studio, n, {coarse, lang, number, scan, keep, sign, signed}) {
  const geo = new THREE.PlaneGeometry(W, H, 4, coarse ? 8 : 12);
  const bend = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), page = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('iBend', bend); geo.setAttribute('iPage', page);
  const atlas = new THREE.CanvasTexture(drawAtlas(coarse ? 384 : 512, lang));
  atlas.colorSpace = THREE.NoColorSpace; atlas.anisotropy = 8;
  const uniforms = {atlas: {value: atlas}, number: {value: number}, scanY: scan, paperTone: {value: new THREE.Color()}, glowThrough: {value: 0.3}, keep, sign: {value: sign}, signed, airy: {value: 0}};

  const mat = studio.misty(new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.86, side: THREE.DoubleSide, clearcoat: 0, envMapIntensity: 0.9, specularIntensity: 0.35}));
  const misty = mat.onBeforeCompile;
  mat.onBeforeCompile = (s) => {
    misty(s);
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${BEND}`)
      .replace('#include <beginnormal_vertex>', 'vec3 bentAt, objectNormal; bend(position, bentAt, objectNormal); vPage = uv; vKind = iPage;')
      .replace('#include <begin_vertex>', 'vec3 transformed = bentAt;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvHigh = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).y;')
      // the lit side of a sheet is not always its front: look for shade from the side the sun is on
      .replace('#include <shadowmap_vertex>', 'if (dot(inverseTransformDirection(transformedNormal, viewMatrix), vec3(-.475, .823, .311)) < 0.) transformedNormal = -transformedNormal;\n#include <shadowmap_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D atlas, number, sign; uniform float scanY, glowThrough, keep, signed, airy; uniform vec3 paperTone; varying vec2 vPage; varying vec4 vKind; varying float vHigh;
        const vec3 HOT = vec3(.888, .089, .010);
        vec2 cell(float c, vec2 uv) { vec2 dx = dFdx(uv), dy = dFdy(uv); uv = clamp(uv, .004, .996); vec2 k = 1. / vec2(${COLS}., ${ROWS}.); return textureGrad(atlas, (vec2(mod(c, ${COLS}.), ${ROWS - 1}. - floor(c / ${COLS}.)) + uv) * k, dx * k, dy * k).rg; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        bool front = gl_FrontFacing, last = vKind.x > 30., film = vKind.x > ${FILM}. - .5 && !last;
        vec2 ink = front || film ? cell(last ? 15. : vKind.x, vPage) : cell(vKind.y, vec2(1. - vPage.x, vPage.y));
        if (last && front) { vec3 c = texture2D(sign, vPage).rgb; ink = vec2(max(c.r, smoothstep(.3, .6, c.g) * step(c.b, signed) * step(.001, signed)), 0.); }
        float read = 1. - smoothstep(-.012, .0, vHigh - scanY);
        if (film) { diffuseColor.rgb = mix(vec3(.012, .013, .016), vec3(.82, .85, .9), ink.r * ink.r); }
        else {
          if (!front && !last) ink.r = max(ink.r, .05 * cell(vKind.x, vPage).r);
          float marked = ink.g * read * vKind.z * keep;
          diffuseColor.rgb = paperTone * mix(vec3(1.), vec3(.02), ink.r * .93);
          diffuseColor.rgb = mix(diffuseColor.rgb, HOT * mix(1., .1, ink.r), marked);
          // its own line of the number, printed along the bottom edge
          float edge = 1. - smoothstep(.026, .03, vPage.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, HOT, edge * read * vKind.z * keep * step(.5, texture2D(number, vec2(front ? vPage.x : vPage.x, vKind.w)).r));
        }
        float laser = exp(-pow((vHigh - scanY) / .011, 2.)), near = exp(-pow((vHigh - scanY) / .09, 2.));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (film) roughnessFactor = .24;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directDiffuse *= 1.45 * vec3(1.03, 1., .95); reflectedLight.indirectDiffuse *= .8 * vec3(.97, 1., 1.04); // warm sun, cool shade
        // light that comes through from the other side
        if (!film) reflectedLight.directDiffuse += directionalLights[0].color * max(0., -dot(normal, directionalLights[0].direction)) * BRDF_Lambert(diffuseColor.rgb) * glowThrough;`)
      .replace('#include <opaque_fragment>', `outgoingLight = 1. - exp(-1.6 * outgoingLight); // paper never burns out: the bends stay visible
        if (!film) {
          // on the light site the shade on paper is soft and pale, and white is white; colour and ink keep their strength
          float lit = clamp(max(outgoingLight.r, outgoingLight.b) / max(max(diffuseColor.r, diffuseColor.b), .06), .12, 1.);
          outgoingLight *= mix(1., pow(lit, -airy), 1. - .6 * ink.r) * (1. - .55 * ink.r);
          vec2 rim = min(vPage, 1. - vPage) * vec2(${W}, ${H}); outgoingLight *= 1. - .3 * step(.001, airy) * (1. - smoothstep(.0012, .0042, min(rim.x, rim.y))); // a fine edge, so white paper stands out on white air
        }
        outgoingLight = mix(outgoingLight, outgoingLight * vec3(1., .5, .28) + vec3(.16, .03, .0), near * .8);
        outgoingLight = mix(outgoingLight, vec3(1., .13, .012), clamp(laser * 1.3, 0., 1.));
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'paper';
  const mesh = studio.many(geo, mat, n);
  const depth = new THREE.MeshDepthMaterial({side: THREE.DoubleSide});
  depth.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${BEND}`).replace('#include <begin_vertex>', 'vec3 bentAt, bentN; bend(position, bentAt, bentN); vec3 transformed = bentAt;'); };
  mesh.customDepthMaterial = depth;
  studio.onLook((look) => { uniforms.paperTone.value.set(look.dark ? '#d2d0c8' : '#ffffff'); uniforms.glowThrough.value = look.dark ? 0.3 : 0.45; uniforms.airy.value = look.dark ? 0 : 0.55; });

  const q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), m = new THREE.Matrix4();
  const poses = new Float32Array(n * 11), pages = new Float32Array(n * 4), far = new Float32Array(n), order = [];
  return {
    mesh,
    page(i, front, back, right, row) { pages.set([front, back, right, row], i * 4); },
    /** pose: see storm() in model.js. */
    set(i, o, seen = true) { poses.set(o, i * 11); if (seen) order.push(i); },
    /** Sends all sheets to the graphics chip, the nearest first: what they hide is never painted. */
    done(eye) {
      for (const i of order) { const j = i * 11; far[i] = (poses[j] - eye.x) ** 2 + (poses[j + 1] - eye.y) ** 2 + (poses[j + 2] - eye.z) ** 2; }
      order.sort((a, b) => far[a] - far[b]);
      order.forEach((i, k) => {
        const j = i * 11, l = i * 4;
        mesh.setMatrixAt(k, m.compose(v.set(poses[j], poses[j + 1], poses[j + 2]), q.fromArray(poses, j + 3), one));
        bend.setXYZW(k, poses[j + 7], poses[j + 8], poses[j + 9], poses[j + 10]);
        page.setXYZW(k, pages[l], pages[l + 1], pages[l + 2], pages[l + 3]);
      });
      mesh.count = order.length;
      order.length = 0;
      mesh.instanceMatrix.needsUpdate = bend.needsUpdate = page.needsUpdate = true;
    },
    dispose() { atlas.dispose(); depth.dispose(); },
  };
}
