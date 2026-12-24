// The last page: a person has checked the file and signs it. The signature grows under the tip of a pen.
import {dutch} from './nl.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {clamp, easeInOut, mix} from '../shared-cards/util.js';
import {T} from './film.js';
import {H, W} from './model.js';

const U = 210, V = 297, AT = [72, 214]; // where the signature starts, in millimetres on the page
const KNOTS = [[0, -4], [7, -20], [17, -31], [21, -22], [11, -6], [4, 4], [12, 5], [22, -6], [26, -14], [25, -2], [32, -9], [36, -13], [36, -2], [44, -10], [48, -14], [48, -2], [55, -8], [62, -28], [67, -36], [65, -16], [62, 2], [70, -5], [78, -12], [80, -2], [90, -9], [101, -7], [84, 4], [52, 9], [18, 10], [44, 7], [104, 3]];
/** The signature as points, evenly spread along its length. */
const PATH = (() => {
  const c = new THREE.CatmullRomCurve3(KNOTS.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  return c.getSpacedPoints(220).map((p) => [AT[0] + p.x, AT[1] + p.y]);
})();
const CHECKS = ['The numbers are right', 'Every risk has an answer', 'The drawings match the product', 'Nothing is missing'];

/** Red: ink. Green: where the signature is. Blue: when it is written, 0 to 1. */
function drawPage(size, lang) {
  const say = lang === 'nl' ? dutch : (s) => s;
  const make = () => { const c = document.createElement('canvas'); c.width = size; c.height = Math.round((size * V) / U); const g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.scale(size / U, size / U); g.lineCap = g.lineJoin = 'round'; return [c, g]; };
  const [c, g] = make(), [, when] = make();
  const text = (s, x, y, px, w, align = 'left', a = 1) => { g.font = `${w} ${px}px "Mona Sans", ui-sans-serif, system-ui, sans-serif`; g.textAlign = align; g.fillStyle = `rgba(255,0,0,${a})`; g.fillText(say(s), x, y); };
  const line = (x1, y1, x2, y2, w, a = 1) => { g.strokeStyle = `rgba(255,0,0,${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  text('BODY SCANNER S1', 18, 20, 4.6, 700); text('Last page', U - 18, 20, 4.6, 500, 'right', 0.7); line(18, 25, U - 18, 25, 0.9);
  text('Checked by a person', 18, 50, 16, 750);
  CHECKS.forEach((s, i) => { const y = 80 + i * 21; g.strokeStyle = '#f00'; g.lineWidth = 1.1; g.beginPath(); g.roundRect(18, y - 8.5, 11, 11, 2); g.stroke(); g.lineWidth = 1.9; g.beginPath(); g.moveTo(20.6, y - 3); g.lineTo(23, y - 0.4); g.lineTo(27, y - 6); g.stroke(); text(s, 36, y, 8, 560); line(18, y + 7.4, U - 18, y + 7.4, 0.4, 0.45); });
  text('Signature', 18, 214, 7, 640); line(60, 224, U - 18, 224, 0.9);
  text('Made up for this picture', 18, 287, 3.8, 500, 'left', 0.6);
  g.globalCompositeOperation = 'lighter';
  g.strokeStyle = '#0f0';
  for (let i = 1; i < PATH.length; i++) { g.lineWidth = 1.5 + 0.9 * Math.abs(Math.sin(i * 0.21)); g.beginPath(); g.moveTo(...PATH[i - 1]); g.lineTo(...PATH[i]); g.stroke(); }
  // later strokes must not hide earlier ones: written backwards, so the first pass of the pen wins
  when.lineWidth = 5;
  for (let i = PATH.length - 1; i > 0; i--) { when.strokeStyle = `rgb(0,0,${Math.round((255 * i) / PATH.length)})`; when.beginPath(); when.moveTo(...PATH[i - 1]); when.lineTo(...PATH[i]); when.stroke(); }
  const a = g.getImageData(0, 0, c.width, c.height), b = when.getImageData(0, 0, c.width, c.height);
  for (let i = 2; i < a.data.length; i += 4) a.data[i] = b.data[i];
  g.putImageData(a, 0, 0);
  return c;
}

export function createSign(studio, coarse, lang) {
  const tex = new THREE.CanvasTexture(drawPage(coarse ? 640 : 900, lang));
  tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8;
  // the pen: a nib, a dark barrel, one orange ring
  const turned = (pts) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 32), pen = new THREE.Group(), {mats} = studio;
  const add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; pen.add(o); };
  add(turned([[0.0004, 0], [0.0016, 0.006], [0.0062, 0.034], [0.0068, 0.044]]), mats.metal);
  add(mergeGeometries([turned([[0.0074, 0.044], [0.0105, 0.075], [0.0122, 0.12], [0.0126, 0.128]]), turned([[0.0126, 0.135], [0.0132, 0.2], [0.012, 0.3], [0.0085, 0.338], [0.0, 0.342]])]), mats.steel);
  add(turned([[0.0126, 0.127], [0.0136, 0.129], [0.0136, 0.134], [0.0126, 0.136]]), mats.hot);
  studio.scene.add(pen);
  const q = new THREE.Quaternion(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  return {
    tex,
    /** How much of the signature is there. */
    done: (t) => clamp((t - T.sign) / (T.signed - T.sign)),
    /** pose: where the page is. */
    pen(t, pose) {
      const come = easeInOut((t - T.sign + 0.75) / 0.75), go = easeInOut((t - T.signed - 0.06) / 0.6);
      pen.visible = come > 0 && go < 1;
      if (!pen.visible) return;
      const f = clamp((t - T.sign) / (T.signed - T.sign)) * (PATH.length - 1), i = Math.min(PATH.length - 2, Math.floor(f)), x = mix(PATH[i][0], PATH[i + 1][0], f - i), y = mix(PATH[i][1], PATH[i + 1][1], f - i);
      q.fromArray(pose, 3);
      const away = 1 - come + go;
      v.set((x / U - 0.5) * W + away * 0.5, (0.5 - y / V) * H + away * (go > 0 ? 0.34 : -0.1), 0.004 + away * 0.42).applyQuaternion(q);
      pen.position.set(pose[0] + v.x, pose[1] + v.y, pose[2] + v.z);
      dir.set(0.62 + 0.05 * Math.sin(f * 0.3), 0.52 + 0.04 * Math.cos(f * 0.23), 0.78).applyQuaternion(q).normalize();
      pen.quaternion.setFromUnitVectors(up, dir);
    },
    dispose() { tex.dispose(); },
  };
}
