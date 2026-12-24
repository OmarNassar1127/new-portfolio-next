// The camera of this film: what must fit in the picture at which moment. How it moves is in shared-cards/view.js.
import {T} from './film.js';
import {PILE, THICK} from './model.js';

/** [t, x, y, z of what we look at, angle round, angle up, width, height] */
export const cameraKeys = (narrow) => {
  const wide = narrow ? [4.9, 5.4] : [7.6, 3.7], mid = PILE + THICK / 2, s = narrow ? 0.7 : 1;
  const near = narrow ? [1.25, 1.55] : [2.2, 1.1], end = narrow ? [0.62, 0.72] : [1.12, 0.5], step = narrow ? [0.86, 1.16] : [1.9, 0.86];
  return [
    [0.6, 0, 1.24, 0, 0.34, 0.1, near[0], near[1]],
    [T.slap + 0.3, 0, 1.3, 0.2, 0.12, 0.06, narrow ? 1.9 : 3.4, narrow ? 2.35 : 1.7],
    [T.peel - 0.2, 0, 1.3, 0.2, 0.06, 0.07, narrow ? 2.1 : 3.7, narrow ? 2.6 : 1.85],
    [4.9, 0, narrow ? 1.75 : 1.45, 0, -0.32 * s, 0.17, ...wide],
    [T.freeze, 0, narrow ? 1.7 : 1.4, 0, -0.42 * s, 0.15, wide[0] * 0.94, wide[1] * 0.94],
    [T.scan + 0.5, 0, 1.3, 0, 0.2 * s, 0.07, wide[0] * 0.6, wide[1] * 0.6],
    [T.read - 0.6, 0, narrow ? 1.7 : 1.45, 0, 0.62 * s, 0.1, wide[0] * 0.8, wide[1] * 0.8],
    [T.face + 0.9, 0, narrow ? 1.75 : 1.5, 0, 0.12, 0.08, wide[0] * 0.86, wide[1] * 0.86],
    [T.stack + 0.2, 0, narrow ? 1.75 : 1.6, 0, -0.2 * s, 0.18, wide[0] * 0.72, wide[1] * 0.74],
    [T.stack + 1.9, 0, 1.66, 0, -0.42 * s, 0.22, wide[0] * 0.54, wide[1] * 0.54],
    [T.stacked, 0, 1.32, 0, -0.3 * s, 0.2, near[0], near[1]],
    [T.sign, 0, PILE + THICK + 0.25, 0.3, -0.05, 0.1, narrow ? 0.98 : 1.7, narrow ? 1.25 : 0.86],
    [T.signed, 0, PILE + THICK + 0.24, 0.3, 0, 0.1, narrow ? 0.92 : 1.6, narrow ? 1.2 : 0.8],
    [T.tap1, 0, mid + (narrow ? 0.07 : 0.03), 0.2, 0.02, 0.09, end[0] * 1.08, end[1] * 1.08],
    [T.back - 0.3, 0, mid + (narrow ? 0.075 : 0.015), 0.2, 0, 0.07, end[0], end[1]],
    [T.back + 0.9, 0, mid + 0.17, 0.1, -0.12, 0.09, step[0], step[1]],
    [T.open + 0.1, 0, mid + 0.17, 0.1, -0.2, 0.1, step[0] * 1.03, step[1] * 1.03],
    [T.open + 1.2, 0, 1.4, 0, 0.1, 0.12, wide[0] * 0.5, wide[1] * 0.5],
  ];
};

/** Over the open file. */
export const reading = (narrow) => [0, PILE + 0.12, narrow ? 0.03 : 0.02, 0, 1.02, narrow ? 1.06 : 1.5, narrow ? 1.25 : 0.84];
