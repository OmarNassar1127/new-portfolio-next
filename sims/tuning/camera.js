// The camera of this film: what must fit in the picture at which moment. How it moves is in shared-cards/view.js.
import {T} from './film.js';
import {WIDTH} from './wall.js';

/** Where the first message stands, and how the camera sees it. at: its place in that picture, from the middle. */
export const opening = (rig, narrow) => (narrow
  ? {p: [rig.stand[0] + 1.15, 1.62, rig.stand[2] + 1.35], yaw: rig.home - 0.35, close: [1.75, 2.1], at: [0, 0.02]}
  : {p: [rig.stand[0] + 1.0, 1.6, rig.stand[2] + 0.95], yaw: rig.home - 0.3, close: [3.4, 1.5], at: [-0.72, 0.06]});

/** [t, x, y, z of what we look at, angle round, angle up, width, height] */
export const cameraKeys = (rig, wallZ, ask, narrow) => {
  const far = narrow ? [4.9, 5.4] : [7.9, 3.95], end = narrow ? {w: WIDTH * 1.16, h: 4.1, up: 0.13} : {w: WIDTH * 1.5, h: 3.2, up: 0.12}, mid = [0, narrow ? 1.12 : 1.15, wallZ];
  const all = narrow ? [-0.1, 1.3, 0.9] : [-1.0, 1.6, 0.35], az = narrow ? 0.5 : 0.6, up = narrow ? 0.4 : 0.14, side = narrow ? 0.44 : 0.52;
  const seat = [rig.stand[0] + 0.1, 1.5, rig.stand[2]];
  return [
    [0.3, ...ask.p, ask.yaw, 0.05, ...ask.close],
    [T.ball - 0.1, ...ask.p, ask.yaw + 0.05, 0.06, ask.close[0] * 1.06, ask.close[1] * 1.06],
    [T.seat - 0.1, ...seat, ask.yaw - 0.02, 0.1, narrow ? 2.9 : 4.6, narrow ? 3.4 : 2.95],
    [T.fire1 + 0.2, ...all, az, up, ...far],
    [T.fire1 + 2.4, ...all, az - 0.08, up, far[0] * 0.96, far[1] * 0.96],
    [T.still - 0.7, 0.1, 1.12, wallZ + 0.6, side, 0.17, end.w * 1.04, end.h * 1.04],
    [T.still + 0.3, 0.1, 1.12, wallZ + 0.7, side - 0.04, 0.17, end.w * 1.07, end.h * 1.07],
    [T.open + 1.7, ...rig.FLOAT.p, narrow ? 0.1 : 0.02, 0.08, narrow ? 4.0 : 7.6, narrow ? 5.2 : 3.6],
    [T.hit - 0.4, ...rig.READ.p, rig.READ.yaw, 0.1, narrow ? 1.98 : 4.6, narrow ? 2.75 : 2.3],
    [T.hits + 0.8, ...rig.READ.p, rig.READ.yaw - 0.05, 0.1, narrow ? 1.94 : 4.4, narrow ? 2.65 : 2.2],
    [T.close + 0.45, ...rig.FLOAT.p, narrow ? 0.2 : 0.16, 0.09, narrow ? 4.0 : 7.0, narrow ? 5.0 : 3.5],
    [T.shut + 0.1, ...all, az, up, ...far],
    [T.fire2 + 2.2, ...all, az - 0.1, up, far[0] * 0.96, far[1] * 0.96],
    [T.last - 0.1, ...mid, side + 0.03, end.up, end.w, end.h],
    [T.back2, ...mid, side - 0.02, end.up, end.w, end.h],
    [T.fire3 - 0.1, ...all, az - 0.08, up, ...far],
    [T.fire3 + 1.5, ...all, az - 0.16, up, ...far],
    [T.fire3 + 2.9, 0.1, 1.12, wallZ + 0.5, side, 0.16, end.w * 1.04, end.h * 1.04],
    [T.back3, 0.1, 1.12, wallZ + 0.5, side - 0.06, 0.16, end.w * 1.07, end.h * 1.07],
    [T.home + 0.1, ...seat, ask.yaw - 0.04, 0.1, narrow ? 2.6 : 4.2, narrow ? 3.1 : 2.7],
  ];
};
