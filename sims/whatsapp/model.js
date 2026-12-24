// The truth behind the picture: one hundred conversations, 55 solved, 45 for a person. The same list moves the messages
// and gives the numbers under the picture, so the two can never disagree. When each thing happens is staged.
import {numberCells} from '../shared-cards/number.js';
import {clamp, mix, rng} from '../shared-cards/util.js';
import {ANSWER, EXTEND, FREE, PASS, PERSON} from './texts.js';
import {CARS, DAY, HERO, HOUSES, PLATE, facade, dayAt, place, turnOf, windowsOf} from './town.js';

export const TOTAL = {all: 100, solved: 55, person: 45};

// The story, in seconds. One loop.
export const T = {
  type: 0.95, // three drops become three dots: the agent is typing
  check: 1.25, // it looks at the days of the booking
  flip: 2.45, // the answer
  drop: 3.7,
  set: 4.15, // the answer has become a day
  rain: 4.35, // everybody else
  stop: 8.3, // the rain stops in the air
  face: 8.75, // all messages turn to you
  dots: 9.55,
  flipAll: 11.0,
  flipped: 12.3,
  part: 12.6, // what the agent cannot solve steps aside
  go: 13.5, // the rain falls on
  landed: 16.2,
  desk: 15.2, // the first one reaches the person
  desked: 18.4,
  rise: 17.7,
  last: 21.3, // the last but one block of the number
  done: 22.2,
  open: 24.6,
  loop: 26.6,
};

/** 55% out of exactly 55 blocks, one deep: 20 + 20 for the fives, and 15 for the %: two dots of four and a stroke of seven. */
export function cells55() {
  const cells = numberCells('55 ', {deep: 1}), left = Math.min(...cells.map((c) => c.x)), r = rng(15), lean = 0.46;
  const add = (x, y, roll = 0) => cells.push({x: left + 12 + x, y, z: 0, k: r(), tone: r() * 2 - 1, turn: (r() - 0.5) * 0.045, roll});
  for (const [x, y] of [[0, 6], [4.3, 0]]) for (const i of [0, 1]) for (const j of [0, 1]) add(x + i, y + j);
  for (let i = 0; i < 7; i++) add(2.65 + (i - 3) * 1.09 * Math.sin(lean), 3.45 + (i - 3) * 1.09 * Math.cos(lean), -lean);
  for (const c of cells) c.x -= left + 8.65; // the middle at 0
  cells.sort((a, b) => a.y - b.y || a.k - b.k);
  // the last one to fall: the top corner of the second 5, in the middle of the picture
  cells.push(...cells.splice(cells.findIndex((c) => c.y === 7 && Math.abs(c.x - 1.35) < 0.01), 1));
  return cells;
}

const R = rng(100), P = PLATE.h;
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** What a solved message becomes: a day next to a car, or a window. In world units. */
function targets() {
  const days = CARS.map((c) => { const n = c.days || 5, [x, z] = place(...dayAt(c, n)); return {what: c.days ? 'extend' : 'free', car: c.i, day: n, x, y: P + 0.03 + DAY.high / 2, z, turn: c.turn, box: [DAY.size / 2, DAY.size / 2, DAY.high / 2]}; });
  const all = []; HOUSES.forEach((h, k) => windowsOf(h).forEach((w) => { const [x, z] = place(...facade(h, w.u, 0.014)), [ox, oz] = place(...facade(h, w.u, 0.42)); all.push({what: 'answer', house: k, x, y: P + w.y, z, ox, oz, row: h.row, yaw: turnOf(h.row), box: [w.w / 2 + 0.006, w.h / 2 + 0.006, 0.012]}); }));
  // spread over the two rows: every window as far from the others as it can be
  const windows = [], from = shuffle(all);
  while (windows.length < ANSWER.length) { let best = 0, far = -1; from.forEach((w, i) => { const d = Math.min(9, ...windows.map((o) => Math.hypot(w.x - o.x, (w.y - o.y) * 1.2, w.z - o.z))); if (d > far) { far = d; best = i; } }); windows.push(from.splice(best, 1)[0]); }
  return {days, windows};
}

