// The camera of this film: what must fit in the picture at which moment. How it moves is in shared-cards/view.js.
import {ending} from '../shared-cards/number.js';
import {ACROSS} from './hours.js';
import {ASKS, T} from './model.js';

/** Where the camera stands to read what is written in the beads: [x, y, z looked at, round, up, width, height]. */
export const reading = (P) => (P.narrow ? [0, 0.2, 0.1, 0.06, 0.62, 3.5, 3.6] : [0, 0.25, 0.3, 0.05, 0.5, 5.6, 3.05]);

/** [t, x, y, z of what we look at, angle round, angle up, width, height] */
export function cameraKeys(P, width) {
  const n = P.narrow, read = reading(P), end = ending(n, width), high = (8 * width) / ACROSS;
  const [a, b, c] = ASKS.map((q) => q.hit), wide = n ? [0, 0.35, 0.05, 0.5, 6.1, 6.6] : [0, 0.45, -0.1, 0.36, 9.9, 4.7];
  const far = (t, turn, up = 0, k = 1) => [t, wide[0], wide[1], wide[2], turn, wide[3] + up, wide[4] * k, wide[5] * k];
  const close = n ? [1.75, 2.0] : [4.2, 2.36];
  return [
    [0, n ? 0 : 0.02, P.bell * (n ? 1.45 : 1.68), P.desk, n ? 0.42 : 0.54, 0.2, close[0], close[1]],
    [a + 0.15, 0, P.bell * (n ? 1.1 : 1.55), P.desk + 0.1, 0.3, 0.27, close[0] * (n ? 1.3 : 1.08), close[1] * (n ? 1.3 : 1.08)],
    [a + 1.7, read[0], read[1], read[2], 0.06, read[4], read[5], read[6]],
    [b - 0.35, read[0], read[1], read[2], -0.06, read[4] - 0.04, read[5], read[6]],
    [b + 1.9, read[0], read[1] + 0.05, read[2] - 0.1, -0.1, read[4], read[5] * 1.1, read[6] * 1.1],
    far(b + 3.4, -0.16),
    far(T.dark, 0.1, -0.06, 0.96),
    [T.three + 0.75, read[0], read[1] + 0.12, read[2], 0.1, read[4] - 0.05, read[5] * 1.12, read[6] * 1.12],
    [c + 0.1, read[0], read[1] + 0.14, read[2], 0.05, read[4] - 0.08, read[5] * 1.1, read[6] * 1.1],
    [c + 2.6, read[0], read[1] + 0.1, read[2], -0.04, read[4], read[5] * 1.1, read[6] * 1.1],
    far(T.lapse - 0.1, -0.1, 0.02),
    far(T.week - 1.2, 0.3, 0.05),
    [T.last - 0.7, 0, high * 0.62, 0, 0.06, end.up + 0.05, end.w * 1.04, end.h * 1.04],
    [T.land, 0, high * 0.6, 0, -0.03, end.up, end.w * 0.96, end.h * 0.96],
    [T.open, 0, high * 0.6, 0, -0.2, end.up + 0.03, end.w, end.h],
  ];
}
