// What the page must know before the film itself is loaded: the story in seconds, and the true totals.
export const T = {
  ball: 1.65, // the message folds into a ball
  seat: 2.55, // the ball is in the wheel with the other 49
  fire1: 3.1, // the first instructions: 40 of 50
  still: 8.0, // ten holes, ten balls on the floor
  open: 8.4, // the machine takes itself apart
  hit: 11.7, // the first mistake hits the disc
  hits: 13.2, // the tenth
  close: 14.65, // everything goes back
  shut: 15.95,
  fire2: 16.25, // the new instructions: 50 of 50
  last: 20.0, // the last ball leaves
  land: 21.35,
  back2: 23.05, // the balls fly back
  fire3: 24.25, // the same instructions once more: 47
  back3: 28.4,
  home: 29.4,
  loop: 30.3,
};
export const film = {
  first: 0.3,
  still: 10.0, // apart, with the balls round it
  rest: T.back2 - 0.2,
  recount: T.fire1 - 0.4,
  totals: {first: 40, after: 50, again: 47},
};
