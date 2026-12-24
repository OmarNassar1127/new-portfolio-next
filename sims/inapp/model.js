// The truth behind the picture: one hundred questions, 73 solved, 27 for a person. The same list moves the messages and
// gives the numbers under the picture, so the two can never disagree. When each thing happens is staged.
import {clamp, mix, rng} from '../shared-cards/util.js';
import {EMAIL, EXTEND, FIRST, FREE, INVOICE, PERSON, READ, REASON, SPOT, SWAP} from './texts.js';
import {BACK, BAYS, CARS, DAY, HERO, HOUSES, PLATE, POST, POSTS, SWAPS, dayAt, facade, place, turnOf, windowsOf} from './town.js';

export const TOTAL = {all: 100, solved: 73, person: 27};

// The story, in seconds. One loop.
export const T = {
  fly: 1.3, // the question leaves the chat and flies to the car
  type: 2.1, // the three dots of the agent hop after it: it is typing
  check: 2.75, // it looks at the days of the booking
  flip: 4.0, // the answer
  drop: 5.2,
  set: 5.65, // the answer has become a day
  rain: 5.85, // everybody else
  stop: 9.6, // the rain stops in the air
  face: 10.05, // all messages turn to you
  dots: 10.8,
  flipAll: 12.2,
  flipped: 13.5,
  part: 13.8, // what needs a person becomes a letter and steps aside
  go: 14.7, // the rain falls on
  landed: 17.9,
  desk: 17.0, // the first letter reaches the person
  desked: 19.2,
  rise: 19.4,
  last: 23.0, // the last but one block of the number
  done: 23.9,
  open: 26.2,
  ask: 27.5, // the next question is typed in the chat
  loop: 29.0,
};

/** 73% out of exactly 73 blocks, one deep: 22 + 32 in thick strokes, and 19 for the %: two dots of six and a stroke of seven. */
const THICK = {7: ['#####', '#####', '...##', '...##', '..##.', '..##.', '.##..', '.##..'], 3: ['#####', '#####', '...##', '.####', '.####', '...##', '#####', '#####']};
export function cells73() {
  const cells = [], r = rng(15), lean = 0.46, add = (x, y, roll = 0) => cells.push({x, y, z: 0, k: r(), tone: r() * 2 - 1, turn: (r() - 0.5) * 0.045, roll});
  [7, 3].forEach((d, n) => THICK[d].forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') add(n * 6 + i, 7 - j); })));
  for (const [x, y] of [[12, 5], [16.4, 0]]) for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) add(x + i, y + j);
  for (let i = 0; i < 7; i++) add(14.75 + (i - 3) * 1.09 * Math.sin(lean), 3.45 + (i - 3) * 1.09 * Math.cos(lean), -lean);
  for (const c of cells) c.x -= 8.7; // the middle at 0
  cells.sort((a, b) => a.y - b.y || a.k - b.k);
  // the last one to fall: the top corner of the 3, in the middle of the picture
  cells.push(...cells.splice(cells.findIndex((c) => c.y === 7 && Math.abs(c.x - 1.3) < 0.01), 1));
  return cells;
}

const R = rng(100), P = PLATE.h;
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const PIN = [0.088, 0.088, 0.03]; // half sizes of the head of a pin
/**
 * What a solved question becomes, in world units: a day next to a car, a sign on a pin above a car, a post or a bay, a
 * window with light, or a window with an invoice that rolls down. sign: see SIGNS in bubbles.js. solved: seconds after the
 * answer until the customer has done what it said (shut the door, driven back) and the trip can end after all.
 */
