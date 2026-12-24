// Small maths shared by the swarm files. Everything here is pure, so any moment of the story can be drawn on its own.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };
export const easeOut = (x) => 1 - (1 - clamp(x)) ** 3;
/** 0 to 1 with weight: shoots past 1 and settles. x in seconds. */
export const spring = (x, damp = 6, freq = 11) => (x <= 0 ? 0 : 1 - Math.exp(-damp * x) * Math.cos(freq * x));
/** The answer of something heavy to a hit: 0, a dent, back to 0. x in seconds. */
export const dent = (x, damp = 7, freq = 15) => (x <= 0 || x > 1.6 ? 0 : Math.exp(-damp * x) * Math.sin(freq * x));
/** Seeded random numbers (mulberry32): the same show for everybody. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** n directions spread evenly over a ball. */
export const sunflower = (i, n) => {
  const y = 1 - (2 * i + 1) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996;
  return [q * Math.cos(a), y, q * Math.sin(a)];
};
