// The camera of this film: what must fit in the picture at which moment. How it moves is in shared-cards/view.js.
import {ending} from '../shared-cards/number.js';
import {T} from './film.js';
import {NUMBER, SLAB} from './model.js';

/** [t, x, y, z of what we look at, angle round, angle up, width, height] */
export function cameraKeys(narrow) {
  const y = SLAB.y, end = ending(narrow, NUMBER.width), wide = (w, h, nw, nh) => (narrow ? [nw, nh] : [w, h]);
  return [
    [0, 0, y + 0.02, 0, 0.44, 0.07, ...wide(2.4, 1.72, 1.36, 1.86)],
    [T.click, 0, y + 0.06, 0, 0.5, 0.07, ...wide(2.7, 1.9, 1.5, 2.0)],
    [T.click + 1.3, 0, y + 0.62, -0.5, 0.86, 0.06, ...wide(4.6, 3.3, 2.9, 3.6)],
    [T.hit - 1.2, 0, y + 0.85, -0.7, 1.0, 0.05, ...wide(5.4, 3.9, 3.5, 4.2)],
    [T.hit - 0.1, 0, y + 0.18, 0.15, 0.98, 0.05, ...wide(3.9, 2.6, 2.6, 3.1)],
    [T.hit + 0.7, 0, y + 0.22, 0.75, 0.84, 0.05, ...wide(4.2, 2.8, 2.9, 3.4)],
    [T.leave + 0.2, 0, y + 0.2, 0.85, 0.42, 0.08, ...wide(4.4, 2.9, 2.9, 3.4)],
    [9, 0.35 * !narrow, y + 0.05, 0.95, 0.12, 0.12, ...wide(4.8, 3.0, 3, 3.5)],
    [T.gone - 0.1, 0.2 * !narrow, y + 0.22, 1, 0.1, 0.12, ...wide(4.4, 3.0, 2.8, 3.5)],
    [T.gone + 1.05, 0.2, 0.3, 1.8, 0.26, 0.26, ...wide(1.9, 1.15, 1.2, 1.5)],
    // the small coin that is lost, and behind it the big invoice that is not
    [T.thaw - 0.75, ...(narrow ? [-0.12, 0.5, 1.5, 0.62] : [-0.05, 0.4, 1.6, 0.6]), narrow ? 0.22 : 0.17, ...wide(2.7, 1.6, 1.5, 1.9)],
    [T.thaw - 0.05, ...(narrow ? [-0.14, 0.52, 1.5, 0.64] : [-0.08, 0.42, 1.6, 0.63]), narrow ? 0.21 : 0.16, ...wide(2.8, 1.66, 1.5, 1.95)],
    [T.thaw + 0.7, 0, y + 0.5, 0.2, 0.52, 0.1, ...wide(6.4, 3.8, 3.8, 4.6)],
    [T.thaw + 2.4, 0, y + 0.55, 0.9, 0.36, 0.1, ...wide(6.8, 4.0, 4, 4.8)],
    [T.land - 1.0, 0, 1.12, 3.3, 0.14, 0.14, end.w, end.h * 0.95],
    [T.land + 0.6, 0, 1.1, 3.3, 0.08, 0.14, end.w, end.h * 0.86],
    [T.open, 0, 1.08, 3.3, -0.26, 0.17, end.w * 1.03, end.h * 0.92],
    [T.home - 0.1, 0, y + 0.1, 0.2, 0.34, 0.08, ...wide(3.6, 2.4, 2, 2.6)],
  ];
}
