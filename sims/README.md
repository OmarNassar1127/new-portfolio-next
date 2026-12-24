# Simulators

Source for the three.js simulator pages in `public/sims/`. The pages are built with the teardown skill kit (`~/.claude/skills/teardown`), not by Next.js.

## Project cards

Each card in "Selected work" on the home page is a film in a folder of its own. All films use `shared-cards/`. Its README tells how to start a new one.

| Folder | Project page | The film | Ends in |
|---|---|---|---|
| `qa-swarm/` | `ai-qa-agents` | A swarm of agents tests an app | 90 |
| `inapp/` | `in-app-support-agent` | 100 questions rain on a small square on a phone | 73% |
| `tuning/` | `self-improving-support-agent` | A machine rewrites its own instructions | 50 |
| `fraud/` | `invoice-fraud-prevention-platform` | A hammer splits an invoice into small payments | 73% |
| `medical/` | `medical-technical-file-builder` | A storm of paper becomes one file | 1 week |
| `voice/` | `ai-customer-support` | A reception bell that answers for a whole week | 24/7 |

### How the site uses them

- Next.js builds the films from these folders. `lib/films.ts` loads them on demand. There is no build step and no copy in `public/`. three.js is the version from `package.json`, in the same file as the hero sculpture.
- `data/work-cards.ts` holds the order of the cards and the Dutch words. The English words are in `card.json` of each film. When you change `card.json`, change the Dutch too.
- `shared-cards/captions-nl.js` holds the Dutch of all captions. A film gives its captions in English.
- `createShow` gets `lang` (`en` or `nl`) for the words inside the picture. The questions in `tuning/` stay English, because they are a recorded test.
- `public/images/cards/` holds the stills: per film two languages, two themes and two shapes (wide, phone). They show until the film draws.

### After a change to a film

```
B=sims/shared-cards/tools; node $B/build.mjs /tmp/<card>.html sims/<card>
node sims/<card>/check.mjs                       # the numbers
node sims/<card>/play.mjs /tmp/<card>.html       # what a visitor does
node $B/words.mjs /tmp/<card>.html               # captions without Dutch
node $B/stills.mjs /tmp/<card>.html sims/<card> --site   # when the first moment of the film changed
```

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

Check stills of the film:

```
TEARDOWN_OUT=/tmp/qa node ~/.claude/skills/teardown/sims/build.mjs ./sims/qa-rig-film
TEARDOWN_OUT=/tmp/qa node ~/.claude/skills/teardown/sims/capture.mjs qa-rig-film --size 1600x900 --stills every:3 --cols 3 --out /tmp/qa/sheet.png
```
