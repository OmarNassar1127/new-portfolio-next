// What the page must know before the film itself is loaded.
import {T, WEEK} from './model.js';

export const film = {
  first: 0.1, // a question hangs above the bell
  still: 15.4, // three at night: the answer stands in the beads
  rest: T.open - 0.4,
  recount: T.lapse - 0.3, // the total stays up until the week starts to run
  totals: {hours: WEEK},
};
