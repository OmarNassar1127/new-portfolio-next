// The camera of this film: what must fit in the picture at which moment. How it moves is in shared-cards/view.js.
import {T} from './film.js';
import {WIDTH} from './wall.js';

/** Where the first message stands, and how the camera sees it. at: its place in that picture, from the middle. A wide picture has the machine on the left, the question in the middle and the number on the right: a phone shows only the middle of the still. */
export const opening = (rig, narrow) => (narrow
  ? {p: [rig.stand[0] + 1.27, 1.62, rig.stand[2] + 1.13], yaw: rig.home - 0.35, close: [1.85, 2.1], at: [-0.12, 0.02]}
  : {p: [rig.stand[0] + 1.510, 1.57, rig.stand[2] + 0.550], yaw: rig.home - 0.3, close: [3.5, 1.58], at: [0, 0.07]});

/** [t, x, y, z of what we look at, angle round, angle up, width, height] */
export const cameraKeys = (rig, wallZ, ask, narrow) => {
  const far = narrow ? [5.15, 5.6] : [8, 4.05], end = narrow ? {w: WIDTH * 1.16, h: 4.1, up: 0.13} : {w: WIDTH * 1.5, h: 3.4, up: 0.12}, mid = [0, narrow ? 1.12 : 1.15, wallZ];
  const all = narrow ? [-0.1, 1.3, 0.9] : [-1.0, 1.67, 0.35], az = narrow ? 0.5 : 0.6, up = narrow ? 0.4 : 0.14, side = narrow ? 0.42 : 0.52, score = narrow ? [0.12, end.w * 1.14] : [0.1, end.w * 1.04]; // the shots with the holes
  const seat = [rig.stand[0] + 0.1, 1.5, rig.stand[2]];
  const read = [rig.READ.p[0], rig.READ.p[1] + (narrow ? 0.1 : 0), rig.READ.p[2]];
  return [
    [0.3, ...ask.p, ask.yaw, 0.05, ...ask.close],
    [T.ball - 0.1, ...ask.p, ask.yaw + 0.05, 0.06, ask.close[0] * 1.06, ask.close[1] * 1.06],
    [T.seat - 0.1, ...seat, ask.yaw - 0.02, 0.1, narrow ? 2.9 : 4.6, narrow ? 3.4 : 2.95],
    [T.fire1 + 0.2, ...all, az, up, ...far],
    [T.fire1 + 2.3, ...all, az - 0.08, up, far[0] * 0.96, far[1] * 0.96],
    [T.still - 0.5, score[0], 1.12, wallZ + 0.6, side, 0.17, score[1], end.h * 1.04],
    [T.still + 0.3, score[0], 1.12, wallZ + 0.7, side - 0.04, 0.17, score[1] * 1.03, end.h * 1.07],
    [T.open + 1.55, ...rig.FLOAT.p, narrow ? 0.1 : 0.02, 0.08, narrow ? 4.0 : 7.6, narrow ? 5.6 : 3.75],
    [T.hit - 0.45, ...read, rig.READ.yaw, 0.1, narrow ? 1.98 : 4.6, narrow ? 2.75 : 2.3],
    [T.close - 0.2, ...read, rig.READ.yaw - 0.05, 0.1, narrow ? 1.94 : 4.4, narrow ? 2.65 : 2.2],
    [T.close + 0.6, ...rig.FLOAT.p, narrow ? 0.2 : 0.16, 0.09, narrow ? 4.0 : 7.0, narrow ? 5.0 : 3.5],
    [T.shut + 0.1, ...all, az, up, ...far],
    [T.fire2 + 2.2, ...all, az - 0.1, up, far[0] * 0.96, far[1] * 0.96],
    [T.last + 0.1, narrow ? -0.1 : -0.6, narrow ? 1.5 : 1.85, narrow ? 0.7 : 0.1, az - 0.08, narrow ? 0.3 : 0.12, far[0] * 0.92, far[1] * 0.92], // with the last ball
    [T.land - 0.1, ...mid, 0.34, end.up, end.w, end.h],
    [T.back2 - 0.75, ...mid, narrow ? 0.4 : 0.24, end.up, end.w * 1.03, end.h * 1.03],
    [T.fire3 - 0.1, ...all, az - 0.08, up, ...far],
    [T.fire3 + 1.5, ...all, az - 0.16, up, ...far],
    [T.fire3 + 2.9, score[0], 1.12, wallZ + 0.5, side, 0.16, score[1], end.h * 1.04],
    [T.back3 - 0.1, score[0], 1.12, wallZ + 0.5, side - 0.06, 0.16, score[1] * 1.03, end.h * 1.07],
    [T.home + 0.1, ...seat, ask.yaw - 0.04, 0.1, narrow ? 2.6 : 4.2, narrow ? 3.1 : 2.7],
  ];
};
