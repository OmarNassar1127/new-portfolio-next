// The plan of the town and of the phone it stands on: where every house, window, car and tree is. Pure data; city.js builds
// it. The plan has its own directions: X over the width of the phone, Z along it, towards the end you would hold.
import {rng} from '../shared-cards/util.js';

export const TURN = -0.74, FLOOR = -0.24; // the paper lies lower than the town: the thickness of the phone
/** The phone the town stands on: it lies on its back, the top half of its screen is the map, the bottom half the chat. */
export const PLATE = {h: 0.15, x: 2.78, z0: -2.78, z1: 8.5, r: 0.62, rim: 0.1, sheet: 3.72};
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

/**
 * Cars in their bays. job: what happens with it. `extend`: the booking gets a day longer; `free`: a free car is found;
 * `from` and `to`: a booking moves to another car; `door` and `zone`: the trip can't end yet.
 * days: how long the booking is before the question.
 */
export const CARS = [];
const JOBS = ['extend', 'free', 'from', 'to', 'extend', 'extend', 'from', 'to', 'extend', 'door', 'free', 'extend', 'to', 'from', 'free', 'extend', 'extend', 'free', 'extend', 'extend', 'extend'];
const car = (x, z, turn, job = JOBS[CARS.length]) => CARS.push({i: CARS.length, x, z, turn, job, days: job === 'free' || job === 'to' || job === 'zone' ? 0 : 2 + Math.floor(R() * 3), tone: R()});
for (const [z, xs] of [[1.78, [-0.62, -0.02, 0.58, 1.18, 1.78]], [0.72, [-0.62, -0.02, 0.58, 1.18, 1.78, 2.38]], [-0.34, [-0.62, -0.02, 0.58, 1.18]]]) for (const x of xs) car(x, z, 0);
for (const x of [-0.75, 0.25, 1.25]) car(x, -1.33, Math.PI / 2);
for (const z of [-0.6, 0.4, 1.4]) car(-1.33, z, 0);
export const ZONE = 2.86, BACK = 0.79; // the edge of the zone, and how far those two drive to be in it again
for (const x of [-0.32, 0.88]) car(x, 3.27, Math.PI, 'zone');
export const HERO = 4; // the car of the opening: the front corner of the square, nothing stands before it
CARS[HERO].days = 4;
/** The bookings that change car: [from, to]. */
export const SWAPS = [];
{ const from = CARS.filter((c) => c.job === 'from'); for (const to of CARS.filter((c) => c.job === 'to')) { from.sort((p, q) => Math.hypot(p.x - to.x, p.z - to.z) - Math.hypot(q.x - to.x, q.z - to.z)); SWAPS.push([from.shift().i, to.i]); } }
/** Two empty bays, three posts to charge at. */
export const BAYS = [[1.78, -0.34], [2.38, -0.34]], POSTS = [[1.5, -0.86], [2.06, -0.86], [2.6, -0.86]], POST = 0.4;
/** Where day n of a car lies on the ground (plan): Monday at the nose, so the week reads from left to right. */
export function dayAt(c, n) { const s = Math.sin(c.turn), k = Math.cos(c.turn), a = (3 - n) * DAY.step, b = 0.232; return [c.x + b * k + a * s, c.z - b * s + a * k]; }

export const DESK = {x: 4.15, z: 0.95, w: 1.15, d: 0.98}; // the person sits next to the phone, not in it
export const TREES = [[-1.02, -1.02, 1.1], [0.72, -1.0, 0.85], [-1.0, 0.95, 0.9], [-1.0, 2.35, 1.0], [1.75, -1.02, 0.95]];
export const LAMPS = [[-1.02, -0.1], [-0.1, -1.02], [-1.02, 1.7], [1.32, -1.02]];
