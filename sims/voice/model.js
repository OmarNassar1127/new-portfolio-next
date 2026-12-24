// The facts and the times of the film, without any drawing. One clock moves everything: the sun, the moon and the 168
// hours of the week. The film lasts exactly one week, from Monday 09:00 to Monday 09:00.
import {clamp, easeInOut, mix, rng, smooth} from '../shared-cards/util.js';

export const HOURS = 24, DAYS = 7, WEEK = HOURS * DAYS, FIRST = 9; // the film starts on Monday, 09:00
export const DAY = {en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], nl: ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo']};
export const two = (n) => String(n).padStart(2, '0');

/** What visitors ask, what stands in the beads, and the whole answer. The questions are examples. voice: it is spoken. nl: what stands on
 * the bubble and in the beads for a Dutch visitor; the Dutch of `say` is in shared-cards/captions-nl.js. */
export const TALK = [
  {nl: {ask: 'Bouwen jullie AI-agents?', word: 'JA'}, ask: 'Do you build AI agents?', word: 'YES', say: 'Yes. For companies with too much repeat work.'},
  {nl: {ask: 'Kunnen we afspreken?', word: 'DO 10:00'}, ask: 'Can we meet?', word: 'THU 10:00', say: 'Thursday at ten is free. It is in the calendar.', voice: true, meet: 3 * 24 + 10},
  {nl: {ask: 'Is daar iemand?', word: 'ALTIJD'}, ask: 'Anybody there?', word: 'ALWAYS', say: 'Always. Day and night.', voice: true},
  {nl: {ask: 'Ben je een mens?', word: 'NEE, AI'}, ask: 'Are you a person?', word: 'NO, AI', say: 'No, I am the AI at the front desk.', voice: true},
  {nl: {ask: 'Is het te laat voor een vraag?', word: 'NOOIT'}, ask: 'Is it too late to ask?', word: 'NEVER', say: 'Never. I do not sleep.'},
  {nl: {ask: 'Wat maken jullie?', word: 'AGENTS'}, ask: 'What do you make?', word: 'AGENTS', say: 'AI agents that work in the tools you already have.'},
  {nl: {ask: 'Kunnen we bellen?', word: 'VR 14:00'}, ask: 'Can I book a call?', word: 'FRI 14:00', say: 'Friday at two is free. It is in the calendar.', meet: 4 * 24 + 14},
  {nl: {ask: 'Moet ik wachten?', word: 'NEE'}, ask: 'Do I have to wait?', word: 'NO', say: 'No. You get an answer straight away.', voice: true},
];
/** The same talks, in the language of the visitor. */
export const talkIn = (lang) => TALK.map((q) => (lang === 'nl' ? {...q, ...q.nl} : q));

/** The three questions of the film. hit: the bubble lands on the bell. */
export const ASKS = [
  {talk: 0, hit: 0.95, gone: 5.0, wipe: 5.15, slot: 0},
  {talk: 1, hit: 5.15, gone: 17.6, wipe: 9.2, slot: 1}, // stays on its hour until that hour comes
  {talk: 2, hit: 12.35, gone: 16.5, wipe: 19.75, slot: 1}, // its answer, ALWAYS, stands while the whole week runs past
];
/** What the button rings, one after the other: each at another hour of the day. */
export const VISITS = [{talk: 4, hour: 23.3}, {talk: 3, hour: 8.4}, {talk: 6, hour: 13}, {talk: 7, hour: 18.7}, {talk: 5, hour: 4}, {talk: 0, hour: 16.5}, {talk: 2, hour: 1}, {talk: 1, hour: 10}];
export const REPLY = 0.62; // seconds between the bell and the first word of the answer
export const T = {
  dark: 10.2, three: 10.9, // the moon is up; the beads show the time
  lapse: 16.2, week: 20.4, // the rest of the week in one go
  call: 19.75, // the last ring; its wave runs out to the hours, and they take off
  build: 20.3, last: 23.2, land: 24.1, open: 26.7, home: 28.4, loop: 28.4,
};

