// What is on the paper. A made-up body scanner has a made-up file: drawings, tests, tables, and dark scan films between
// them. Everything is drawn once into one big picture (the atlas) that all sheets share. On paper the red channel is ink
// and the green channel is the marker that appears when the system has read the page. On a film red is light.
import {PROSE, dutch} from './nl.js';

export const COLS = 4, ROWS = 4, FILM = 10; // cells from FILM on are scan films
const U = 210, V = 297; // one page in millimetres

let g, say = (s) => s; // the canvas we draw in, and the words of another language
const INK = '#f00', MARK = '#0f0';
const font = (size, w) => { g.font = `${w} ${size}px "Mona Sans", ui-sans-serif, system-ui, sans-serif`; };
const text = (s, x, y, size = 4, w = 500, align = 'left', a = 1) => { font(size, w); g.textAlign = align; g.globalAlpha = a; g.fillStyle = INK; g.fillText(say(s), x, y); g.globalAlpha = 1; };
const line = (pts, w = 0.6, a = 1, close = false) => { g.globalAlpha = a; g.strokeStyle = INK; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); g.stroke(); g.globalAlpha = 1; };
const ring = (x, y, rx, ry = rx, w = 0.6, a = 1, from = 0, to = Math.PI * 2) => { g.globalAlpha = a; g.strokeStyle = INK; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, rx, ry, 0, from, to); g.stroke(); g.globalAlpha = 1; };
const dot = (x, y, r, a = 1) => { g.globalAlpha = a; g.fillStyle = INK; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; };
const box = (x, y, w, h, r = 0, a = 1) => { g.globalAlpha = a; g.fillStyle = INK; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.globalAlpha = 1; };
const frame = (x, y, w, h, r = 0, lw = 0.6, a = 1) => { g.globalAlpha = a; g.strokeStyle = INK; g.lineWidth = lw; g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); g.globalAlpha = 1; };
const mark = (x, y, w, h = 6) => { g.fillStyle = MARK; g.beginPath(); g.roundRect(x, y, w, h, 1); g.fill(); };

const ENGLISH = 'The scanner takes a picture of the inside of the body without opening it. It is used by trained staff in a hospital. Every part that can touch a patient is tested for heat, noise and sharp edges. The table holds up to two hundred kilos and stops at once when somebody presses the red button. The measured values stay within the limits that were set before the test began. A nurse can clean all outer parts with a wet cloth. When the power fails the table can be moved by hand. The lamp shows green when it is safe to come in. All results were checked twice by two different people. The risk that is left is small and it is written down in chapter four. The label on the back shows the number, the year and the maker.'.split(' ');
let WORDS = ENGLISH;
/** Running text in a column. Returns where it ends. */
function prose(x, y, w, lines, size = 4.1, from = 0) {
  font(size, 460);
  let k = from;
  for (let l = 0; l < lines; l++) {
    let s = '';
    const room = l % 7 === 6 ? w * 0.55 : w;
    while (g.measureText(`${s} ${WORDS[k % WORDS.length]}`).width < room) s += (s ? ' ' : '') + WORDS[k++ % WORDS.length];
    text(s, x, y + l * size * 1.52, size, 460, 'left', 0.86);
  }
  return y + lines * size * 1.52;
}
function head(title, part) {
  text('BODY SCANNER S1', 18, 20, 4, 700); text(part, U - 18, 20, 4, 500, 'right', 0.7);
  line([[18, 25], [U - 18, 25]], 0.9);
  text(title, 18, 45, 13, 740);
}
const foot = (n) => { line([[18, 280], [U - 18, 280]], 0.4, 0.5); text(`Page ${n}`, U - 18, 287, 3.6, 500, 'right', 0.7); text('Made up for this picture', 18, 287, 3.6, 500, 'left', 0.6); };

