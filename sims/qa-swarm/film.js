// What the page must know before the film itself is loaded.
import {T, TOTAL} from './model.js';

export const film = {
  first: 0.35, // one agent on one phone
  still: 8.45, // the whole swarm in the air
  rest: T.fixed,
  recount: T.flag - 0.9, // the totals stay up until the reports start again
  totals: {flagged: TOTAL.flagged, real: TOTAL.real, fixed: TOTAL.fixed},
};