// ── the clock ─────────────────────────────────────────────────────────────────────────────────────────────────────
const CLOCK = [[0, 9], [4.6, 11], [8.3, 16.6], [9.7, 19.6], [T.three, 27], [T.lapse - 0.4, 27.1], [T.week, FIRST + WEEK], [T.loop + 1, FIRST + WEEK]];
/** Hours since Monday 00:00 at t. */
export function hourAt(t) {
  let i = 1;
  while (i < CLOCK.length - 1 && CLOCK[i][0] <= t) i++;
  const [a, h] = CLOCK[i - 1], [b, k] = CLOCK[i], x = clamp((t - a) / (b - a));
  return mix(h, k, i === 6 ? 0.5 * x + 0.5 * smooth(0, 1, x) : i === 4 ? 1 - (1 - x) ** 2 : x);
}
/** The hours of the week that have passed with somebody at the desk. */
export const passed = (t) => clamp(Math.floor(hourAt(t) - FIRST + 1e-6), 0, WEEK);
export const countsAt = (t) => ({hours: passed(t)});

export {clamp, easeInOut, mix, rng, smooth};

// ── the place ─────────────────────────────────────────────────────────────────────────────────────────────────────
/** sea: radius of the bead field; bell: its radius; desk: how far back it stands, so there is room to write in front of it; ring, step: the first ring of hours and the way to the next; cube: size. */
export const place = (narrow) => (narrow
  ? {narrow, sea: 1.74, gap: 0.05, bell: 0.44, desk: -0.72, ring: 1.99, step: 0.188, cube: 0.152, orbit: [3.1, 1.6, -2.4]}
  : {narrow, sea: 2.4, gap: 0.055, bell: 0.58, desk: -1.02, ring: 2.76, step: 0.262, cube: 0.215, orbit: [5.0, 1.5, -2.7]});
/** The angle of an hour on the dial, seen from above: 7 is left, 13 is at the back, 19 is right. The sun stands over its hour. */
export const hourAngle = (h) => Math.PI + ((13 - h) / 24) * 2 * Math.PI;
/** Where hour i of the week (0 is Monday 00:00) stands. */
export function hourPlace(i, P) {
  const a = hourAngle((i % 24) + 0.5), r = P.ring + P.step * Math.floor(i / 24), x = r * Math.sin(a), z = r * Math.cos(a);
  return {x, z, a, yaw: z < 0 ? a + Math.PI : a};
}
/** The place of the sun (or the moon, half a day later) at hour h: it rises on the left and sets on the right. */
export function heaven(h, P, out) {
  const a = ((h - 7) / 24) * 2 * Math.PI, [x, y, z] = P.orbit;
  out[0] = -Math.cos(a) * x;
  out[1] = Math.sin(a) * y;
  out[2] = z + 0.7 * (1 - Math.sin(a));
  return out;
}

// ── speech ────────────────────────────────────────────────────────────────────────────────────────────────────────
export const SPEECH = 3.2, SAMPLES = 256; // seconds in one row, and points in it
/** The loudness of a sentence over time, from its own syllables: this is the shape of the wave. */
export function speech(text, seed = 1) {
  const out = new Float32Array(SAMPLES), R = rng(seed), beats = [];
  let at = 0.1;
  for (const word of text.split(' ')) {
    const n = Math.max(1, (word.toLowerCase().match(/[aeiouy]+/g) ?? []).length);
    for (let k = 0; k < n; k++) { beats.push([at, (k ? 0.45 : 0.8) + R() * 0.3, 0.046 + R() * 0.016]); at += 0.14 + R() * 0.04; }
    at += /[.,?]$/.test(word) ? 0.16 : 0.04;
  }
  beats.splice(7); // the beads hear the first words; more rings than this and the sea is only noise
  const long = Math.min(1.35, beats.at(-1)[0] + 0.12), squeeze = long / (beats.at(-1)[0] + 0.12);
  for (let i = 0; i < SAMPLES; i++) { const s = (i / (SAMPLES - 1)) * SPEECH; let v = 0; for (const [b, a, w] of beats) v = Math.max(v, a * Math.exp(-(((s - b * squeeze) / w) ** 2))); out[i] = i < 2 || i > SAMPLES - 3 ? 0 : v; }
  return {wave: out, beats: beats.map(([b, a]) => [b * squeeze, a]), long};
}
/** The sound of the bell itself, as a ripple: a few quick rings that die out. */
export function ripple() {
  const out = new Float32Array(SAMPLES);
  for (let i = 2; i < SAMPLES; i++) { const s = (i / (SAMPLES - 1)) * SPEECH; out[i] = s < 1.1 ? Math.max(0, Math.sin(s * 30)) * Math.exp(-3.4 * s) : 0; }
  return out;
}