/** The scanner from the front, as a drawing. */
function scanner(x, y, s, w = 0.9) {
  g.save(); g.translate(x, y); g.scale(s, s); w /= s;
  frame(-50, -48, 100, 96, 30, w * 1.5); frame(-46, -44, 92, 88, 27, w * 0.5, 0.7);
  ring(0, -4, 29, 29, w * 1.4); ring(0, -4, 25.5, 25.5, w * 0.6); ring(0, -4, 22, 22, w * 0.4, 0.6);
  frame(-15, 8, 30, 5, 2.5, w); line([[-9, 13], [-11, 48]], w); line([[9, 13], [11, 48]], w); line([[-22, 48], [22, 48]], w * 1.3);
  line([[-62, 48], [62, 48]], w * 0.6, 0.6);
  frame(33, -8, 9, 14, 2, w * 0.7); dot(37.5, -4, 1.4); dot(37.5, 1, 1.4, 0.5);
  g.restore();
}
const arrow = (x1, x2, y, s) => { line([[x1, y], [x2, y]], 0.5); for (const [x, d] of [[x1, 1], [x2, -1]]) line([[x + d * 3, y - 1.4], [x, y], [x + d * 3, y + 1.4]], 0.5); text(s, (x1 + x2) / 2, y - 2, 4, 560, 'center'); };

