// One visitor at the desk, from the fall of the question to the answer in the beads. The film and the visitor of the page
// use the same routine, each on its own clock.
import {flight} from './bubbles.js';
import {REPLY, TALK, clamp, hourPlace, mix, smooth} from './model.js';
import {RIPPLE, voices} from './sea.js';

const LEAVE = 2.35, FLY = 0.8; // seconds after the bell: a booked question flies to its hour
/** Seconds between the bell and the word that stands in the beads. */
export const wordAt = (talk) => REPLY + voices[talk].long;

export function createDesk({P, sea, bell, bubbles, scale}) {
  const F = [0, 0, 0, 0, 0, 0], tall = 0.11 * (P.sea / 2.4);
  /** A fresh list of what happens at one moment; serve() adds to it. */
  const blank = () => ({waves: [], words: [], dents: [], meets: [], ring: 99});
  /**
   * r: {talk, hit, gone, wipe, slot, spot, loud, high}: hit is the moment on the bell, wipe when the next voice takes the
   * word away, gone when the question sinks (or, booked, flies off). now: the clock r is on.
   */
  function serve(r, now, out) {
    const s = now - r.hit, q = TALK[r.talk], booked = q.meet !== undefined;
    if (s > -2.4 && now < r.gone + 1.2) {
      flight(s, bell.top + 0.035, r.spot, booked ? 99 : r.gone - r.hit, F, r.high, P.desk);
      let [x, y, z, tilt, nod] = F, size = scale;
      if (F[5] > 0) y += 0.05 + sea.heightAt(x, z) * 0.7 + 0.2 * scale * smooth(REPLY, REPLY + 0.4, s) * (1 - smooth(wordAt(r.talk) + 0.2, wordAt(r.talk) + 0.9, s)); // the voice carries it
      if (booked && s > LEAVE) {
        const u = clamp((s - LEAVE) / FLY), to = hourPlace(q.meet, P), k = smooth(0, 1, u) * 0.4 + u * 0.6, l = s - LEAVE - FLY;
        x = mix(x, to.x, k); z = mix(z, to.z, k); tilt += 0.25 * Math.sin(Math.PI * u); size *= mix(1, 0.86, u);
        y = mix(y, P.cube * 0.58, u * u) + 3 * u * (1 - u);
        if (l > 0) { tilt = -0.16 * Math.exp(-3 * l) * Math.sin(9 * l); y = P.cube * (0.74 - 0.16 * Math.exp(-7 * l) * Math.cos(16 * l)); out.meets.push({hour: q.meet, k: smooth(0, 0.12, l), s: l}); }
        if (now > r.gone) y += 7 * (now - r.gone) ** 2; // its hour has come
      } else if (F[5] > -0.05) out.dents.push([x, z, 0.035 * clamp(1 - (now - r.gone) * 2), 0.13]);
      bubbles.show(r.talk, x, y, z, clamp(-x * 0.1, -0.2, 0.2) + 0.04, tilt, size, nod);
    }
    if (s <= 0) return;
    out.ring = Math.min(out.ring, s);
    out.waves.push([s, RIPPLE, 0.075, 0], [s - REPLY, r.talk, r.loud, 1]);
    if (s > wordAt(r.talk) && now < r.wipe + 1.8) out.words.push([r.slot, s - wordAt(r.talk), now - r.wipe, tall, 1]);
  }
  return {serve, blank, tall};
}
