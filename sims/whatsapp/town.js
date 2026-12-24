// The plan of the town: where every house, window, car and tree stands. Pure data; city.js builds it. The plan is drawn in
// its own directions (X along the right row of houses, Z along the left row) and stands turned on the plate.
import {mix, rng} from '../shared-cards/util.js';

export const PLATE = {r: 3.5, h: 0.15}, TURN = -0.74;
export const DAY = {size: 0.092, step: 0.105, high: 0.03, count: 7}; // a tile of a booking: one day
const ca = Math.cos(TURN), sa = Math.sin(TURN);
/** From the plan to the world. */
export const place = (x, z) => [x * ca + z * sa, -x * sa + z * ca];

const R = rng(1953);
export const FRONT = -1.72; // the line of the facades, in both rows
const SHAPES = ['step', 'neck', 'bell', 'spout', 'flat'];
/** x: middle along the row; row 0 looks along +Z, row 1 along +X. */
function row(which, from, to, order) {
  const out = [];
  let x = from, i = 0;
  while (x < to - 0.3) {
    let w = 0.37 + 0.11 * R();
    if (to - x - w < 0.34) w = Math.min(0.56, to - x);
    const floors = R() < 0.4 ? 4 : 3, h = 0.24 + floors * 0.2 + R() * 0.07;
    out.push({row: which, x: x + w / 2, w: w - 0.006, h, d: 0.62 + 0.06 * R(), floors, cols: w > 0.44 ? 3 : 2, shape: SHAPES[order[i % order.length]], tone: R(), seed: R()});
    x += w; i++;
  }
  return out;
}
export const HOUSES = [...row(0, -1.42, 2.42, [1, 0, 3, 2, 4, 0, 1, 2, 3]), ...row(1, -1.42, 2.42, [2, 3, 0, 4, 1, 3, 2, 0, 1])];
/** From a house to the plan: u along the facade, v out of it. */
export const facade = (h, u, v = 0) => (h.row ? [FRONT + v, h.x - u] : [h.x + u, FRONT + v]);
export const turnOf = (rowNo) => TURN + (rowNo ? Math.PI / 2 : 0);

/** The windows of a house: {u, y, w, h} on its facade, y from the pavement. */
export function windowsOf(h) {
  const out = [], pitch = h.w / h.cols;
  for (let f = 1; f <= h.floors; f++) for (let c = 0; c < h.cols; c++) out.push({u: (c - (h.cols - 1) / 2) * pitch * 0.92, y: 0.3 + (f - 1) * 0.2 + (0.055 * (4 - f)) / 8, w: Math.min(0.1, pitch * 0.56), h: 0.145 - 0.012 * f, floor: f});
  return out;
}

/** Cars in their bays. `days`: how long the booking is before the message; a free one has none. */
export const CARS = [];
const car = (x, z, turn, extra = {}) => CARS.push({i: CARS.length, x, z, turn, days: 2 + Math.floor(R() * 3), tone: R(), ...extra});
for (const [z, xs] of [[1.78, [-0.62, -0.02, 0.58, 1.18, 1.78]], [0.72, [-0.62, -0.02, 0.58, 1.18, 1.78, 2.38]], [-0.34, [-0.62, -0.02, 0.58, 1.18]]]) for (const x of xs) car(x, z, 0);
for (const x of [-0.75, 0.25, 1.25]) car(x, -1.33, Math.PI / 2);
for (const z of [-0.6, 0.4, 1.4]) car(-1.33, z, 0);
export const HERO = 2; // the car of the opening: front row, in the middle
CARS[HERO].days = 4;
[4, 7, 10, 12, 15, 18].forEach((i) => { CARS[i].days = 0; });
/** Where day n of a car lies on the ground (plan), and which way its strip runs. */
export function dayAt(c, n) { const s = Math.sin(c.turn), k = Math.cos(c.turn), a = (n - 3) * DAY.step, b = 0.232; return [c.x + b * k + a * s, c.z - b * s + a * k]; }

export const DESK = {x: 2.42, z: -0.62, w: 1.15, d: 0.98};
export const TREES = [[-1.02, -1.02, 1.1], [0.72, -1.0, 0.85], [-1.0, 0.95, 0.9], [-1.0, 2.35, 1.0], [2.75, 1.45, 0.95], [0.3, 2.72, 0.85], [1.75, -1.02, 0.95]];
export const LAMPS = [[-1.02, -0.1], [-0.1, -1.02], [-1.02, 1.7], [1.32, -1.02], [1.5, 2.4], [2.72, 0.2]];
/** The street, for the cars that drive: up along the left row and away along the right one. */
export const street = (s) => { const r = 0.28, a = -1.38 + 0.18, leg = 3.2; if (s < leg) return [a, 2.9 - s, Math.PI]; const q = (s - leg) / (r * Math.PI / 2); if (q < 1) { const t = q * Math.PI / 2; return [a + r - r * Math.cos(t), -0.3 - r * Math.sin(t), Math.PI - t]; } return [a + r + (s - leg - r * Math.PI / 2), -0.3 - r, Math.PI / 2]; };
export {mix};
