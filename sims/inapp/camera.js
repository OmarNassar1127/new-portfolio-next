// The camera of this film: what must fit in the picture at which moment. How it moves is in shared-cards/view.js.
import {ending} from '../shared-cards/number.js';
import {T} from './model.js';
import {NUMBER_Z} from './story.js';
import {PLATE, TURN, place} from './town.js';

/**
 * [t, x, y, z of what we look at, angle round, angle up, width, height]. hero: where the first question hangs over its car;
 * wall: how wide and high the rows are. The phone lies turned: TURN is the angle from which you would hold it.
 */
export function cameraKeys(hero, desk, width, narrow, wall) {
  const [x, , z] = hero, end = ending(narrow, width), n = narrow, all = wall.width + 0.5; // on a laptop every message must fit
  const [cx, cz] = place(0, 5.5), [fx, fz] = place(0, 6.75), [nx, nz] = place(0, NUMBER_Z), base = PLATE.h;
  return [
    // the still of the phone size is cut out of the middle of the wide one, so the question stays in the middle and small enough
    [0.25, cx, n ? 1.0 : 1.12, cz, TURN + 0.2, 0.36, n ? 4.5 : 8.5, n ? 5.9 : 5.9],
    [T.fly, cx + 0.2, 1.0, cz - 0.1, TURN + 0.34, 0.33, n ? 4.4 : 8, n ? 5.8 : 5.2],
    [T.check, x + (n ? 0.06 : 0.16), n ? 0.62 : 0.53, z + 0.1, 0.34, 0.23, n ? 1.1 : 2.05, n ? 1.54 : 1.06],
    [T.flip + 0.6, x + (n ? 0.06 : 0.16), n ? 0.64 : 0.61, z + 0.1, 0.24, 0.22, n ? 1.08 : 2.1, n ? 1.52 : 1.1],
    [T.drop, x + (n ? 0.08 : 0.16), n ? 0.6 : 0.58, z + 0.12, 0.2, 0.25, n ? 1.08 : 2.1, n ? 1.5 : 1.1],
    [T.set, x + 0.12, n ? 0.42 : 0.38, z + 0.15, 0.1, 0.34, n ? 1.05 : 1.8, n ? 1.4 : 0.88],
    [T.set + 1.7, n ? -1.1 : -1.0, n ? 1.0 : 0.9, 1.5, -0.4, 0.46, n ? 7.6 : 13, n ? 9.6 : 7.2],
    [T.stop - 0.4, 0, n ? 2.1 : 1.65, 0.2, 0.3, 0.2, n ? 4.8 : 8.2, n ? 6.0 : 4.0],
    [T.stop + 1.1, 0, n ? 2.4 : 1.95, 0.3, -0.1, 0.12, n ? 3.9 : 7.0, n ? 4.95 : 3.4],
    [T.dots + 0.6, 0, n ? 2.95 : 2.5, 0.4, -0.2, 0.07, n ? 4.3 : all, n ? 5.5 : 4.6],
    [T.flipAll + 0.6, 0, n ? 2.95 : 2.5, 0.4, 0.06, 0.07, n ? 4.3 : all, n ? 5.5 : 4.6],
    [T.go, 0, n ? 2.7 : 2.35, 0.3, 0.12, 0.12, n ? 4.5 : all, n ? 5.7 : 4.6],
    [T.go + 1.6, n ? 0 : 0.1, n ? 0.95 : 0.9, 0.5, 0.02, 0.34, n ? 3.9 : 6.2, n ? 4.9 : 2.95],
    [T.landed + 0.1, 0.1, 0.8, 0.6, 0.14, 0.33, n ? 3.5 : 5.4, n ? 4.4 : 2.65],
    [T.desked - 0.5, desk[0] - (n ? 0.25 : 1.0), 0.42, desk[1] - 0.1, 0.06, 0.27, n ? 2.1 : 3.8, n ? 2.7 : 1.9],
    [T.last - 1.4, nx, base + (n ? 1.0 : 0.95), nz, TURN + 0.18, 0.18, end.w * 1.14, end.h * 1.2],
    [T.done - 0.5, nx, base + (n ? 0.86 : 0.9), nz, TURN + 0.02, end.up, end.w, end.h],
    [T.open - 0.1, nx, base + (n ? 0.9 : 0.94), nz, TURN - 0.16, 0.15, end.w * 1.03, end.h * 1.03],
    [T.ask + 0.3, fx, 0.25, fz, TURN + 0.06, 0.66, n ? 5.3 : 7.0, n ? 6.9 : 3.9],
  ];
}
