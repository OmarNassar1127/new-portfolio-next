# Card: invoice fraud (invoice-fraud-prevention-platform)

A pendulum hammer splits the invoice of a customer who pays late into small payments. The film is a function of the time `t` and of `late` (1 to 12, how many of the last 12 payments were late).

- `film.js`: the times. `model.js`: the facts, the 12 levels, the quick strikes, the 73 places of the number.
- `motion.js`: the hammer, the invoices, the coins and the shards at time `t`.
- `machine.js`, `slab.js`, `coin.js`: the shapes and materials. `camera.js`: the camera keys.
- `show.js`: draws the film and gives the hammer to the visitor.

Drag: pulls the hammer, let go to strike. Tap or button: strikes for the next customer. A drag does not turn the view.

Check the numbers and the motion: `node sims/fraud/check.mjs`. Check what a visitor does: `node sims/fraud/play.mjs <mockup.html>`.
