// The visitors: each question is a heavy porcelain speech bubble. It falls on the bell with its tail, hops into the beads
// and stands there like a buoy until it has its answer.
import * as THREE from 'three';
import {easeOut} from '../shared-cards/util.js';
import {clamp, mix, smooth, talkIn} from './model.js';

const TALL = 0.42, LINE = 0.215, TAIL = 0.17; // the body with one line, what a second line adds, and the tail under it that rings the bell
const DEEP = 0.15, EDGE = 0.028, PX = 460; // PX: points of the text picture per unit

function outline(w, tall) {
  const s = new THREE.Shape(), r = TALL * 0.42, x = w / 2 - EDGE, y0 = TAIL + EDGE, y1 = TAIL + tall - EDGE, q = r - EDGE;
  s.moveTo(0.012, EDGE); s.quadraticCurveTo(0.03, TAIL * 0.75, 0.115, y0); s.lineTo(x - q, y0); s.absarc(x - q, y0 + q, q, -Math.PI / 2, 0); s.lineTo(x, y1 - q); s.absarc(x - q, y1 - q, q, 0, Math.PI / 2);
  s.lineTo(-x + q, y1); s.absarc(-x + q, y1 - q, q, Math.PI / 2, Math.PI); s.lineTo(-x, y0 + q); s.absarc(-x + q, y0 + q, q, Math.PI, Math.PI * 1.5); s.lineTo(-0.1, y0); s.quadraticCurveTo(-0.03, TAIL * 0.7, -0.012, EDGE);
  return s;
}

/** A long question goes on two lines, as even as its words allow. */
function lines(text, most) {
  const words = text.split(' '), cut = (i) => [words.slice(0, i).join(' '), words.slice(i).join(' ')];
  if (text.length <= most || words.length < 2) return [text];
  return words.slice(1).map((_, i) => cut(i + 1)).reduce((a, c) => (Math.max(...c.map((l) => l.length)) < Math.max(...a.map((l) => l.length)) ? c : a));
}

/** The question, in the type of the site. A spoken one starts with the bars of its own voice. */
function writing(q, wave, most) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), size = 0.175 * PX, bars = q.voice ? 0.36 * PX : 0, rows = lines(q.ask, most), font = `650 ${size}px "Mona Sans"`;
  g.font = font;
  const wide = (Math.max(...rows.map((r) => g.measureText(r).width)) + bars) / PX + 0.36, tall = TALL + LINE * (rows.length - 1);
  c.width = Math.ceil(wide * PX); c.height = Math.ceil(tall * PX);
  g.font = font;
  g.fillStyle = '#fff'; g.textBaseline = 'middle';
  const x = 0.18 * PX, y = c.height / 2;
  if (q.voice) for (let i = 0; i < 6; i++) { const h = (0.05 + 0.15 * wave[14 + i * 11] ** 0.8) * PX; g.beginPath(); g.roundRect(x + i * 0.046 * PX, y - h / 2, 0.026 * PX, h, 0.013 * PX); g.fill(); }
  rows.forEach((r, i) => g.fillText(r, x + bars, y + size * 0.04 + (i - (rows.length - 1) / 2) * LINE * PX));
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return {tex: t, wide, tall};
}

/** narrow: an upright picture, where a question must be short to fit beside the bell. */
export function createBubbles(place, voices, narrow, lang) {
  const body = place.misty(new THREE.MeshPhysicalMaterial({color: '#f3f1ea', roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.12, emissive: '#f3f1ea', emissiveIntensity: 0}), {key: 'porcelain'});
  const list = talkIn(lang).map((q, i) => {
    const {tex, wide, tall} = writing(q, voices[i].wave, narrow ? 8 : 18), g = new THREE.Group();
    const geo = new THREE.ExtrudeGeometry(outline(wide, tall), {depth: DEEP - 2 * EDGE, bevelEnabled: true, bevelThickness: EDGE, bevelSize: EDGE, bevelSegments: 5, curveSegments: 16});
    geo.translate(0, 0, -DEEP / 2 + EDGE);
    const solid = new THREE.Mesh(geo, body), ink = new THREE.MeshBasicMaterial({alphaMap: tex, color: '#131312', transparent: true, depthWrite: false});
    solid.castShadow = solid.receiveShadow = true;
    const front = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), ink), back = new THREE.Mesh(front.geometry, ink);
    front.position.set(0, TAIL + tall / 2, DEEP / 2 + 0.0015);
    back.position.set(0, TAIL + tall / 2, -DEEP / 2 - 0.0015); back.rotation.y = Math.PI;
    g.add(solid, front, back);
    g.visible = false;
    place.scene.add(g);
    return {g, tex, solid};
  });
  return {
    solids: list.map((b) => b.solid),
    begin() { for (const b of list) b.g.visible = false; },
    /** x, y, z is where the tip of the tail is. */
    show(i, x, y, z, yaw, tilt, size = 1, nod = 0) { const {g} = list[i]; g.visible = size > 0.01; g.position.set(x, y, z); g.rotation.set(nod, yaw, tilt, 'YXZ'); g.scale.setScalar(size); },
    /** At night the porcelain keeps a little light of its own, so the question can be read. */
    night(k) { body.emissiveIntensity = mix(0.2, 0.15, k); },
    dispose() { list.forEach((b) => b.tex.dispose()); },
  };
}

const HANG = 0.75, HOP = 0.62; // seconds of the fall, and of the hop into the beads
/**
 * Where a bubble is, s seconds after it hit the bell: falls, rings, hops to `spot` and rocks there; from `sink` seconds on it
 * goes down between the beads. out: [x, y, z, tilt, nod, landed since]
 */
export function flight(s, top, spot, sink, out, high = 3.2, desk = 0) {
  if (s < 0) { const fall = Math.max(0.3, HANG * Math.sqrt(high / 3.2)), u = clamp((s + fall) / fall); out[0] = 0; out[1] = top + high * (1 - u * u) + 2.2 * (1 - easeOut((s + 2.4) / 1.2)); out[2] = desk; out[3] = 0.05 * (1 - u); out[4] = 0; out[5] = -1; return out; }
  const u = clamp((s - 0.03) / HOP), k = smooth(0, 1, u) * 0.4 + u * 0.6, l = s - 0.03 - HOP;
  out[0] = spot[0] * k; out[2] = mix(desk, spot[1], k);
  out[1] = mix(top - 0.05 * Math.exp(-30 * s), -0.02, u * u) + 4 * u * (1 - u) * 0.46;
  out[3] = (spot[0] > 0 ? -1 : 1) * 0.24 * Math.sin(Math.PI * u) + (l > 0 ? 0.2 * Math.exp(-2.1 * l) * Math.sin(7.5 * l) * (spot[0] > 0 ? 1 : -1) : 0);
  out[4] = l > 0 ? 0.09 * Math.exp(-1.7 * l) * Math.sin(6.1 * l + 1) : 0;
  out[5] = l;
  if (l > 0) out[1] -= 0.16 * Math.exp(-3.4 * l) * Math.sin(Math.min(l * 9, 40)) * (l < 3 ? 1 : 0);
  if (s > sink) { const d = s - sink; out[1] -= 1.1 * d * d; out[3] += 0.25 * d; }
  return out;
}
