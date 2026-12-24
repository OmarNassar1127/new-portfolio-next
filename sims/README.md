# Simulators

Source for the three.js simulator pages in `public/sims/`. The pages are built with the teardown skill kit (`~/.claude/skills/teardown`), not by Next.js.

## Project cards

The films on the project cards are in one folder each. They share `shared-cards/`; its README tells how to start one.

- `qa-swarm/`: a swarm of agents tests an app. `model.js` holds the numbers and the times, `swarm.js` the agents, `cubes.js` the reports and the checker, `lens.js` its lens, `eyes.js` the eyes of the agents, `app.js` the made-up lamp shop, `stage.js` the shapes, `show.js` the film and what the visitor can do. Status: mockup, not on the site.

Check the numbers: `node sims/qa-swarm/check.mjs`. Check what a visitor does: `node sims/qa-swarm/play.mjs <mockup.html>`.

## qa-rig

The QA rig on `/projects/ai-qa-agents`.

- `qa-rig-shared/model.js`: the model. One input: the run position, 0 to 52. All totals come from here.
- `qa-rig-shared/rig.js`, `stage.js`, `screens.js`: the geometry, the renderer and the canvas screens.
- `qa-rig-shared/console.js`: the panels. Two layouts: wide (1600 x 900) and tall (900 x 1500, phones).
- `qa-rig-shared/film.js`: the tour script and `render(t)`.
- `qa-rig-shared/live.js`: the interactive page.

Build and publish:

```
TEARDOWN_OUT=/tmp/qa node ~/.claude/skills/teardown/sims/build.mjs ./sims/qa-rig-live
cp /tmp/qa/dist/qa-rig-live.html public/sims/qa-rig.html
```

The moving picture on the homepage card is a third page, `qa-rig-card/main.js`: no panels, no controls, paused while the card cannot be seen.

```
TEARDOWN_OUT=/tmp/qa node ~/.claude/skills/teardown/sims/build.mjs ./sims/qa-rig-card
cp /tmp/qa/dist/qa-rig-card.html public/sims/qa-rig-card.html
```

Its still, `public/images/scenes/qa-rig.webp`, shows until the page draws its first frame.

Check stills of the film:

```
TEARDOWN_OUT=/tmp/qa node ~/.claude/skills/teardown/sims/build.mjs ./sims/qa-rig-film
TEARDOWN_OUT=/tmp/qa node ~/.claude/skills/teardown/sims/capture.mjs qa-rig-film --size 1600x900 --stills every:3 --cols 3 --out /tmp/qa/sheet.png
```
