# Voice card: the front desk

The film for `ai-customer-support`. A reception bell stands in a round field of steel beads. A question falls on the bell, the answer runs through the beads as a wave, and one word of it stays. The film lasts one week, from Monday 09:00 to Monday 09:00. Its 168 hours are 168 blocks. At the end they form "24/7": 56 cells, three deep.

| File | What it does |
|---|---|
| `model.js` | facts, times, the clock, the questions, the shape of speech |
| `place.js` | the studio with a light that moves with the hour (copy of `shared-cards/studio.js`, changed) |
| `sea.js` | the beads: wave and words are calculated in the shader. `seaAt` is also used by the mirror of the bell |
| `bell.js`, `bubbles.js`, `hours.js`, `heavens.js` | the bell, the questions, the 168 blocks, the sun and the moon |
| `desk.js` | one visitor, from question to answer |
| `show.js`, `camera.js` | the film, and what a visitor can do |
| `sound.js` | sound made in code, off until the visitor presses the button |

Check the facts: `node sims/voice/check.mjs`. Check what a visitor does: `node sims/voice/play.mjs <mockup.html>`.

`show.js` adds the sound button to the card itself, because the shared page has one button only.
