// The camera of this film: what must fit in the picture at which moment. How it moves is in shared-cards/view.js.
import {ending} from '../shared-cards/number.js';
import {SLOTS, T} from './model.js';

/** [t, x, y, z of what we look at, angle round, angle up, width, height] */
export const cameraKeys = (front, narrow) => {
  const z = front.z, y = front.top + 0.53;
  const close = narrow ? [0.74, 1.34] : [1.1, 1.24];
  const far = narrow ? [5.3, 6.4] : [9.6, 4.75], mid = narrow ? [3.4, 4.2] : [5, 3.5], end = ending(narrow, SLOTS.width);
  const yf = narrow ? 1.9 : 1.55, zf = narrow ? -1.6 : -1.5;
  const side = narrow ? 0.5 : 1; // a narrow picture turns less, or the stage slides out of it
  return [
    [0.35, 0.02, y - 0.02, z, 0.5, 0.2, close[0] * 0.72, close[1] * 0.68],
    [2.0, 0, y - 0.05, z, 0.24, 0.17, close[0] * 0.9, close[1] * 0.86],
    [T.leap - 0.05, 0, y + 0.02, z, 0.08, 0.13, close[0] * 1.06, close[1] * 1.06],
    [T.leap + 0.5, 0, y + 0.95, z + 0.3, 0.02, 0.1, narrow ? 2 : 3, 2.5],
    [T.ball + 0.1, 0, 1.95, z + 0.6, -0.04, 0.09, narrow ? 3.1 : 6, narrow ? 4.4 : 3.8],
    [T.burst + 1.0, 0, yf + 0.35, zf, -0.1, 0.25, far[0], far[1]],
    [T.wave + 0.5, 0, yf, zf, -0.24 * side, 0.36, ...far],
    [T.flag - 0.1, 0, yf - 0.2, zf + 0.3, -0.3 * side, 0.27, far[0] * 0.8, far[1] * 0.8],
    [T.flag + 1.1, 0, 1.35, -0.3, -0.16, 0.16, ...mid],
    [T.flood + 0.2, 0, 1.45, 0.1, 0.12, 0.15, ...mid],
    [13.6, 0, 1.6, narrow ? 0 : -0.5, 0.42 * side, 0.28, far[0] * 0.82, far[1] * 0.88],
    [16.4, 0, 1.5, narrow ? 0.2 : -0.3, 0.24 * side, 0.24, far[0] * 0.8, far[1] * 0.84],
    [T.done - 0.5, 0, narrow ? 1.2 : 1.3, narrow ? 0.9 : 0.1, -0.02, end.up, end.w, end.h],
    [T.fixed + 0.2, 0, narrow ? 1.25 : 1.34, narrow ? 0.9 : 0.1, -0.2, 0.15, end.w * 1.04, end.h * 1.04],
    [T.gather, 0, 2.2, -0.9, -0.02, 0.07, narrow ? 3.4 : 6, 4.5],
    [T.gather + 0.8, 0, 1.75, z + 0.4, 0.16, 0.09, narrow ? 2.5 : 4, narrow ? 3.7 : 3.3],
    [T.home - 0.05, 0, y, z, 0.42, 0.14, close[0] * 0.95, close[1] * 0.95],
  ];
};
