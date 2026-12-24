// The truth behind the picture. The totals are the measured ones of the first two weeks (qa-rig-shared/model.js);
// when each thing happens inside the film is staged. Every counter on screen counts the events in this file, and the
// same events move the cubes, so the two can never disagree.
import {numberCells} from '../shared-cards/number.js';
import {clamp, rng} from '../shared-cards/util.js';

export const TOTAL = {runs: 52, sessions: 72, steps: 1270, flagged: 301, real: 90, fixed: 55};
export const PHONES = TOTAL.sessions; // one phone per agent session
export const BEADS = TOTAL.steps; // one orange ball per logged step

// The story, in seconds. One loop.
export const T = {
  leap: 3.95, // the first agent has paid and jumps off its phone
  rise: 4.1, // the floor opens: 71 more phones
  ball: 4.95, // every step there is, in one ball
  burst: 5.3,
  landed: 7.3, // the last agent is on its phone
  wave: 7.5, // the arena moves as one
  flag: 9.4, // the first report
  flood: 11.2, // the rest of the 301
  flagged: 17.2, // the last report
  done: 19.6, // the last real bug is in place
  fix: 19.9,
  fixed: 21.3,
  leave: 21.7, // everybody jumps
  gather: 23.0, // one ball again
  home: 24.5, // one agent, back on the first phone
  loop: 25.0,
};

export const PERSONAS = [
  {key: 'careful', line: 'The careful customer. Orders by the book, checks every price.'},
  {key: 'nonpay', line: 'The one who does not pay. Will it still get the lamp?'},
  {key: 'gamer', line: 'The gamer. Uses the same discount again and again.'},
  {key: 'signup', line: 'The new customer. Has no account and starts from nothing.'},
  {key: 'family', line: 'The family. Four people, one account, one basket.'},
];
/** Phone 0 is the one in front, with the careful customer. */
export const personaOf = (phone) => phone % PERSONAS.length;

// two deep, the number 90 has exactly 90 places
export const SLOTS = numberCells(String(TOTAL.real));

/** The 301 reports: who sent it, when it leaves the phone, when it reaches the checker, the verdict, and after that. */
export const FINDINGS = (() => {
  const R = rng(301), n = TOTAL.flagged, out = [];
  for (let i = 0; i < n; i++) {
    // one, then two, then a flood
    const at = i === 0 ? T.flag : i < 4 ? T.flag + 0.75 + i * 0.32 : T.flood + (T.flagged - T.flood) * ((i - 4) / (n - 5)) ** 0.62;
    out.push({i, at, phone: i === 0 ? 0 : Math.floor(R() * PHONES), r: R(), r2: R(), r3: R()});
  }
  // the verdicts: the first is real, so the visitor sees one go all the way; 90 in total
  const order = [...out.keys()].slice(1).map((k) => [R(), k]).sort((a, b) => a[0] - b[0]).map(([, k]) => k);
  const real = new Set([0, ...order.slice(0, TOTAL.real - 1)]);
  let slot = 0;
  for (const f of out) {
    f.real = real.has(f.i);
    f.reach = f.at + (f.i < 4 ? 1.0 : 0.85);
    f.verdict = f.reach + (f.i < 4 ? 0.75 : 0.3 + 0.2 * f.r); // short, or the ring round the checker gets too full to read
  }
  for (const f of [...out].sort((a, b) => a.verdict - b.verdict)) if (f.real) {
    f.slot = slot++;
    f.end = Math.min(T.done - 0.95, f.verdict + 0.7);
    if (f.slot === TOTAL.real - 1) { f.last = true; f.verdict = T.done - 1.3; f.end = T.done; } // the last one falls alone
    // fixed from the floor up: 55 of the 90
    if (f.slot < TOTAL.fixed) f.fix = T.fix + (T.fixed - T.fix) * (f.slot / (TOTAL.fixed - 1));
  } else f.end = f.verdict + 1.4;
  return out;
})();

const count = (list, t) => { let lo = 0, hi = list.length; while (lo < hi) { const m = (lo + hi) >> 1; list[m] <= t ? (lo = m + 1) : (hi = m); } return lo; };
const sorted = (key) => FINDINGS.map((f) => f[key]).filter((v) => v !== undefined).sort((a, b) => a - b);
const FLAGGED = sorted('at'), REAL = FINDINGS.filter((f) => f.real).map((f) => f.end).sort((a, b) => a - b), FIXED = sorted('fix');
export const countsAt = (t) => ({flagged: count(FLAGGED, t), real: count(REAL, t), fixed: count(FIXED, t)});

/**
 * Where the 72 phones stand: a theatre around the stage, front row first, phone 0 in the middle of it.
 * A narrow picture gets a steeper, deeper block, so the phones stay big enough to see.
 */
export function layout(narrow) {
  const rows = narrow ? [5, 6, 7, 8, 8, 9, 9, 10, 10] : [9, 12, 14, 17, 20];
  const pitch = narrow ? 0.63 : 0.7, r0 = narrow ? 3.5 : 2.75, gap = narrow ? 0.5 : 0.62, rise = narrow ? 0.4 : 0.4;
  const cz = narrow ? 1.6 : 0.5, open = narrow ? 1 : 0.86;
  const out = [];
  rows.forEach((n, k) => {
    const r = r0 + gap * k;
    for (let j = 0; j < n; j++) {
      const a = ((j - (n - 1) / 2) * pitch) / r;
      out.push({x: r * Math.sin(a), z: cz - r * Math.cos(a), yaw: -a * open, top: 0.1 + rise * k + 0.02 * k * k, row: k, a});
    }
  });
  const mid = (rows[0] - 1) / 2;
  [out[0], out[mid]] = [out[mid], out[0]];
  const c = out[0];
  let far = 0;
  for (const p of out) { p.dist = Math.hypot(p.x - c.x, p.z - c.z); far = Math.max(far, p.dist); }
  for (const p of out) p.near = clamp(p.dist / far);
  return out;
}
