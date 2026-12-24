// What the page must know before the film itself is loaded: times in seconds, and the true totals.
export const T = {drop: 1, last: 7, land: 8.2, open: 10.5, loop: 12};
export const film = {
  first: 0, // where the film starts; still-light.webp and still-dark.webp show this moment
  still: 5, // the moment for people who switched off motion: your wow moment
  rest: 10, // where the film stops when they press the button anyway
  recount: 0.5, // before this the numbers show the totals, after it they count what moves
  totals: {done: 50},
};
