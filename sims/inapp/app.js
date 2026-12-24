// The made-up app on the phone under the town: a map on top (the town itself) and the chat below it. Drawn once; only the
// field where the next question is typed is drawn again.
import * as THREE from 'three';
import {clamp} from '../shared-cards/util.js';
import {T} from './model.js';
import {PLATE} from './town.js';

export const SHEET = {w: PLATE.x * 2, h: PLATE.z1 - PLATE.sheet}; // the chat, in world units
/** The field for the question on the plan: middle, width, height. */
export const FIELD = {x: 0, z: PLATE.z1 - 0.98, w: 4.86, h: 0.78};
/** The three dots of the agent live in the head of the chat. */
export const HOME = {x: -2.1, z: PLATE.sheet + 0.62, step: 0.15};

export function createApp(studio, coarse, words) {
  const k = coarse ? 200 : 300, page = document.createElement('canvas'), field = document.createElement('canvas');
  page.width = SHEET.w * k; page.height = SHEET.h * k; field.width = FIELD.w * k; field.height = FIELD.h * k;
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, sheet = tex(page), typed = tex(field);
  let look = null, shown = '';
  const type = (c, size, weight) => { c.font = `${weight} ${size}px "Mona Sans", sans-serif`; c.textBaseline = 'middle'; };
  const tones = () => (look.dark ? {paper: '#1b1b19', soft: '#2a2a27', ink: '#efeee8', mute: '#8d8c85', line: '#33332f'} : {paper: '#e5e6e8', soft: '#c9cacb', ink: '#0e0e0d', mute: '#5b5b58', line: '#bcbdbd'});
  function draw() {
    const c = page.getContext('2d'), q = tones(), x = (v) => (v + SHEET.w / 2) * k, z = (v) => (v - PLATE.sheet) * k, box = (cx, cz, w, h, r, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(x(cx - w / 2), z(cz - h / 2), w * k, h * k, r * k); c.fill(); };
    c.fillStyle = q.paper; c.fillRect(0, 0, page.width, page.height);
    box(0, PLATE.sheet + 0.17, 0.62, 0.075, 0.04, q.line);
    // the head: the dark round place of the agent, its name, the app
    box(HOME.x + HOME.step, HOME.z, 0.74, 0.74, 0.37, look.dark ? '#0d0d0c' : '#1d1d1b');
    c.fillStyle = q.ink; c.textAlign = 'left'; type(c, 0.27 * k, 700); c.fillText(words.app.name, x(HOME.x + 0.74), z(HOME.z - 0.13));
    c.fillStyle = q.mute; type(c, 0.19 * k, 520); c.fillText(words.app.state, x(HOME.x + 0.74), z(HOME.z + 0.17));
    c.fillStyle = q.mute; c.textAlign = 'right'; type(c, 0.24 * k, 720); c.fillText('karretje', x(2.42), z(HOME.z));
    c.fillStyle = q.line; c.fillRect(x(-2.5), z(HOME.z + 0.6), 5 * k, 0.012 * k);
    // what the agent said first
    type(c, 0.21 * k, 560); const hello = c.measureText(words.app.hello).width / k + 0.44; box(-2.48 + hello / 2, HOME.z + 1.12, hello, 0.56, 0.24, q.soft); c.textAlign = 'left'; c.fillStyle = q.ink; type(c, 0.21 * k, 560); c.fillText(words.app.hello, x(-2.26), z(HOME.z + 1.13));
    box(0, PLATE.z1 - 0.2, 1.7, 0.062, 0.03, q.ink);
    sheet.needsUpdate = true;
    write(shown, true);
  }
  function write(text, force) {
    if (text === shown && !force) return;
    shown = text;
    const c = field.getContext('2d'), q = tones(), h = field.height, w = field.width;
    c.fillStyle = q.paper; c.fillRect(0, 0, w, h);
    c.fillStyle = q.soft; c.beginPath(); c.roundRect(0.04 * k, 0.06 * k, w - 0.08 * k, h - 0.12 * k, 0.33 * k); c.fill();
    const s = h - 0.26 * k, cx = w - 0.13 * k - s / 2; c.fillStyle = '#f2541a'; c.beginPath(); c.arc(cx, h / 2, s / 2, 0, 7); c.fill();
    c.strokeStyle = '#140a05'; c.lineWidth = 0.045 * k; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(cx, h / 2 + s * 0.2); c.lineTo(cx, h / 2 - s * 0.2); c.moveTo(cx - s * 0.16, h / 2 - s * 0.05); c.lineTo(cx, h / 2 - s * 0.21); c.lineTo(cx + s * 0.16, h / 2 - s * 0.05); c.stroke();
    c.textAlign = 'left'; c.fillStyle = text ? q.ink : q.mute; type(c, 0.235 * k, 600); const room = w - s - 0.72 * k, small = Math.min(1, room / c.measureText(words.typed).width); type(c, 0.235 * k * small, text ? 600 : 520); c.fillText(text || words.app.ask, 0.32 * k, h / 2);
    if (text) { c.fillStyle = '#f2541a'; c.fillRect(0.35 * k + c.measureText(text).width, h * 0.28, 0.03 * k, h * 0.44); }
    typed.needsUpdate = true;
  }
  studio.onLook((l) => { look = l; draw(); });
  return {
    sheet, typed,
    /** What stands in the field at t: the next question is typed at the end of the loop, and leaves as a message. */
    pose(t) { const n = Math.floor(clamp((t - T.ask) / (T.loop - 0.62 - T.ask)) * (words.typed.length + 2)); write(t > T.loop - 0.5 ? '' : words.typed.slice(0, n)); },
    dispose() { sheet.dispose(); typed.dispose(); },
  };
}
