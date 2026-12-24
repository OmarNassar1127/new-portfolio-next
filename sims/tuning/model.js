// The truth behind the picture: the recorded run of 16 December 2026 (questions.json). Which ball misses is not staged:
// ball i is question i, and it misses exactly in the runs where the grader failed that answer. When things happen inside
// the film is staged. One list of shots moves the balls and feeds every counter, so the two can never disagree.
import data from './questions.json' with {type: 'json'};
import {T} from './film.js';
import {clamp} from '../shared-cards/util.js';

export const N = 50, QUESTIONS = data.questions, RUNS = data.runs.map((r) => [...r].map((c) => c === '1'));
export const FIRST = 28; // the question that opens the film: it misses, a new line is written for it, and then it lands

/**
 * The number 50 out of exactly 50 places, six by nine per digit, in the order of one pen stroke: 24 for the five and 26
 * for the nought. The last place is the top right corner. {c, r}: column 0 to 12, row 0 to 8 from the floor.
 */
export const CELLS = (() => {
  const out = [], line = (c, r, dc, dr, n) => { for (let i = 0; i < n; i++) out.push({c: c + dc * i, r: r + dr * i}); };
  line(5, 8, -1, 0, 6); line(0, 7, 0, -1, 3); line(0, 4, 1, 0, 6); line(5, 3, 0, -1, 3); line(5, 0, -1, 0, 6);
  line(11, 8, -1, 0, 5); line(7, 7, 0, -1, 7); line(7, 0, 1, 0, 6); line(12, 1, 0, 1, 8);
  return out;
})();

/**
 * The new lines on the disc, word for word out of the rewritten instructions, and the questions each of them came from.
 * ring: which circle, from the outside in.
 */
export const RULES = [
  {ring: 0, text: 'first offer a pause of up to 3 months', from: [28]},
  {ring: 0, text: 'offer home delivery as the alternative', from: [41]},
  {ring: 1, text: 'offer a €5 discount code for their next order as an apology', from: [6, 7, 40]},
  {ring: 2, text: 'put a note with the order number inside the return parcel', from: [9, 12, 43]},
  {ring: 3, text: 'a colleague will reply by email within 1 working day', from: [44]},
  {ring: 4, text: 'stop using the grinder until it has been checked', from: [21]},
];
export const OLD_LINES = [data.before[2], data.before[0], data.before[1]];
export const NEW_LINES = data.after;

/** The ten mistakes in the order in which they hit the disc: {i, rule, part (0 to 1), size, at}. */
export const HITS = (() => {
  const list = [];
  for (let k = 0; k < 3; k++) RULES.forEach((r, j) => { if (r.from[k] !== undefined) list.push({i: r.from[k], rule: j, part: k / r.from.length, size: 1 / r.from.length}); });
  list.forEach((h, k) => { h.at = T.hit + (T.hits - T.hit) * (k / (list.length - 1)) ** 0.8; });
  return list;
})();

// ── the three volleys: how far the wheel has turned, in balls ─────────────────────────────────────────────────────────
// it starts slowly and then runs at `rate` balls per second
const spinUp = (u, rate, lag) => (u <= 0 ? 0 : rate * (u - lag * (1 - Math.exp(-u / lag))));
const when = (k, rate, lag) => { let a = 0, b = 20; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; spinUp(m, rate, lag) < k ? (a = m) : (b = m); } return a; };
export const VOLLEYS = [
  {fire: T.fire1, rate: 15.5, lag: 0.62},
  {fire: T.fire2, rate: 17, lag: 0.5},
  {fire: T.fire3, rate: 24, lag: 0.3},
].map((v, run) => ({...v, run, shots: CELLS.map((_, i) => ({i, at: v.fire + when(i, v.rate, v.lag), right: RUNS[run][i]}))}));
VOLLEYS[1].shots[N - 1].at = T.last; // the last one goes alone
export const turned = (run, t) => { const v = VOLLEYS[run]; return spinUp(t - v.fire, v.rate, v.lag); };

export const FLIGHT = 0.86; // seconds in the air
export const LOB = T.land - T.last; // the last ball takes its time
for (const v of VOLLEYS) for (const s of v.shots) s.land = s.at + (v.run === 1 && s.i === N - 1 ? LOB : FLIGHT);

const tally = VOLLEYS.map((v) => v.shots.filter((s) => s.right).map((s) => s.land).sort((a, b) => a - b));
/** Right answers per run at the moment t of the film. A run that has not started yet shows its result. */
export const countsAt = (t) => { const n = tally.map((l, run) => (t < VOLLEYS[run].fire - 0.3 ? l.length : l.filter((x) => x <= t).length)); return {first: n[0], after: n[1], again: n[2]}; };
export const share = (a, b, t) => clamp((t - a) / (b - a));
