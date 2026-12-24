// Catch a ball: the world slows down, the ball comes forward and unfolds into the real question, and next to it stand
// the real answers: wrong first, right after the rewrite. All words are the recorded ones; long ones are cut with dots.
import * as THREE from 'three';
import {FIRST, QUESTIONS, RUNS} from './model.js';
import {createSlab, wrap} from './slab.js';
import {clamp, easeInOut, mix, spring} from '../shared-cards/util.js';

const FONT = (weight, px) => `${weight} ${px}px "Mona Sans"`, UP = 0.055, H = 1.1; // how far a phone moves the picture up (see size in show.js), the height of the picture around a caught ball, in the world
const cut = (s, n) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n)).replace(/[.,:;!?]$/, '')} …`);
/** The part of an answer around the sentence that is new. */
const around = (s, mark, n) => { const flat = s.replace(/\s+/g, ' '), m = mark.replace(/\s+/g, ' '), i = flat.indexOf(m); if (flat.length <= n || i < 0) return cut(flat, n); const end = cut(flat.slice(i), Math.max(n, m.length)); return `${i > 0 ? '… ' : ''}${end}`; };

/** What there is to read about question i. */
export function story(i) {
  const q = QUESTIONS[i], [a, b, c] = RUNS.map((r) => r[i]);
  if (!a) return {say: `Question ${i + 1}. Wrong at first, right after the rewrite.`, cards: [{head: 'First answer', no: true, text: q.a[0], why: q.why[0]}, {head: 'After the rewrite', text: q.a[1], mark: q.changed}]};
  if (!c) return {say: `Question ${i + 1}. Right twice, and wrong the third time.`, cards: [{head: 'After the rewrite', text: q.a[1]}, {head: 'Same instructions, once more', no: true, text: q.a[2], why: q.why[2]}]};
  return {say: `Question ${i + 1}. Right in all three runs.`, cards: [{head: 'The answer', text: q.a[0]}]};
}

export function createCatch(studio, narrow) {
  const paper = studio.misty(new THREE.MeshPhysicalMaterial({roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.3})), skin = studio.misty(studio.mats.hot.clone());
  const ask = createSlab(studio, skin), cards = [createSlab(studio, paper), createSlab(studio, paper)], opening = createSlab(studio, skin);
  let dark = false, area = [1360, 600, 2], open = null;
  studio.onLook((look) => { dark = look.dark; paper.color.set(dark ? '#262623' : '#f6f5f1'); paper.emissive.set(dark ? '#262623' : '#fffdf8'); paper.emissiveIntensity = dark ? 0.5 : 0.24; skin.emissiveIntensity = look.glow; if (area) draw(); });

  /** Draws the question on slab s, `wide` pixels wide. unit: pixels of the picture per world unit. */
  function question(s, text, wide, px, unit, ratio, head) {
    const g = document.createElement('canvas').getContext('2d'), pad = px * 1.05;
    g.font = FONT(700, px);
    const lines = wrap(g, text, wide - 2 * pad), high = lines.length * px * 1.2 + 2 * pad + (head ? px * 0.95 : 0), full = Math.max(...lines.map((l) => { const [w, , x] = l.at(-1); return x + g.measureText(w).width; })) + 2 * pad;
    s.write(full / unit, high / unit, unit * ratio, (c) => {
      c.scale(ratio, ratio); c.textBaseline = 'alphabetic'; c.fillStyle = '#fff';
      if (head) { c.font = FONT(650, px * 0.56); c.globalAlpha = 0.8; c.fillText(head, pad, pad + px * 0.42); c.globalAlpha = 1; }
      c.font = FONT(700, px);
      lines.forEach((l, j) => l.forEach(([w, , x]) => c.fillText(w, pad + x, pad + px * (0.92 + 1.2 * j) + (head ? px * 0.95 : 0))));
    });
    return [full / unit, high / unit];
  }
  function card(s, d, wide, px, unit, ratio) {
    const g = document.createElement('canvas').getContext('2d'), pad = px * 1.15, ink = dark ? '#f2f2ee' : '#0f0f0e', soft = dark ? '#a5a59d' : '#66665f', hot = dark ? '#ff7a45' : '#c2410c';
    g.font = FONT(500, px);
    const text = wrap(g, d.mark ? (narrow ? around(d.text, d.mark, 150) : d.text.replace(/\n+/g, ' ')) : cut(d.text.replace(/\s+/g, ' '), narrow ? 215 : 420), wide - 2 * pad, d.mark?.replace(/\s+/g, ' '), FONT(720, px));
    g.font = FONT(650, px);
    const why = d.why ? wrap(g, d.why, wide - 2 * pad - px * 1.5) : [], step = px * 1.34, high = pad * 2 + px * 1.45 + text.length * step + (why.length ? why.length * step + px * 0.45 : 0) - px * 0.3;
    s.write(wide / unit, high / unit, unit * ratio, (c) => {
      c.scale(ratio, ratio); c.textBaseline = 'alphabetic';
      let y = pad + px * 0.8;
      c.font = FONT(680, px * 0.92); c.fillStyle = soft; c.fillText(d.head, pad, y);
      const badge = d.no ? 'Wrong' : 'Right', w = c.measureText(badge).width;
      c.fillStyle = d.no ? ink : hot; c.fillText(badge, wide - pad - w, y);
      y += px * 1.5;
      for (const l of text) { l.forEach(([word, marked, x]) => { c.font = FONT(marked ? 720 : 500, px); c.fillStyle = marked ? hot : ink; c.fillText(word, pad + x, y); }); y += step; }
      if (!why.length) return;
      y += px * 0.45;
      c.strokeStyle = ink; c.lineWidth = px * 0.13; c.lineCap = 'round'; c.beginPath(); // a small cross
      const m = px * 0.3, cx = pad + m, cy = y - px * 0.34; c.moveTo(cx - m, cy - m); c.lineTo(cx + m, cy + m); c.moveTo(cx + m, cy - m); c.lineTo(cx - m, cy + m); c.stroke();
      c.font = FONT(650, px); c.fillStyle = ink;
      for (const l of why) { l.forEach(([word, , x]) => c.fillText(word, pad + px * 1.5 + x, y)); y += step; }
    });
    return [wide / unit, high / unit];
  }
  /** Makes the words for the ball that is caught, and says where each slab stands: [x, y] from the middle of the picture. */
  function draw() {
    if (!open) return;
    const [w, h, ratio] = area, unit = h / H, s = open.story, text = QUESTIONS[open.i].q;
    if (narrow) {
      const wide = Math.min(w - 20, 420), px = clamp(w / 29, 12, 15), gap = 7 / unit;
      const a = question(ask, text, wide, px * 1.28, unit, ratio), b = s.cards.map((c, j) => card(cards[j], c, wide, px, unit, ratio));
      const all = a[1] + b.reduce((n, c) => n + c[1] + gap, 0), left = -wide / 2 / unit;
      const top = (h * (0.5 - UP) - 14) / unit, floor = (h * (0.5 + UP) - 74) / unit; // the button lies over the bottom
      let y = Math.min(top, (top - floor + all) / 2);
      const spots = [];
      for (const c of [a, ...b]) { spots.push([left + c[0] / 2, y - c[1] / 2]); y -= c[1] + gap; }
      open.spots = spots;
    } else {
      const px = clamp(h / 36, 14, 18), qw = Math.min(w * 0.33, 500), cw = Math.min(w * 0.5, 760), gap = 14 / unit, mid = 22 / unit;
      const a = question(ask, text, qw, px * 1.75, unit, ratio), b = s.cards.map((c, j) => card(cards[j], c, cw, px, unit, ratio));
      const all = b.reduce((n, c) => n + c[1], gap * (b.length - 1)), whole = a[0] + mid + b[0][0];
      let y = all / 2 + 26 / unit;
      const spots = [[-whole / 2 + a[0] / 2, y - a[1] / 2]];
      for (const c of b) { spots.push([whole / 2 - c[0] / 2, y - c[1] / 2]); y -= c[1] + gap; }
      open.spots = spots;
    }
  }
  const right = new THREE.Vector3(), up = new THREE.Vector3(), out = new THREE.Vector3(), at = new THREE.Vector3(), from = new THREE.Vector3();
  const face = (g, there, x, y, z, turn) => {
    const [px, py, pz, az, el] = there;
    right.set(Math.cos(az), 0, -Math.sin(az)); out.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); up.crossVectors(out, right);
    g.position.set(px, py, pz).addScaledVector(right, x).addScaledVector(up, y).addScaledVector(out, z);
    g.rotation.set(-el, az + turn, 0, 'YXZ');
  };
  const api = {
    get open() { return open; },
    /** The slab of the first question, which opens the film. */
    greet(place) { const [w, h, ratio] = area, unit = h / place.h; place.size = question(opening, QUESTIONS[FIRST].q, narrow ? w * 0.86 : Math.min(w * 0.42, 620), narrow ? w / 15 : clamp(h / 13, 30, 50), unit, ratio, 'Customer'); },
    first: opening,
    size(w, h, ratio) { area = [w, h, Math.min(ratio, 2)]; draw(); },
    /** there: where the camera goes, [x, y, z, round, up, w, h]. */
    take(i, there) { open = {i, there, k: 0, story: story(i), shut: false}; draw(); return open; },
    let() { if (open) open.shut = true; },
    /** ball: where the ball really is now. Returns false when it is back. */
    pose(ball) {
      const {k, spots, there, shut} = open;
      [ask, ...cards].forEach((s, j) => {
        if (j > open.story.cards.length) return s.hide();
        const d = 0.16 * j, go = shut ? easeInOut(k) : easeInOut((k - d * 0.6) / 0.62), fold = shut ? easeInOut(k * 1.5 - 0.5) : (k - 0.34 - d) <= 0 ? 0 : spring((k - 0.34 - d) * 0.9, 9, 9);
        if (j && go < 0.02) return s.hide();
        s.shape(Math.min(1.06, fold));
        face(s.group, there, spots[j][0], spots[j][1], 0, 0);
        at.copy(s.group.position); from.fromArray(ball);
        s.group.position.lerpVectors(from, at, go);
        s.group.scale.setScalar(j ? clamp(go * 5) : 1);
      });
    },
    hide() { ask.hide(); cards.forEach((s) => s.hide()); open = null; },
    dispose() { [ask, opening, ...cards].forEach((s) => s.dispose()); },
    face, H,
  };
  return api;
}
