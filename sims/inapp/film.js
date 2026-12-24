// What the page must know before the film itself is loaded.
import {T, TOTAL} from './model.js';

export const film = {
  first: 0.3, // a question comes out of the chat
  still: 13.0, // the rain stands still and the answers run through it
  rest: T.open - 0.4,
  recount: T.go, // the totals stay up until the answers start to land again
  totals: {solved: TOTAL.solved, person: TOTAL.person},
};
