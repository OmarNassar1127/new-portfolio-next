// What the page must know before the film itself is loaded.
import {T, TOTAL} from './model.js';

export const film = {
  first: 0.35, // one message over one car
  still: 11.75, // the rain stands still and the answers run through it
  rest: T.open - 0.4,
  recount: T.drop, // the totals stay up until the first one is solved again
  totals: {solved: TOTAL.solved, person: TOTAL.person},
};
