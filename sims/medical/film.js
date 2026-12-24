// What the page must know before the film itself is loaded: the story in seconds.
export const T = {
  slap: 2.2, // a sheet hits the glass right in front of you
  peel: 3.6, // the wind takes it back
  freeze: 6.1, // the storm stops
  scan: 7.0, // the reading frame starts to rise
  read: 10.0, // every sheet has been read
  face: 10.4, // the right ones turn to you, all at once
  stack: 13.5, // the first one lies on the pile
  stacked: 16.7, // all but the last
  sign: 17.7, // the pen starts
  signed: 18.9,
  last: 19.75, // the signed sheet lies on top
  tap1: 20.1, tap2: 20.5, // the pile is knocked straight: now you can read it
  land: 21.5, // the cover falls
  back: 22.8, // one step back
  open: 25.1, // the wind takes the next pile
  loop: 27.8,
};
export const film = {
  first: 1.1, // where the film starts; still-light.webp and still-dark.webp show this moment
  still: 8.7, // the storm hangs in the air and is being read
  rest: T.back + 1.6,
  recount: 0,
  totals: {},
};