function targets() {
  const what = Object.fromEntries(['extend', 'free', 'to', 'door', 'zone'].map((k) => [k, []]));
  for (const c of CARS) {
    if (c.job === 'from') continue;
    const [cx, cz] = place(c.x, c.z);
    if (c.job === 'extend' || c.job === 'free') { const n = c.days || 5, [x, z] = place(...dayAt(c, n)); what[c.job].push({what: c.job, car: c.i, day: n, x, y: P + 0.03 + DAY.high / 2, z, turn: c.turn, box: [DAY.size / 2, DAY.size / 2, DAY.high / 2]}); }
    else { const [ex, ez] = place(c.x, c.z - (c.job === 'zone' ? BACK : 0)); what[c.job].push({what: c.job, car: c.i, x: cx, y: P + 0.56, z: cz, dx: ex - cx, dz: ez - cz, stem: 0.24, box: PIN, sign: c.job === 'to' ? 'key' : 'why', solved: {door: 1.3, zone: 1.95}[c.job]}); }
  }
  what.extend.sort((a, b) => (b.car === HERO) - (a.car === HERO));
  const spot = (list, name, sign, y, stem) => list.map(([a, b], i) => { const [x, z] = place(a, b); return {what: name, spot: i, x, y: P + y, z, stem, box: PIN, sign}; });
  what.post = spot(POSTS, 'post', 'bolt', POST + 0.27, 0.19);
  what.bay = spot(BAYS, 'bay', 'park', 0.42, 0.34);

  const all = []; HOUSES.forEach((h, k) => windowsOf(h).forEach((w) => { const [x, z] = place(...facade(h, w.u, 0.014)), [ox, oz] = place(...facade(h, w.u, 0.42)); all.push({what: 'read', house: k, u: w.u, floor: w.floor, x, y: P + w.y, z, ox, oz, row: h.row, yaw: turnOf(h.row), box: [w.w / 2 + 0.006, w.h / 2 + 0.006, 0.012]}); }));
  // spread over the two rows: every window as far from the others as it can be. An invoice hangs down over the windows below it
  const under = (a, b) => a.house === b.house && Math.abs(a.u - b.u) < 0.05 && a.floor > b.floor && a.floor - b.floor < 3, pick = (n, ok, taken) => { const out = [], from = shuffle(all.filter((w) => ok(w) && !taken.includes(w))); while (out.length < n) { let best = -1, far = -1; from.forEach((w, i) => { if (out.some((o) => o === w || under(o, w) || (w.floor > 2 && under(w, o))) || taken.some((o) => under(o, w))) return; const d = Math.min(9, ...out.map((o) => Math.hypot(w.x - o.x, (w.y - o.y) * 1.2, w.z - o.z)), ...taken.map((o) => 1.6 * Math.hypot(w.x - o.x, (w.y - o.y) * 1.2, w.z - o.z))); if (d > far) { far = d; best = i; } }); out.push(from.splice(best, 1)[0]); } return out; };
  what.invoice = pick(INVOICE.length, (w) => w.floor === 3, []);
  what.invoice.forEach((w, i) => Object.assign(w, {what: 'invoice', paper: i}));
  what.read = pick(READ.length, () => true, what.invoice);
  return what;
}

/** The hundred questions; number 0 is the one of the opening. narrow: a phone held upright sees less at the sides. */
export function createMessages(narrow, lang = 'en') {
  const what = targets(), list = [], add = (texts, goals) => texts.forEach(([q, a], i) => list.push({q, a, solved: true, goal: goals[i]}));
  const twin = EXTEND.findIndex(([q]) => q === FIRST.nl.q), extend = EXTEND.map((e) => [...e]);
  if (lang === 'nl') [extend[0], extend[twin]] = [extend[twin], extend[0]]; // the Dutch twin of the first question goes first
  extend[0] = [FIRST[lang].q, FIRST[lang].a]; if (lang === 'nl') extend[twin][1] = 'Yes, one day more./>Show booking';
  add(extend, what.extend); add(SWAP, what.to); add(FREE, what.free); add(REASON.door, what.door); add(REASON.zone, what.zone); add(SPOT.post, what.post); add(SPOT.bay, what.bay); add(INVOICE, what.invoice); add(READ, what.read);
  PERSON.forEach((q, i) => list.push({q, a: EMAIL[i % 2 ? 'nl' : 'en'][Math.floor(i / 2) % 3], solved: false, goal: {what: 'person'}}));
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
  const cells = cells73(), solved = list.filter((m) => m.solved && m.i), others = list.filter((m) => !m.solved);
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
