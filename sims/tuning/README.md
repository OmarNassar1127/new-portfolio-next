# tuning: the agent that rewrites its own instructions

A machine like a giant ball bearing fires 50 balls at the number 50, which is made of 50 blocks with a socket. Ball i is question i of a recorded run. 40 go in. The machine takes itself apart, the ten misses hit the disc with the instructions and write new lines, and the machine closes. Then all 50 go in. The same test again gives 47.

The film of the card on the home page. The parts that all cards share are in `../shared-cards/`.

| File | Contents |
|---|---|
| `questions.json` | The recorded run of 16 December 2026: questions, answers, reasons, old and new instructions. `data.mjs` makes it from git commit 2b4e0bb. Do not edit it by hand. |
| `model.js` | The number, the lines on the disc, the ten hits, the three volleys, the counters |
| `film.js` | The times of the story, in seconds |
| `balls.js` | The place of each ball at each moment |
| `rig.js` | The place of the machine and of the disc |
| `machine.js`, `shapes.js` | The parts of the machine and the tools that turn and cut them |
| `disc.js`, `chips.js` | The engraved disc and the curls of steel |
| `wall.js` | The number out of 50 blocks |
| `slab.js`, `catch.js` | A ball that unfolds into a message, and the words of a caught ball |
| `camera.js`, `show.js` | The camera, the captions, and what the visitor can do |

All positions are functions of the time of the film. "Ask all 50" runs the time backwards to the first volley.

```
node sims/tuning/check.mjs                      # counts what moves, compares it with the recorded run
node sims/tuning/play.mjs <mockup.html>         # does what a visitor does, in WebKit
```

To change a line on the disc, use words that are in the recorded instructions. `check.mjs` fails if they are not.
