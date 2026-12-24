// What the page must know before the film itself is loaded: times in seconds, and the true totals.
export const T = {
  click: 1.3, step: 0.2, // the late payments light up one by one, and the hammer climbs
  hit: 5.0, // contact
  frozen: 6.7, // the burst stands still in the air
  leave: 6.9, gone: 11.0, // the coins leave it one by one; the last of them falls off
  thaw: 13.7, // time runs again
  beat: 0.6, // the hammer goes to and fro, one risky invoice per swing
  land: 18.9, open: 21.8, // the last coin of the number; the number leaves
  slide: 22.3, home: 23.4, // the next invoice comes in
  loop: 24,
};
export const film = {
  first: 0,
  still: 7.3, // the frozen burst
  rest: 21.4,
  recount: 1, // before this the numbers show the totals, after it they count what moves
  totals: {less: 73},
};
