// The camera of this film: what must fit in the picture at which moment. How it moves is in shared-cards/view.js.
import {ending} from '../shared-cards/number.js';
import {T} from './model.js';
import {NUMBER_Z} from './story.js';

/** [t, x, y, z of what we look at, angle round, angle up, width, height]; hero: where the first message hangs; wall: how wide and high the rows are. */
export function cameraKeys(hero, desk, width, narrow, wall) {
  const [x, , z] = hero, end = ending(narrow, width), n = narrow, all = wall.width + 0.5; // on a laptop every message must fit
  return [
    [0.3, x + (n ? 0.06 : 0.02), n ? 0.62 : 0.56, z + (n ? 0.1 : 0.02), 0.62, 0.13, n ? 1.06 : 1.9, n ? 1.46 : 1.3], // on a laptop from further back: a phone cuts its still out of the middle of this moment
    [T.check, x + (n ? 0.06 : 0.16), n ? 0.6 : 0.47, z + 0.1, 0.42, 0.2, n ? 1.06 : 1.95, n ? 1.5 : 0.94],
    [T.flip + 0.6, x + (n ? 0.06 : 0.16), n ? 0.64 : 0.61, z + 0.1, 0.24, 0.22, n ? 1.08 : 2.1, n ? 1.52 : 1.1],
    [T.drop, x + (n ? 0.08 : 0.16), n ? 0.6 : 0.58, z + 0.12, 0.2, 0.25, n ? 1.08 : 2.1, n ? 1.5 : 1.1],
    [T.set, x + 0.12, n ? 0.42 : 0.38, z + 0.15, 0.1, 0.34, n ? 1.05 : 1.8, n ? 1.4 : 0.88],
    [T.set + 1.5, 0, n ? 1.7 : 1.3, 0.2, 0.1, 0.3, n ? 5.2 : 8.8, n ? 6.6 : 4.3],
    [T.stop - 0.4, 0, n ? 2.1 : 1.65, 0.2, 0.34, 0.2, n ? 4.6 : 8.0, n ? 5.8 : 3.9],
    [T.stop + 1.1, 0, n ? 2.4 : 1.95, 0.3, -0.1, 0.12, n ? 3.9 : 7.0, n ? 4.95 : 3.4],
    [T.dots + 0.6, 0, n ? 2.95 : 2.5, 0.4, -0.2, 0.07, n ? 4.3 : all, n ? 5.5 : 4.6],
    [T.flipAll + 0.6, 0, n ? 2.95 : 2.5, 0.4, 0.06, 0.07, n ? 4.3 : all, n ? 5.5 : 4.6],
    [T.go, 0, n ? 2.7 : 2.35, 0.3, 0.12, 0.12, n ? 4.5 : all, n ? 5.7 : 4.6],
    [T.go + 1.7, n ? 0 : 0.1, n ? 1.0 : 0.95, 0.4, 0.02, 0.34, n ? 4.0 : 6.6, n ? 5.0 : 3.1],
    [T.landed + 0.3, desk[0] - (n ? 0.3 : 0.9), 0.75, desk[1], 0.05, 0.27, n ? 2.0 : 3.6, n ? 2.5 : 1.8],
    [T.rise + 0.3, desk[0] - (n ? 0.4 : 1.1), 0.75, desk[1], -0.06, 0.24, n ? 2.3 : 3.9, n ? 2.9 : 1.95],
    [T.last - 1.2, 0, n ? 1.2 : 1.05, NUMBER_Z - 0.6, 0.14, 0.16, end.w * 1.1, end.h * 1.14],
    [T.done - 0.5, 0, n ? 0.86 : 0.96, NUMBER_Z, -0.02, end.up, end.w, end.h],
    [T.open - 0.1, 0, n ? 0.9 : 1.0, NUMBER_Z, -0.2, 0.15, end.w * 1.03, end.h * 1.03],
    [T.loop - 0.7, x + 0.1, 0.9, z, 0.3, 0.16, n ? 1.9 : 3.4, n ? 2.4 : 1.7],
  ];
}
