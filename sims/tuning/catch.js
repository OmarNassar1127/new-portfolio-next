// Catch a ball: the world slows down, the ball flies up to the visitor and unfolds into the real question, and next to it stand
// the real answers: wrong first, right after the rewrite. All words are the recorded ones; long ones are cut with dots.
import * as THREE from 'three';
import {FIRST, QUESTIONS, RUNS} from './model.js';
import {createSlab, wrap} from './slab.js';
import {clamp, easeInOut, mix, spring} from '../shared-cards/util.js';

const FONT = (weight, px) => `${weight} ${px}px "Mona Sans"`, UP = 0.055, H = 1.1; // how far a phone moves the picture up (see size in show.js), the height of the picture around a caught ball, in the world
const cut = (s, n) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n)).replace(/[.,:;!?]$/, '')} …`);
/** The part of an answer around the sentence that is new. */
const around = (s, mark, n) => { const flat = s.replace(/\s+/g, ' '), m = mark.replace(/\s+/g, ' '), i = flat.indexOf(m); if (flat.length <= n || i < 0) return cut(flat, n); const end = cut(flat.slice(i), Math.max(n, m.length)); return `${i > 0 ? '… ' : ''}${end}`; };

const NL = {Customer: 'Klant', Wrong: 'Fout', Right: 'Goed', 'First answer': 'Eerste antwoord', 'After the rewrite': 'Na het herschrijven', 'Same instructions, once more': 'Zelfde instructies, nog een keer', 'The answer': 'Het antwoord'};

/** What there is to read about question i. */
export function story(i) {
  const q = QUESTIONS[i], [a, b, c] = RUNS.map((r) => r[i]);
  if (!a) return {say: `Question ${i + 1}. Wrong at first, right after the rewrite.`, cards: [{head: 'First answer', no: true, text: q.a[0], why: q.why[0]}, {head: 'After the rewrite', text: q.a[1], mark: q.changed}]};
  if (!c) return {say: `Question ${i + 1}. Right twice, and wrong the third time.`, cards: [{head: 'After the rewrite', text: q.a[1]}, {head: 'Same instructions, once more', no: true, text: q.a[2], why: q.why[2]}]};
  return {say: `Question ${i + 1}. Right in all three runs.`, cards: [{head: 'The answer', text: q.a[0]}]};
}

/** lang: only the labels. The questions and answers are the recorded ones, in English. */
export function createCatch(studio, narrow, lang) {
  const say = (s) => (lang === 'nl' ? NL[s] : s);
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
  /** most: how many letters of a long answer are shown on a phone. */
  function card(s, d, wide, px, unit, ratio, most = 215) {
    const g = document.createElement('canvas').getContext('2d'), pad = px * 1.15, ink = dark ? '#f2f2ee' : '#0f0f0e', soft = dark ? '#a5a59d' : '#66665f', hot = dark ? '#ff7a45' : '#c2410c';
    g.font = FONT(500, px);
    const text = wrap(g, d.mark ? (narrow ? around(d.text, d.mark, 150) : d.text.replace(/\n+/g, ' ')) : cut(d.text.replace(/\s+/g, ' '), narrow ? most : 420), wide - 2 * pad, d.mark?.replace(/\s+/g, ' '), FONT(720, px));
    g.font = FONT(650, px);
    const why = d.why ? wrap(g, d.why, wide - 2 * pad - px * 1.5) : [], step = px * 1.34, high = pad * 2 + px * 1.45 + text.length * step + (why.length ? why.length * step + px * 0.45 : 0) - px * 0.3;
    s.write(wide / unit, high / unit, unit * ratio, (c) => {
      c.scale(ratio, ratio); c.textBaseline = 'alphabetic';
      let y = pad + px * 0.8;
      c.font = FONT(680, px * 0.92); c.fillStyle = soft; c.fillText(say(d.head), pad, y);
      const badge = say(d.no ? 'Wrong' : 'Right'), w = c.measureText(badge).width;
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
      const a = question(ask, text, wide, px * 1.28, unit, ratio), tall = (b) => a[1] + b.reduce((n, c) => n + c[1] + gap, 0), top = (h * (0.5 - UP) - 14) / unit, floor = (h * (0.5 + UP) - 74) / unit; // the button lies over the bottom
      let b;
      for (const most of [215, 170, 130, 95]) { b = s.cards.map((c, j) => card(cards[j], c, wide, px, unit, ratio, most)); if (tall(b) <= top + floor) break; }
      const all = tall(b), left = -wide / 2 / unit;
      let y = Math.min(top, (top - floor + all) / 2);
      const spots = [];
      for (const c of [a, ...b]) { spots.push([left + c[0] / 2, y - c[1] / 2]); y -= c[1] + gap; }
      open.spots = spots;
    } else {
      const px = clamp(h / 36, 14, 18), qw = Math.min(w * 0.33, 500), cw = Math.min(w * 0.5, 760), gap = 14 / unit, mid = 22 / unit;
      const a = question(ask, text, qw, Math.min(px * 1.75, qw / 13), unit, ratio), b = s.cards.map((c, j) => card(cards[j], c, cw, px, unit, ratio));
      const all = b.reduce((n, c) => n + c[1], gap * (b.length - 1)), whole = a[0] + mid + b[0][0];
      let y = all / 2 + 26 / unit;
      const spots = [[-whole / 2 + a[0] / 2, y - a[1] / 2]];
      for (const c of b) { spots.push([whole / 2 - c[0] / 2, y - c[1] / 2]); y -= c[1] + gap; }
      open.spots = spots;
    }
  }
  const camera = studio.camera, REACH = H / 2 / Math.tan((camera.fov * Math.PI) / 360), at = new THREE.Vector3(), from = new THREE.Vector3();
  const api = {
    get open() { return open; },
    /** The slab of the first question, which opens the film. In a wide picture it is small enough for the middle of the still, because a phone cuts the sides off. */
    greet(place) { const [w, h, ratio] = area, unit = h / place.h; place.size = question(opening, QUESTIONS[FIRST].q, narrow ? w * 0.86 : Math.min(w * 0.5, h * 0.632), narrow ? w / 15 : clamp(h / 19.8, 16, 38), unit, ratio, say('Customer')); },
    first: opening,
    size(w, h, ratio) { area = [w, h, Math.min(ratio, 2)]; draw(); },
    take(i) { open = {i, k: 0, story: story(i), shut: false}; draw(); return open; },
    leave() { if (open) open.shut = true; },
    /** How far the words are from the edges of the picture, in pixels (for the test). */
    edges() {
      const [w, h] = area, unit = h / H, up = narrow ? UP * h : 0, used = [ask, ...cards].slice(0, 1 + open.story.cards.length), at = (f) => Math.min(...used.map((s, j) => f(open.spots[j], s.size)));
      return {left: Math.round(w / 2 + unit * at(([x], [a]) => x - a / 2)), right: Math.round(w / 2 + unit * at(([x], [a]) => -x - a / 2)), top: Math.round(h / 2 - up + unit * at(([, y], [, b]) => -y - b / 2)), bottom: Math.round(h / 2 + up + unit * at(([, y], [, b]) => y - b / 2))};
    },
    /** The words hang right in front of the camera. ball: where the ball really is now. */
    pose(ball) {
      const {k, spots, shut} = open;
      [ask, ...cards].forEach((s, j) => {
        if (j > open.story.cards.length) return s.hide();
        const d = 0.16 * j, go = shut ? easeInOut(k) : easeInOut((k - d * 0.6) / 0.62), fold = shut ? easeInOut(k * 1.5 - 0.5) : (k - 0.34 - d) <= 0 ? 0 : spring((k - 0.34 - d) * 0.9, 9, 9);
        if (j && go < 0.02) return s.hide();
        s.shape(Math.min(1.06, fold));
        at.set(spots[j][0], spots[j][1], -REACH).applyMatrix4(camera.matrixWorld); from.fromArray(ball);
        s.group.position.lerpVectors(from, at, go);
        s.group.quaternion.copy(camera.quaternion);
        s.group.scale.setScalar(j ? clamp(go * 5) : 1);
      });
    },
    hide() { ask.hide(); cards.forEach((s) => s.hide()); open = null; },
    dispose() { [ask, opening, ...cards].forEach((s) => s.dispose()); },
    reach: REACH,
  };
  return api;
}
