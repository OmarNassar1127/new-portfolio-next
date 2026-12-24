// A ball that unfolds into a message, and back. One mesh: the sum of a flat rounded rectangle and a small sphere, so it
// goes from one shape to the other without a cut. The words lie on its face as a picture of their own.
import * as THREE from 'three';
import {BALL} from './machine.js';
import {clamp, mix, smooth} from '../shared-cards/util.js';

const box = new THREE.BoxGeometry(2, 2, 2, 15, 15, 15), P = box.attributes.position;
// for each corner of the net: on which side it is, where it looks, and where it looks in the plane of the face
const NET = Array.from({length: P.count}, (_, i) => { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), l = Math.hypot(x, y, z), f = Math.hypot(x, y); return [Math.sign(x), Math.sign(y), x / l, y / l, z / l, x / f, y / f, Math.sign(z)]; });
const EDGE = 0.03, CORNER = 0.075; // half the thickness, and the round corners

export function createSlab(studio, mat) {
  const geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(P.count * 3), 3), nor = new THREE.BufferAttribute(new Float32Array(P.count * 3), 3);
  geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setIndex(box.index.clone());
  const group = new THREE.Group(), body = new THREE.Mesh(geo, mat), canvas = document.createElement('canvas');
  body.castShadow = body.receiveShadow = true; body.frustumCulled = false;
  let tex = null, size = [1, 1], was = '';
  const words = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, toneMapped: false, fog: false}));
  group.add(body, words);
  group.visible = false;
  studio.scene.add(group);
  return {
    group, get size() { return size; },
    /** paint(g) draws the words; w, h: the size in the world; px: pixels per world unit. */
    write(w, h, px, paint) {
      size = [w, h];
      canvas.width = Math.round(w * px); canvas.height = Math.round(h * px);
      const g = canvas.getContext('2d');
      g.clearRect(0, 0, canvas.width, canvas.height);
      paint(g);
      tex?.dispose();
      tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
      words.material.map = tex; words.material.needsUpdate = true;
      was = '';
    },
    /** k: 0 a ball, 1 a message. */
    shape(k) {
      group.visible = true;
      const key = k.toFixed(4);
      if (key === was) return;
      was = key;
      const u = Math.max(0, k), x = Math.max(0, size[0] / 2 - CORNER) * u, y = Math.max(0, size[1] / 2 - CORNER) * u, r = mix(BALL, EDGE, clamp(k)), c = (CORNER - EDGE) * clamp(k), flat = clamp(k * 1.4);
      NET.forEach(([sx, sy, nx, ny, nz, fx, fy], i) => {
        pos.setXYZ(i, sx * x + fx * c + nx * r, sy * y + fy * c + ny * r, nz * r);
        const s = Math.abs(nz) > 0.6 ? 1 - flat * smooth(0.6, 0.8, Math.abs(nz)) : 1, l = Math.hypot(nx * s, ny * s, nz); // a flat face shades flat
        nor.setXYZ(i, (nx * s) / l, (ny * s) / l, nz / l);
      });
      pos.needsUpdate = nor.needsUpdate = true;
      words.position.z = r + 0.0015;
      words.scale.set(size[0] * Math.max(u, 0.001), size[1] * Math.max(u, 0.001), 1);
      words.material.opacity = smooth(0.5, 0.9, k);
      words.visible = k > 0.5;
    },
    hide() { group.visible = false; },
    dispose() { tex?.dispose(); },
  };
}

/** Breaks a text into lines of at most `wide` pixels. mark: a part of the text that gets its own colour and `font`. Returns lines of [word, marked, x]. */
export function wrap(g, text, wide, mark = '', font = g.font) {
  const from = mark ? text.indexOf(mark) : -1, to = from + mark.length, lines = [];
  let line = [], x = 0, at = 0;
  const gap = g.measureText(' ').width, plain = g.font;
  for (const word of text.split(/(\s+)/)) {
    if (!word.trim()) { if (word.includes('\n\n') && line.length) { lines.push(line); line = []; x = 0; } at += word.length; continue; }
    const marked = from >= 0 && at >= from && at < to;
    g.font = marked ? font : plain;
    const w = g.measureText(word).width;
    if (x && x + w > wide) { lines.push(line); line = []; x = 0; }
    line.push([word, marked, x]); x += w + gap; at += word.length;
  }
  if (line.length) lines.push(line);
  g.font = plain;
  return lines;
}
