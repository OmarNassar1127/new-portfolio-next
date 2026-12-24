// The facts and the bookkeeping of the film. The one real number is 73 (data/projects.ts). The customer and the invoice are
// made up: EUR 1,200 for a month of car rental, split into as many equal payments as the last 12 payments give reason for.
import {T} from './film.js';
import {rng} from '../shared-cards/util.js';

export const AMOUNT = 1200, HISTORY = 12, SAVED = 73;
/** pieces, columns, rows: by how many of the last 12 payments came late. Every one divides 1,200. */
export const LEVELS = [[1, 1, 1], [2, 1, 2], [3, 1, 3], [4, 2, 2], [6, 2, 3], [8, 2, 4], [10, 2, 5], [12, 3, 4], [15, 3, 5], [16, 4, 4], [20, 4, 5], [24, 4, 6], [30, 5, 6]];
export const piecesFor = (late) => LEVELS[late][0], euro = (late) => AMOUNT / LEVELS[late][0];
export const FILM_LATE = 11;

export const SLAB = {w: 1, h: 1.414, d: 0.15, y: 0.98}; // an A4 sheet, 15 cm thick; y: its middle
export const PITCH = 1.5, NEXT = 12; // invoices on the track; the 12th is the first one of the next loop
/** How often each customer on the track paid late. 0: always on time, left alone. */
const HABITS = [FILM_LATE, 12, 0, 10, 0, 8, 0, 5, 0, 0, 0, 0];
export const lateOf = (m) => HABITS[((m % NEXT) + NEXT) % NEXT];

// the second half: the hammer in real time, one strike per swing
const FIRST = T.thaw + T.beat * 0.96;
export const STRIKES = [1, 3, 5, 7].map((slab, i) => ({slab, late: lateOf(slab), at: FIRST + i * T.beat, dir: i % 2 ? 1 : -1}));
export const LAST = STRIKES.at(-1).at;

// The number: coins stacked and rolled up, the way a bank keeps them. Every stroke is one roll, and all rolls together are
// exactly 73 coins: 8 + 13 for the 7, 15 + 6 + 4 + 6 for the 3, 15 + 3 + 3 for the percent sign.
export const COIN = 0.15, DEEP = 0.136, HIGH = 15 * DEEP; // radius and thickness of a coin in the number; how high it stands
const A = 8 * DEEP + 0.3, B = A + 6 * DEEP + 0.13, C = B + 0.15 + 0.3, SIDE = Math.PI / 2;
const DOT = 0.2; // the two dots of the percent sign are bigger coins that look at you
/** x, y of the middle of its first end, how far it leans to the right (null: it lies towards the viewer), coins. */
const ROLLS = [
  [0, HIGH - COIN, SIDE, 8], [0.41, 0.045, 0.297, 13],
  [B, 0, 0, 15], [A, HIGH - COIN, SIDE, 6], [A + 2 * DEEP, HIGH / 2, SIDE, 4], [A, COIN, SIDE, 6],
  [C + 0.24, 0.05, 0.349, 15], [C + DOT, HIGH - DOT, null, 3], [C + 1.0, DOT, null, 3],
];
export const NUMBER = (() => {
  const R = rng(4), out = [], width = C + 1.17;
  ROLLS.forEach(([x, y, lean, n], roll) => { for (let i = 0; i < n; i++) out.push({roll, x: x + (lean ? Math.sin(lean) * (i + 0.5) * DEEP : 0) - width / 2, y: y + (lean === null ? 0 : Math.cos(lean) * (i + 0.5) * DEEP), z: lean === null ? (i - 1) * DEEP : 0, r: lean === null ? DOT : COIN, lean, k: R(), turn: R() * 6.28, tone: R() * 2 - 1, slip: [(R() - 0.5) * 0.012, (R() - 0.5) * 0.012]}); });
  out.sort((a, b) => a.y - b.y + (a.k - b.k) * 0.25 || a.x - b.x);
  for (const r of ROLLS.keys()) { const at = out.map((c, i) => (c.roll === r ? i : -1)).filter((i) => i >= 0), sorted = at.map((i) => out[i]).sort((a, b) => a.y - b.y || a.x - b.x || a.z - b.z); at.forEach((i, k) => { out[i] = sorted[k]; }); } // each roll grows from one end
  // the very last one closes the tall stack of the 3: it falls from the air, flat on top
  out.push(...out.splice(out.reduce((b, c, i) => (c.roll === 2 && (b < 0 || c.y > out[b].y) ? i : b), -1), 1));
  out.width = width;
  return out;
})();
/** When coin i of the number is in its place. */
export const landsAt = NUMBER.map((c, i) => (i === NUMBER.length - 1 ? T.land : LAST - 0.75 + 2.35 * (i / (NUMBER.length - 2)) ** 0.9 + c.k * 0.1));
/** What the card shows under the picture at time t: the result, except while the number is being built. */
export const countsAt = (t) => ({less: t < FIRST || t > T.land ? SAVED : landsAt.filter((l) => l <= t).length});