const PAPER = [
  function device() {
    head('What it is', 'Part 1'); scanner(U / 2, 118, 1.15);
    arrow(47, 163, 184, '840 mm'); line([[47, 178], [47, 187]], 0.4, 0.7); line([[163, 178], [163, 187]], 0.4, 0.7);
    line([[176, 63], [176, 173]], 0.5); text('810', 179, 119, 4, 560);
    mark(17, 203.6, 118); prose(18, 208, 174, 11); foot(1);
  },
  function parts() {
    head('All parts', 'Part 2');
    // the same scanner, pulled apart along one line
    [[50, 92, 25, 30], [82, 106, 21, 26], [108, 117, 16, 20], [134, 128, 21, 26]].forEach(([x, y, rx, ry], i) => { ring(x, y, rx, ry, 1); ring(x + 5, y + 2, rx, ry, 0.5, 0.5); ring(x, y, rx * 0.62, ry * 0.62, i === 2 ? 1.4 : 0.8); });
    line([[22, 80], [188, 151]], 0.35, 0.6); frame(142, 140, 46, 9, 4, 1); line([[158, 149], [155, 176], [181, 176], [177, 149]], 0.9);
    [[50, 62, 40, 56], [82, 80, 84, 60], [108, 97, 118, 72], [134, 102, 150, 80], [182, 140, 190, 118]].forEach(([x, y, a, b], i) => { line([[x, y], [a, b]], 0.5); dot(a, b, 5.4); g.globalCompositeOperation = 'destination-out'; text(String(i + 1), a, b + 2.2, 6, 750, 'center'); g.globalCompositeOperation = 'lighter'; });
    ['Outer shell', 'Coil', 'Inner ring', 'Back plate', 'Table'].forEach((s, i) => { const y = 200 + i * 13; text(String(i + 1), 22, y, 5, 740); text(s, 34, y, 5, 560); text(['steel', 'copper', 'steel', 'glass fibre', 'carbon'][i], 118, y, 5, 460, 'left', 0.8); text(['2', '1', '1', '1', '1'][i], 188, y, 5, 460, 'right'); line([[18, y + 4], [U - 18, y + 4]], 0.35, 0.5); });
    mark(17, 207.4, 176, 8); foot(4);
  },
  function body() {
    head('Clinical test', 'Part 3');
    const half = [[0, 60], [9, 62], [12, 72], [10, 84], [7, 90], [8, 97], [27, 104], [37, 112], [40, 130], [44, 160], [49, 184], [43, 187], [36, 166], [30, 142], [28, 160], [29, 182], [31, 208], [27, 240], [25, 262], [12, 262], [10, 226], [3, 198], [0, 196]];
    g.save(); g.translate(66, 0);
    for (const s of [1, -1]) line(half.map(([x, y]) => [x * s, y]), 1.1);
    for (const s of [1, -1]) { g.save(); g.scale(s, 1); g.globalAlpha = 0.75; g.lineWidth = 0.8; g.beginPath(); g.moveTo(4, 114); g.bezierCurveTo(9, 104, 22, 112, 23, 136); g.bezierCurveTo(23, 148, 10, 146, 6, 142); g.closePath(); g.stroke(); g.restore(); }
    g.globalAlpha = 1; box(-1, 124, 12, 13, 5, 0.9); mark(-32, 116, 64, 30);
    for (const y of [112, 150]) line([[-52, y], [52, y]], 0.6, 0.8);
    g.restore();
    [['Heart', 130], ['Lungs', 118], ['Spine', 168]].forEach(([s, y], i) => { line([[[78, 90, 66][i], y], [124, y]], 0.45); text(s, 127, y + 1.7, 5.4, 640); });
    prose(127, 186, 66, 12, 4, 40); foot(12);
  },
  function heart() {
    head('Heart signal', 'Test 7');
    for (let x = 18; x <= 192; x += 4.35) line([[x, 58], [x, 206]], 0.22, 0.45); for (let y = 58; y <= 206.1; y += 4.35) line([[18, y], [192, y]], 0.22, 0.45);
    const beat = (u) => { const b = (c, w, h) => h * Math.exp(-(((u - c) / w) ** 2)); return b(0.2, 0.035, 0.14) - b(0.34, 0.012, 0.16) + b(0.37, 0.014, 1) - b(0.405, 0.014, 0.3) + b(0.6, 0.05, 0.26); };
    [86, 134, 184].forEach((y, j) => { const p = []; for (let i = 0; i <= 700; i++) { const u = ((i / 700) * (4.4 + j * 0.5) + j * 0.23) % 1; p.push([18 + (174 * i) / 700, y - 24 * beat(u) * (1 - j * 0.14)]); } line(p, 1.15); text(['I', 'II', 'V1'][j], 20, y - 14, 5, 740); });
    mark(18, 110, 174, 27); prose(18, 220, 174, 8, 4.1, 60); foot(27);
  },
  function risk() {
    head('What can go wrong', 'Part 4');
    const c = 17, x0 = 88, y0 = 66;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const k = i + (4 - j); box(x0 + i * c, y0 + j * c, c - 1.4, c - 1.4, 1.5, k > 6 ? 0.85 : k > 4 ? 0.42 : k > 2 ? 0.2 : 0.08); }
    ['Often', 'Now and then', 'Not often', 'Hardly ever', 'Never seen'].forEach((s, j) => text(s, 83, y0 + j * c + 10, 4.4, 560, 'right')); text('How bad is it', x0 + 3 * c, 162, 4.6, 640, 'center');
    [['The table stops too late', 'low'], ['A cable gets warm', 'low'], ['Loud noise', 'low'], ['Somebody trips', 'low'], ['No power', 'none'], ['Wrong name on screen', 'low']].forEach(([a, b], i) => { const y = 182 + i * 14; text(`R${i + 1}`, 20, y, 4.8, 740); text(a, 36, y, 4.8, 520); text(b, 190, y, 4.8, 640, 'right'); line([[18, y + 4.6], [192, y + 4.6]], 0.35, 0.5); });
    mark(17, 189.6, 176, 9); mark(17, 217.6, 176, 9); foot(31);
  },
  function test() {
    head('Heat test', 'Test 2');
    line([[30, 60], [30, 160], [190, 160]], 1); for (let i = 1; i < 6; i++) line([[30, 160 - i * 18], [190, 160 - i * 18]], 0.25, 0.5);
    for (const [h, k, w, a] of [[78, 0.028, 1.6, 1], [56, 0.02, 1.1, 0.75], [30, 0.04, 1.1, 0.5]]) line(Array.from({length: 80}, (_, i) => [30 + i * 2, 160 - h * (1 - Math.exp(-i * 2 * k)) - 0.8 * Math.sin(i * 1.7)]), w, a);
    g.setLineDash([3, 3]); line([[30, 72], [190, 72]], 0.8); g.setLineDash([]); text('limit', 188, 69, 4.4, 640, 'right'); text('0', 30, 167, 4, 500, 'center'); text('60 min', 188, 167, 4, 500, 'right'); text('41 °C', 26, 74, 4, 500, 'right');
    mark(17, 183.6, 140); prose(18, 188, 174, 14, 4.1, 25); foot(38);
  },
  function use() {
    head('How to use it', 'Part 6');
    [0, 1, 2].forEach((i) => { frame(18 + i * 60, 58, 54, 54, 4, 0.9); text(String(i + 1), 23 + i * 60, 69, 8, 760); });
    box(31, 94, 32, 4, 2); dot(37, 88, 4); box(42, 86, 20, 6, 3); // lies down
    ring(105, 86, 16, 16, 1.4); box(90, 90, 34, 3.6, 1.8); dot(98, 85, 3); box(102, 83.4, 16, 5, 2.5); // goes in
    frame(147, 72, 36, 26, 2, 1.2); line([[150, 85], [157, 85], [160, 76], [164, 94], [167, 85], [180, 85]], 1.2); // the picture
    prose(18, 128, 82, 21, 4.1, 10); mark(109, 143.8, 80); mark(109, 150, 62); prose(110, 128, 82, 21, 4.1, 80); foot(44);
  },
  function cables() {
    head('Power', 'Part 5');
    const y = 92;
    line([[24, y], [44, y]], 1); ring(52, y, 8, 8, 1); line([[47, y + 1], [50, y - 3], [54, y + 3], [57, y - 1]], 0.9); line([[60, y], [80, y]], 1); frame(80, y - 9, 26, 18, 2, 1); text('fuse', 93, y + 1.6, 4.6, 600, 'center'); line([[106, y], [126, y]], 1); frame(126, y - 14, 34, 28, 2, 1.2); text('main', 143, y + 1.8, 5.4, 700, 'center'); line([[160, y], [186, y]], 1);
    line([[143, y + 14], [143, 132], [60, 132], [60, 146]], 1); line([[143, 132], [143, 146]], 1); dot(143, 132, 1.8);
    [[60, 'table'], [143, 'coil']].forEach(([x, s]) => { line([[x, 146], ...Array.from({length: 7}, (_, i) => [x + (i % 2 ? 6 : -6), 149 + i * 3]), [x, 170], [x, 180]], 1); text(s, x + 11, 160, 5, 640); line([[x - 8, 180], [x + 8, 180]], 1.2); line([[x - 5, 183], [x + 5, 183]], 1); line([[x - 2, 186], [x + 2, 186]], 0.9); });
    mark(17, 207.5, 100); prose(18, 212, 174, 10, 4.1, 45); foot(52);
  },
  function words() { head('Cleaning', 'Part 7'); mark(17, 71.8, 74); mark(17, 78, 60); prose(18, 64, 82, 33, 4.1, 5); prose(110, 64, 82, 20, 4.1, 95); frame(110, 196, 82, 62, 3, 0.9); line([[151, 210], [151, 232]], 3.4); dot(151, 241, 2.4); line([[151, 201], [178, 250], [124, 250]], 1.4, 1, true); foot(60); },
  function answers() {
    head('Questions and answers', 'Part 8');
    for (let i = 0; i < 6; i++) { const y = 62 + i * 36; frame(18, y, 7, 7, 1.4, 0.9); line([[19.6, y + 3.6], [21.2, y + 5.4], [24, y + 1.6]], 1.1); text(['Is it safe to touch?', 'Can it fall over?', 'Who may switch it on?', 'What if the power fails?', 'Does it get warm?', 'How is it cleaned?'][i], 30, y + 5.6, 5.6, 680); prose(30, y + 14, 162, 3, 4.1, i * 17); if (i === 1 || i === 4) mark(29, y + 9.8, 120); }
    foot(66);
  },
];

