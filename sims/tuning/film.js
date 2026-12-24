// What the page must know before the film itself is loaded: the story in seconds, and the true totals.
export const T = {
  ball: 1.65, // the message folds into a ball
  seat: 2.55, // the ball is in the wheel with the other 49
  fire1: 3.1, // the first instructions: 40 of 50
  still: 8.0, // ten holes, ten balls on the floor
  open: 8.4, // the machine takes itself apart
  hit: 11.7, // the first mistake hits the disc
  hits: 13.4, // the tenth
  close: 14.3, // everything goes back
  shut: 15.6,
  fire2: 15.95, // the new instructions: 50 of 50
  last: 19.7, // the last ball leaves
  land: 21.05,
  back2: 22.85, // the balls fly back
  fire3: 23.9, // the same instructions once more: 47
  back3: 28.2,
  home: 29.1,
  loop: 30.0,
};
export const film = {
  first: 0.3,
  still: 10.0, // apart, with the balls round it
  rest: T.back2 - 0.2,
  recount: T.fire1 - 0.4,
  totals: {first: 40, after: 50, again: 47},
};
