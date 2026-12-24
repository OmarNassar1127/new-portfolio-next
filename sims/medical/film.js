// What the page must know before the film itself is loaded: the story in seconds.
export const T = {
  slap: 2.2, // a sheet hits the glass right in front of you
  peel: 3.7, // the wind takes it back
  freeze: 6.3, // the storm stops
  scan: 7.3, // the reading frame starts to rise
  read: 10.4, // every sheet has been read
  face: 10.9, // the right ones turn to you, all at once
  stack: 12.5, // the first one lies on the pile
  stacked: 15.9, // all but the last
  sign: 16.9, // the pen starts
  signed: 18.1,
  last: 19.0, // the signed sheet lies on top
  tap1: 19.35, tap2: 19.75, // the pile is knocked straight: now you can read it
  land: 20.8, // the cover falls
  back: 22.1, // one step back
  open: 24.3, // the wind takes the next pile
  loop: 27,
};
export const film = {
  first: 0.6, // where the film starts; still-light.webp and still-dark.webp show this moment
  still: 9.2, // the storm hangs in the air and is being read
  rest: T.back + 1.6,
  recount: 0,
  totals: {},
};
