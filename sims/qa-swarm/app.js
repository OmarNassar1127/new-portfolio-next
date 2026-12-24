// The app under test: Lampling, a made-up lamp shop. Every screen is drawn once into one big picture (the atlas) that
// all phones share; the phone in close-up gets its own sharp copy. The app is black and white on purpose: in this picture
// orange means one thing, an agent or a real bug.
import {NL} from './nl.js';

const INK = '#0f0f0e', PAPER = '#fbfbfa', GREY = '#e6e6e1', MUTE = '#85857f', NIGHT = '#1b1b19', WARM = '#fff3dd';
export const W = 200, H = 425; // one screen, in its own units

let g, words = {}; // the canvas we draw in, and the words of another language
/** 'nl': the shop in Dutch. Everything drawn after this. */
export const speak = (lang) => { words = lang === 'nl' ? NL : {}; };
const box = (x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const dot = (x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
const text = (s, x, y, size, {w = 600, fill = INK, align = 'left', gap = 0} = {}) => {
  s = words[s] ?? s;
  const font = (px) => { g.font = `${w} ${px}px "Mona Sans", ui-sans-serif, system-ui, sans-serif`; };
  g.fillStyle = fill; g.textAlign = align; font(size);
  const wide = g.measureText(s).width, room = align === 'center' ? W - 28 : align === 'right' ? x - 14 : W - 14 - x;
  if (wide > room && !s.includes('\n')) font((size * room) / wide); // a longer word in another language
  s.split('\n').forEach((l, i) => g.fillText(l, x, y + i * (gap || size * 1.08)));
};
const line = (pts, w, stroke) => { g.strokeStyle = stroke; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const button = (s, y, fill = INK, ink = PAPER) => { box(14, y, W - 28, 44, 22, fill); text(s, W / 2, y + 28, 15.5, {fill: ink, align: 'center', w: 650}); };
const glow = (x, y, r, a = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,240,214,${0.5 * a})`); q.addColorStop(1, 'rgba(255,240,214,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };

/** Four lamps: 0 a ball on a foot, 1 a mushroom, 2 a hanging cone, 3 an arc. `s` is the size, `c` the metal. */
function lamp(kind, x, y, s, c = INK, light = WARM) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (kind === 0) { glow(0, -16, 46); box(-13, 22, 26, 6, 3, c); box(-3, 4, 6, 20, 2, c); dot(0, -14, 21, light); g.globalAlpha = 0.35; dot(-7, -21, 6, '#fff'); }
  if (kind === 1) { glow(0, -6, 40); box(-4, -6, 8, 32, 3, light); box(-12, 23, 24, 5, 2.5, c); g.fillStyle = c; g.beginPath(); g.arc(0, -4, 25, Math.PI, 0); g.closePath(); g.fill(); }
  if (kind === 2) { glow(0, 18, 40); line([[0, -60], [0, -18]], 2, c); g.fillStyle = c; g.beginPath(); g.moveTo(-6, -20); g.lineTo(6, -20); g.lineTo(25, 10); g.lineTo(-25, 10); g.closePath(); g.fill(); g.fillStyle = light; g.beginPath(); g.arc(0, 10, 11, 0, Math.PI); g.fill(); }
  if (kind === 3) { glow(18, 0, 34); box(-26, 23, 24, 5, 2.5, c); g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.moveTo(-14, 24); g.bezierCurveTo(-14, -34, 6, -34, 18, -16); g.stroke(); dot(18, -5, 12, light); }
  g.restore();
}
const face = (x, y, r, fill, skin = PAPER) => { dot(x, y, r, fill); dot(x, y - r * 0.18, r * 0.36, skin); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); dot(x, y + r * 0.95, r * 0.68, skin); g.restore(); };
const top = (fill = INK) => { text('9:41', 18, 21, 10, {fill}); box(W - 38, 13, 18, 8.5, 3, fill); };
const head = (s, fill = INK) => { top(fill); line([[24, 41], [18, 47], [24, 53]], 2.4, fill); text(s, 36, 52, 17, {w: 700, fill}); };
const row = (y, kind, name, price, extra) => { box(14, y, 54, 54, 12, GREY); lamp(kind, 41, y + 29, 0.62); text(name, 78, y + 24, 14); text(price, 78, y + 42, 12.5, {fill: MUTE, w: 500}); extra?.(y); };
const field = (y, label, value, on) => { box(14, y, W - 28, 44, 12, GREY); if (on) { g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.roundRect(14, y, W - 28, 44, 12); g.stroke(); } text(label, 26, y + 16, 9.5, {fill: MUTE, w: 500}); text(value, 26, y + 33, 14); };
const total = (y, s, v) => { text(s, 16, y, 14, {fill: MUTE, w: 500}); text(v, W - 16, y, 21, {align: 'right', w: 750}); };
const card = (y, fill, ink) => { box(14, y, W - 28, 104, 16, fill); box(28, y + 18, 26, 19, 5, ink === PAPER ? '#8f8f88' : PAPER); for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) dot(32 + k * 37 + j * 7, y + 64, 2, ink); text('Sam Parker', 28, y + 90, 11.5, {fill: ink, w: 500}); };

/** [what it draws, where a customer taps next: x and y in screen units] */
const SCREENS = {
  home: [() => { top(); text('Lampling', 16, 54, 25, {w: 780}); box(W - 44, 34, 28, 28, 14, GREY); line([[W - 35, 45], [W - 25, 45], [W - 26, 55], [W - 34, 55], [W - 35, 45]], 1.8, INK);
    box(14, 74, W - 28, 184, 20, NIGHT); lamp(0, W / 2, 172, 1.8, '#4c4c47'); text('Moon lamp', 28, 100, 15, {fill: PAPER, w: 650}); text('€49', W - 28, 100, 15, {fill: PAPER, align: 'right', w: 650});
    [[14, 1, 'Dome', '€35'], [104, 3, 'Swan', '€62']].forEach(([x, k, n, p]) => { box(x, 268, 82, 92, 16, GREY); lamp(k, x + 41, 312, 0.92); text(n, x + 2, 376, 11.5); text(p, x + 80, 376, 11.5, {fill: MUTE, align: 'right', w: 500}); });
    for (let k = 0; k < 4; k++) dot(43 + k * 38, 404, k ? 3.2 : 5, k ? '#c4c4be' : INK); }, [122, 226]],
  lamp: [() => { box(0, 0, W, 262, 0, NIGHT); top(PAPER); line([[24, 41], [18, 47], [24, 53]], 2.4, PAPER); lamp(0, W / 2, 158, 2.9, '#4c4c47');
    text('Moon lamp', 16, 293, 20.5, {w: 760}); text('€49', W - 16, 293, 20.5, {w: 760, align: 'right'}); text('Soft light, all night.', 16, 315, 12.5, {fill: MUTE, w: 500});
    [INK, '#8d8d86', '#d3d3cc'].forEach((c, k) => { dot(25 + k * 26, 338, 8.5, c); }); g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.arc(25, 338, 11.8, 0, 7); g.stroke(); button('Add to bag', 364); }, [100, 386]],
  bag: [() => { head('Your bag'); row(80, 0, 'Moon lamp', '€49', () => { box(W - 40, 95, 26, 26, 13, INK); text('1', W - 27, 113, 13, {fill: PAPER, align: 'center'}); }); line([[14, 150], [186, 150]], 1, GREY);
    text('Goes well with', 16, 180, 12.5, {fill: MUTE, w: 500}); [1, 2, 3].forEach((k, i) => { box(14 + i * 60, 192, 52, 70, 12, GREY); lamp(k, 40 + i * 60, 230, 0.7); }); total(322, 'Total', '€49'); button('Check out', 364, INK); }, [100, 386]],
  pay: [() => { head('Pay'); card(78, INK, PAPER); field(198, 'Deliver to', 'Poplar Street 9'); field(250, 'When', 'Tomorrow, 6 pm'); total(336, 'Total', '€49'); button('Pay €49', 364, INK); }, [100, 386]],
  done: [() => { box(0, 0, W, H, 0, NIGHT); top(PAPER); dot(100, 166, 54, PAPER); line([[77, 167], [94, 184], [125, 149]], 10, NIGHT); text('Order placed', 100, 268, 25, {align: 'center', w: 780, fill: PAPER}); text('Your lamp is on its way.', 100, 291, 13, {align: 'center', w: 550, fill: '#a9a9a2'}); button('Follow it', 364, PAPER, INK); }, [100, 386]],
  track: [() => { box(0, 0, W, 288, 0, '#dcdcd6'); for (let k = 0; k < 6; k++) { line([[-10, 40 + k * 52], [210, 20 + k * 52]], 7, PAPER); line([[10 + k * 42, -10], [24 + k * 42, 290]], 7, PAPER); } line([[34, 246], [28, 194], [112, 186], [106, 134], [150, 130]], 6, INK); dot(34, 246, 9, INK); dot(150, 130, 14, INK); dot(150, 130, 5, PAPER); top();
    box(0, 262, W, 170, 22, PAPER); text('Nearly there', 16, 300, 21, {w: 760}); text('Your lamp is two streets away.', 16, 320, 12, {fill: MUTE, w: 500}); button('Done', 364); }, [100, 386]],
  refused: [() => { top(); dot(100, 158, 50, INK); line([[82, 140], [118, 176]], 9, PAPER); line([[118, 140], [82, 176]], 9, PAPER); text('Card refused', 100, 256, 23, {align: 'center', w: 760}); text('Nothing was paid.', 100, 278, 13, {align: 'center', fill: MUTE, w: 500}); button('Order anyway?', 364); }, [100, 386]],
  refused2: [() => { head('Pay'); card(78, GREY, INK); text('No money on this card', 100, 216, 14, {align: 'center'}); field(234, 'Another card', 'Same card, once more', true); total(336, 'Still to pay', '€49'); button('Try again', 364); }, [100, 386]],
  code: [() => { head('Discount'); box(14, 78, W - 28, 50, 14, GREY); text('MOON10', 28, 109, 18, {w: 750}); [0, 1, 2].forEach((k) => { box(14, 140 + k * 42, W - 28, 34, 10, NIGHT); text('MOON10', 26, 162 + k * 42, 13, {fill: PAPER}); text('10% off', W - 26, 162 + k * 42, 13, {align: 'right', fill: PAPER, w: 500}); }); total(322, 'Total', '€34'); button('Use it again', 364); }, [100, 386]],
  code2: [() => { head('Discount'); for (let k = 0; k < 7; k++) { box(14, 78 + k * 32, W - 28, 27, 8, NIGHT); text('MOON10', 24, 96 + k * 32, 12, {fill: PAPER}); text('10% off', W - 24, 96 + k * 32, 12, {align: 'right', w: 500, fill: PAPER}); } total(334, 'Total', '€0'); button('Get it for free', 364, INK); }, [100, 386]],
  many: [() => { head('Your bag'); for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) { box(14 + k * 44, 76 + j * 58, 40, 53, 9, (j + k) % 3 ? GREY : NIGHT); lamp((j + k) % 2, 34 + k * 44, 106 + j * 58, 0.55, (j + k) % 3 ? INK : '#5c5c56'); } total(336, 'Total', '€0'); button('Check out', 364, INK); }, [100, 386]],
  join: [() => { top(); lamp(1, 100, 92, 1.5); text('Hello, new here?', 100, 166, 20, {align: 'center', w: 760}); field(186, 'Name', 'Robin'); field(238, 'Email', 'robin@mail.com', true); field(290, 'Password', '••••••••'); button('Make account', 364); }, [100, 386]],
  check: [() => { head('Check your mail'); text('We sent you a code.', 16, 82, 13, {fill: MUTE, w: 500}); ['4', '7', '1', ''].forEach((c, k) => { box(14 + k * 44, 104, 38, 52, 10, c ? NIGHT : GREY); text(c, 33 + k * 44, 139, 24, {fill: PAPER, align: 'center', w: 700}); }); for (let k = 0; k < 12; k++) { const x = 40 + (k % 3) * 60, y = 208 + Math.floor(k / 3) * 46; if (k !== 9) text('123456789 0<'[k], x, y, 22, {align: 'center', w: 600}); } button('Next', 376); }, [100, 340]],
  hello: [() => { box(0, 0, W, H, 0, NIGHT); top(PAPER); lamp(2, 100, 62, 1.75, '#6c6c66'); text('Hi Robin,\nlight up\nyour home', 16, 226, 33, {fill: PAPER, w: 780, gap: 35}); button('Start', 364, PAPER, INK); }, [100, 386]],
  family: [() => { head('The Parkers'); [[54, 122, INK], [146, 122, '#5f5f59'], [54, 226, '#8d8d86'], [146, 226, NIGHT]].forEach(([x, y, c], k) => { face(x, y, 36, c); text(['Mum', 'Dad', 'Kim', 'Lou'][k], x, y + 54, 13, {align: 'center'}); }); text('One account, one bag.', 100, 330, 13, {align: 'center', fill: MUTE, w: 500}); button('Open the bag', 364); }, [100, 386]],
  shared: [() => { head('Everyone’s bag'); [[0, 'Moon lamp', 'Mum', INK], [3, 'Swan', 'Dad', '#5f5f59'], [1, 'Dome', 'Kim', '#8d8d86'], [2, 'Cone', 'Lou', NIGHT]].forEach(([k, n, who, c], j) => { row(74 + j * 62, k, n, who, (y) => face(W - 32, y + 27, 15, c)); }); button('Pay together', 364, INK); }, [100, 386]],
  both: [() => { box(0, 0, W, H / 2, 0, INK); box(0, H / 2, W, H / 2, 0, PAPER); top(PAPER); face(100, 96, 40, PAPER, INK); text('Mum is paying', 100, 168, 18, {align: 'center', fill: PAPER, w: 700}); face(100, 288, 40, INK, PAPER); text('Dad is paying too', 100, 360, 18, {align: 'center', w: 700}); }, [100, 290]],
  search: [() => { top(); box(14, 36, W - 28, 40, 20, GREY); text('lamp for reading', 30, 61, 13, {fill: MUTE, w: 500}); for (let k = 0; k < 6; k++) { const x = 14 + (k % 2) * 90, y = 88 + Math.floor(k / 2) * 110; box(x, y, 82, 102, 16, k === 3 || k === 0 ? NIGHT : GREY); lamp(k % 4, x + 41, y + 54, 0.95, k === 3 || k === 0 ? '#6c6c66' : INK); } }, [145, 250]],
};
const NAMES = Object.keys(SCREENS);
/** What each customer walks through, over and over. The careful one starts at the first screen. */
export const FLOWS = [
  ['home', 'lamp', 'bag', 'pay', 'done', 'track'],
  ['lamp', 'bag', 'pay', 'refused', 'refused2', 'refused', 'home'],
  ['search', 'code', 'code2', 'many', 'pay', 'done'],
  ['join', 'check', 'hello', 'home', 'lamp'],
  ['family', 'shared', 'both', 'done', 'search'],
].map((flow) => flow.map((name) => ({cell: NAMES.indexOf(name), tap: [SCREENS[name][1][0] / W, 1 - SCREENS[name][1][1] / H]})));

export const COLS = 8, ROWS = 3;
const paint = (ctx, cell, x, y, w, h) => {
  g = ctx;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.scale(w / W, h / H);
  box(0, 0, W, H, 0, PAPER);
  SCREENS[NAMES[cell]][0]();
  g.restore();
};
/** All screens in one canvas, COLS by ROWS. */
export function drawAtlas(cw = 256, ch = 512) {
  const c = document.createElement('canvas');
  c.width = cw * COLS; c.height = ch * ROWS;
  const ctx = c.getContext('2d');
  NAMES.forEach((_, i) => paint(ctx, i, (i % COLS) * cw, Math.floor(i / COLS) * ch, cw, ch));
  return c;
}
/** One screen, as sharp as the canvas is big. */
export const drawSharp = (canvas, cell) => paint(canvas.getContext('2d'), cell, 0, 0, canvas.width, canvas.height);