/** The hundred messages; number 0 is the one of the opening. narrow: a phone held upright sees less at the sides. */
export function createMessages(narrow) {
  const {days, windows} = targets(), list = [], ext = days.filter((d) => d.what === 'extend'), free = days.filter((d) => d.what === 'free');
  ext.sort((a, b) => (b.car === HERO) - (a.car === HERO));
  EXTEND.forEach(([q, a], i) => list.push({q, a, solved: true, goal: ext[i]}));
  FREE.forEach(([q, a], i) => list.push({q, a, solved: true, goal: free[i]}));
  ANSWER.forEach(([q, a], i) => list.push({q, a, solved: true, goal: windows[i]}));
  PERSON.forEach((q, i) => list.push({q, a: PASS[i % 2 ? 'nl' : 'en'][Math.floor(i / 2) % 3], solved: false, goal: {what: 'person'}}));
  const r = rng(7), reach = narrow ? 2.1 : 3.5;
  list.forEach((m, i) => Object.assign(m, {i, r: r(), r2: r(), r3: r(), r4: r(), tone: r() * 2 - 1}));

  // Where each one hangs when the rain stops. A solved one hangs above the place it is for, so it only has to fall. Heights
  // are chosen so that, seen from the camera, the messages cover each other as little as possible.
  const el = 0.16, view = (x, y, z) => [x, y * Math.cos(el) - z * Math.sin(el)], put = [];
  const free2 = (x, y, z) => { const [a, b] = view(x, y, z); let d = 9; for (const o of put) d = Math.min(d, Math.hypot((a - o[0]) / 0.86, (b - o[1]) / 0.4)); return d; };
  const low = narrow ? 1.25 : 1.15, high = narrow ? 5.3 : 3.85;
  for (const m of [...list].sort((a, b) => (b.solved - a.solved) || a.r - b.r)) {
    if (m.i === 0) { const c = CARS[HERO], [x, z] = place(c.x - 0.02, c.z - 0.06); m.hang = [x, P + 0.6, z]; continue; }
    let best = -1;
    for (let k = 0; k < 40; k++) {
      let x, z;
      const y = mix(low, high, r());
      if (m.solved) [x, z] = m.goal.ox === undefined ? [m.goal.x + (r() - 0.5) * 0.3, m.goal.z + (r() - 0.5) * 0.3] : [m.goal.ox + (r() - 0.5) * 0.2, m.goal.oz + (r() - 0.5) * 0.2];
      else { x = (r() * 2 - 1) * reach; z = mix(-1.6, 2.9, r()); }
      const d = free2(x, y, z) - (m.solved ? 0 : 0.12 * Math.abs(x) / reach);
      if (d > best) { best = d; m.hang = [x, y, z]; }
    }
    put.push(view(...m.hang));
  }

  // the wave of answers runs over the sky from the left to the right, and the landings over the town the same way
  const cells = cells55(), solved = list.filter((m) => m.solved && m.i), others = list.filter((m) => !m.solved);
  for (const m of list) { m.speed = Math.max(mix(0.95, 3.3, m.r ** 1.4), (6.4 - m.hang[1]) / (T.stop - T.rain)); // each comes in from above the picture
     m.flip = m.i ? T.flipAll + (T.flipped - T.flipAll - 0.6) * clamp((m.hang[0] + 3.4) / 6.8) + 0.12 * m.r2 : T.flip; m.spin = [(m.r2 - 0.5) * 1.5, (m.r3 - 0.5) * 2.3, (m.r4 - 0.5) * 0.7]; }
  solved.sort((a, b) => a.goal.x + 0.5 * a.r - b.goal.x - 0.5 * b.r).forEach((m, k) => { m.land = mix(T.go + 0.55, T.landed, k / (solved.length - 1)); m.go = m.land - 0.55 - 0.1 * m.r3; });
  Object.assign(list[0], {go: T.drop, land: T.set});
  others.sort((a, b) => b.hang[0] - a.hang[0]).forEach((m, k) => { m.queue = k; m.go = T.part; m.land = mix(T.desk, T.desked, k / (others.length - 1)); });
  // the number, from the floor up; the message of the opening is the last block
  const order = [...solved].sort((a, b) => a.r2 - b.r2);
  [...order, list[0]].forEach((m, k) => { m.cell = cells[k]; m.end = k === order.length ? T.done : mix(T.rise + 1.4, T.last, k / (order.length - 1)); });
  return {list, cells, solved: [list[0], ...solved], others};
}

export const countsAt = (list, t) => ({solved: list.filter((m) => m.solved && m.land <= t).length, person: list.filter((m) => !m.solved && m.land <= t).length});