// ── the films: light on dark, soft like a real scan ─────────────────────────────────────────────────────────────────
const soft = (draw, wide, steps = 7, a = 0.13) => { for (let i = steps; i > 0; i--) { g.globalAlpha = a; g.lineWidth = (wide * i) / steps; draw(); } g.globalAlpha = 1; };
const glow = (x, y, rx, ry, a, turn = 0) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(255,0,0,${a})`); q.addColorStop(0.65, `rgba(255,0,0,${a * 0.75})`); q.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
/** A bone: thick at both ends, brighter at the edge than in the middle. */
function bone(x1, y1, x2, y2, w, a = 0.17) {
  const path = () => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  g.strokeStyle = INK; g.lineCap = 'round';
  soft(path, w * 2.1, 5, a * 0.35); soft(path, w, 5, a);
  const l = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / l, ny = (x2 - x1) / l;
  for (const s of [-1, 1]) { g.globalAlpha = 0.5; g.lineWidth = w * 0.16; g.beginPath(); g.moveTo(x1 + nx * w * 0.42 * s, y1 + ny * w * 0.42 * s); g.quadraticCurveTo((x1 + x2) / 2 + nx * w * 0.26 * s, (y1 + y2) / 2 + ny * w * 0.26 * s, x2 + nx * w * 0.42 * s, y2 + ny * w * 0.42 * s); g.stroke(); }
  g.globalAlpha = 1; glow(x1, y1, w * 0.72, w * 0.62, 0.42); glow(x2, y2, w * 0.72, w * 0.62, 0.42);
}
/** One slice through a head: the bright ring of the skull, folds, and the two dark rooms in the middle. */
function slice(x, y, r, k) {
  glow(x, y, r * 1.02, r * 1.2, 0.34);
  g.strokeStyle = INK; g.lineCap = 'round';
  soft(() => { g.beginPath(); g.ellipse(x, y, r * 0.86, r * 1.04, 0, 0, 7); g.stroke(); }, r * 0.17, 5, 0.26);
  for (let i = 0; i < 46; i++) { // folds, mirrored
    const a = -1.45 + (2.9 * ((i * 0.618) % 1)), q = 0.42 + 0.34 * ((i * 0.38) % 1);
    for (const s of [-1, 1]) { const px = x + s * Math.cos(a) * r * q * 0.86, py = y + Math.sin(a) * r * q * 1.08; g.globalAlpha = 0.16 + 0.1 * (i % 3); g.lineWidth = r * 0.035; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + s * r * 0.1, py + r * 0.05 * Math.sin(i), px + s * r * 0.1 * Math.cos(a + i), py + r * 0.12 * Math.sin(a + i * 2)); g.stroke(); }
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-out';
  for (const s of [-1, 1]) { g.save(); g.translate(x + s * r * 0.13, y - r * 0.06); g.rotate(s * -0.3); g.globalAlpha = 0.8; g.beginPath(); g.ellipse(0, 0, r * 0.07 * (0.6 + k), r * 0.3 * (0.5 + k * 0.6), 0, 0, 7); g.fill(); g.restore(); }
  g.globalAlpha = 0.6; g.fillRect(x - r * 0.012, y - r * 0.92, r * 0.024, r * 0.5); g.fillRect(x - r * 0.012, y + r * 0.42, r * 0.024, r * 0.5);
  g.globalAlpha = 1; g.globalCompositeOperation = 'lighter';
}
const label = (s, n) => { text(s, 14, 20, 6, 640, 'left', 0.8); text(n, U - 14, 20, 6, 640, 'right', 0.8); text('S1', 14, 286, 6, 640, 'left', 0.6); };
const FILMS = [
  function head1() { slice(U / 2, 152, 84, 0.8); label('HEAD', '14 / 32'); },
  function hand() {
    glow(108, 170, 78, 100, 0.13); glow(108, 200, 56, 66, 0.16);
    // each finger: from the wrist to the tip
    [[[88, 226], [66, 176], [50, 128], [41, 98], [36, 78]], [[98, 222], [88, 162], [80, 106], [76, 70], [74, 47]], [[108, 221], [110, 158], [112, 98], [113, 58], [114, 34]], [[118, 223], [131, 164], [141, 108], [146, 74], [149, 52]]].forEach((f, j) => { for (let i = 0; i < 4; i++) { const [a, b] = [f[i], f[i + 1]], q = 0.055; bone(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, b[0] - (b[0] - a[0]) * q, b[1] - (b[1] - a[1]) * q, 10.5 - i * 1.8 - (j === 0 ? 1.4 : 0)); } });
    bone(128, 230, 152, 200, 11); bone(156, 195, 171, 168, 10); bone(173, 163, 181, 142, 8);
    [[92, 238], [104, 236], [116, 237], [127, 241], [97, 250], [110, 250], [122, 252]].forEach(([x, y], i) => { glow(x, y, 8.4, 7.4, 0.5, i); g.globalAlpha = 0.4; g.strokeStyle = INK; g.lineWidth = 0.9; g.beginPath(); g.ellipse(x, y, 6, 5.2, i, 0, 7); g.stroke(); });
    bone(98, 268, 96, 310, 15); bone(122, 268, 125, 310, 13); label('HAND', 'left');
  },
  function chest() {
    glow(U / 2, 170, 100, 150, 0.2); glow(U / 2, 60, 34, 70, 0.3);
    g.strokeStyle = INK; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const y = 74 + i * 19, w = 52 + 26 * Math.sin(((i + 1.5) / 10.5) * Math.PI) + i * 1.6; soft(() => { g.beginPath(); g.moveTo(U / 2 + s * 8, y); g.bezierCurveTo(U / 2 + s * w * 0.8, y - 16, U / 2 + s * w * 1.24, y + 8, U / 2 + s * w * 0.98, y + 40); g.stroke(); }, 6.4, 4, 0.115); }
    for (let i = 0; i < 15; i++) { box(U / 2 - 7.5, 46 + i * 15, 15, 11.4, 3, 0.34); box(U / 2 - 2, 48 + i * 15, 4, 8, 2, 0.24); }
    glow(U / 2 + 22, 196, 40, 46, 0.42, 0.5); for (const s of [-1, 1]) bone(U / 2 + s * 12, 62, U / 2 + s * 76, 50, 7.5, 0.13);
    glow(U / 2 - 40, 268, 62, 40, 0.34); glow(U / 2 + 44, 276, 54, 34, 0.28); label('CHEST', 'front');
  },
  function slices() { for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) slice(41 + i * 64, 62 + j * 64, 24 + 4 * Math.sin(((j * 3 + i + 1) / 13) * Math.PI), 0.2 + 0.7 * Math.sin(((j * 3 + i + 1) / 13) * Math.PI)); label('HEAD', '1 to 12'); },
  function knee() {
    glow(U / 2, 150, 62, 170, 0.2); bone(112, -20, 108, 118, 30, 0.13); glow(86, 126, 27, 24, 0.42); glow(126, 126, 27, 24, 0.42); bone(106, 172, 108, 330, 26, 0.13); glow(86, 164, 28, 15, 0.42); glow(126, 164, 28, 15, 0.42); bone(148, 186, 144, 330, 10, 0.15); glow(106, 108, 19, 21, 0.36); label('KNEE', 'right');
  },
  function empty() {},
];
export const KINDS = PAPER.length;

const cell = (ctx, draw, x, y, w, h) => {
  g = ctx;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.scale(w / U, h / V);
  g.globalCompositeOperation = 'lighter';
  draw();
  g.restore();
};
/** All pages in one canvas, COLS by ROWS. */
export function drawAtlas(w = 512, lang = 'en') {
  say = lang === 'nl' ? dutch : (s) => s; WORDS = lang === 'nl' ? PROSE.split(' ') : ENGLISH;
  const h = Math.round((w * V) / U / 4) * 4, c = document.createElement('canvas');
  c.width = w * COLS; c.height = h * ROWS;
  const ctx = c.getContext('2d', {willReadFrequently: true});
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height);
  [...PAPER, ...FILMS].forEach((draw, i) => cell(ctx, draw, (i % COLS) * w, Math.floor(i / COLS) * h, w, h));
  return c;
}
