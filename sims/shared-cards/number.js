// The signature of the set: every film ends with its own number, built from the things the visitor just watched. The
// number stands on the floor in the middle, five by eight cells per sign and two cells deep. The rest of the picture sinks
// into the paper, the last piece hangs for a moment and falls alone, and when it lands the number jumps once, feet first.
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {clamp, easeInOut, rng, smooth} from './util.js';

export const CUBE = 0.215, CELL = 0.225; // a cube, and the room it takes
const SIGNS = {
  0: ['#####', '#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '#####'],
  1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  2: ['#####', '....#', '....#', '....#', '#####', '#....', '#....', '#####'],
  3: ['#####', '....#', '....#', '.####', '....#', '....#', '....#', '#####'],
  4: ['#...#', '#...#', '#...#', '#...#', '#####', '....#', '....#', '....#'],
  5: ['#####', '#....', '#....', '#####', '....#', '....#', '....#', '#####'],
  6: ['#####', '#....', '#....', '#####', '#...#', '#...#', '#...#', '#####'],
  7: ['#####', '....#', '....#', '...#.', '...#.', '..#..', '..#..', '..#..'],
  8: ['#####', '#...#', '#...#', '#####', '#...#', '#...#', '#...#', '#####'],
  9: ['#####', '#...#', '#...#', '#...#', '#####', '....#', '....#', '#####'],
  '%': ['##..#', '##..#', '...#.', '...#.', '.#...', '.#...', '#..##', '#..##'],
  '/': ['....#', '....#', '...#.', '...#.', '.#...', '.#...', '#....', '#....'],
  W: ['#...#', '#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#....', '#####'],
  K: ['#...#', '#..#.', '#.#..', '##...', '##...', '#.#..', '#..#.', '#...#'],
  ' ': ['..', '..', '..', '..', '..', '..', '..', '..'],
};

/**
 * The places of the pieces, from the floor up: {x, y, z, tone, turn}, x around the middle, y from 0, all
 * three in cells; tone (-1 to 1) and turn (radians) are the small differences between real pieces. "90" two deep is
 * exactly 90 places. deep = 1 or 2. The list also has .width, in world units.
 */
export function numberCells(text, {deep = 2, seed = 9} = {}) {
  const R = rng(seed), out = [];
  let left = 0;
  for (const sign of text) {
    const rows = SIGNS[sign];
    rows.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') for (let z = 0; z < deep; z++) out.push({x: left + i, y: 7 - j, z: z - (deep - 1) / 2, k: R(), tone: R() * 2 - 1, turn: (R() - 0.5) * 0.045}); }));
    left += rows[0].length + 1;
  }
  for (const c of out) c.x -= (left - 2) / 2;
  out.sort((a, b) => a.y - b.y || a.k - b.k);
  // the very last place is in front, at the top right: everybody sees it fall
  const front = (deep - 1) / 2, last = out.reduce((b, c, i) => (c.y === 7 && c.z === front && (b < 0 || c.x > out[b].x) ? i : b), -1);
  out.push(...out.splice(last, 1));
  out.width = (left - 1) * CELL;
  return out;
}

/** The shape of a piece: a glazed block with a fine edge that catches the light. */
export const pieceShape = (size = CUBE) => new RoundedBoxGeometry(size, size, size, 3, size * 0.085);
/** The colour of a piece with its own small difference. */
export const tint = (color, tone) => color.multiplyScalar(1 + 0.075 * tone);
/** The size of a piece s seconds after it landed: it swells a little and settles. */
export const landed = (s) => (s > 0 ? 1 + 0.32 * Math.exp(-8 * s) * Math.cos(20 * s) : 1);
/** How far a piece in row y is off the floor, s seconds after the last one landed. */
export const jump = (s, y) => { const h = s - 0.02 * y; return h > 0 && h < 0.5 ? 0.13 * Math.sin((Math.PI * h) / 0.5) * (1 + 0.12 * y) : 0; };
/** The shake of the camera when the last piece lands (for view.place). */
export const thud = (s) => (s > 0 && s < 0.7 ? -0.07 * Math.exp(-7 * s) * Math.sin(30 * s) : 0);
/** The last piece: 0 to 1 over its fall. It hangs for a moment before it drops. */
export const lastFall = (x) => (x < 0.55 ? 0.12 * easeInOut(x / 0.55) : 0.12 + 0.88 * clamp((x - 0.55) / 0.45) ** 2.2);
/** How far the clear air has closed (for studio.alone): just before the last piece lands, until the film moves on. */
export const curtain = (t, land, open) => smooth(land - 1.1, land - 0.2, t) * (1 - smooth(open, open + 0.9, t));
/** The radius of the clear air round a number of this width. */
export const clearRadius = (width) => width / 2 + 0.7;
/** What the camera sees at the end, as part of a key: low, from the front, and the number fills half the height. */
export const ending = (narrow, width) => (narrow ? {w: Math.max(3.4, width * 1.28), h: 4.2, up: 0.13} : {w: Math.max(5.6, width * 1.5), h: 3.5, up: 0.13});
