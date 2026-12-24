// What the page must know before the film itself is loaded: the story in seconds, and the true totals.
export const T = {
  ball: 1.9, // the message folds into a ball
  seat: 2.95, // the ball is in the wheel with the other 49
  fire1: 3.7, // the first instructions: 40 of 50
  still: 8.7, // ten holes, ten balls on the floor
  open: 9.1, // the machine takes itself apart
  hit: 12.0, // the first mistake hits the disc
  hits: 14.0, // the tenth
  close: 15.0, // everything goes back
  shut: 16.3,
  fire2: 16.8, // the new instructions: 50 of 50
  last: 20.7, // the last ball leaves
  land: 21.9,
  back2: 23.9, // the balls fly back
  fire3: 25.0, // the same instructions once more: 47
  back3: 29.0,
  home: 30.0,
  loop: 31.0,
};
export const film = {
  first: 0.6,
  still: 12.9, // apart, with the new lines half written
  rest: T.back2 - 0.2,
  recount: T.fire1 - 0.5,
  totals: {first: 40, after: 50, again: 47},
};
