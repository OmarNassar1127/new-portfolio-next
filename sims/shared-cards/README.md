# Shared parts of the project cards

Each card is a film that a visitor can touch. All cards use this folder. The first card, `sims/qa-swarm/`, is the full example.

## Start a new card

```
cp -r sims/shared-cards/starter sims/<card>
sed -i '' "s#'\.\./#'../shared-cards/#" sims/<card>/show.js
B=sims/shared-cards/tools; OUT=/tmp/<card>.html
node $B/build.mjs $OUT sims/<card>          # one HTML file, no network; give more folders for more cards on one page
node $B/stills.mjs $OUT sims/<card>         # makes the two stills; then build again
node $B/sheet.mjs $OUT /tmp/s.png 1360x600 1,3,5,8 [--dark] [--page]   # moments side by side; phone: 361x458
node $B/perf.mjs $OUT                       # frame times on a laptop and a phone screen
```

## The files

| File | What you get |
|---|---|
| `studio.js` | `createStudio`: renderer, sun, shade, floor, light and dark colours, `mats`, `many()` for instances, `balls()`, `mist()`, `alone()` for the ending |
| `view.js` | `createView`: camera keys, drag with weight, `cut()` for a smooth jump, `place(t, there)` for your own camera place, `ray()` for taps |
| `number.js` | the ending: `numberCells('73%')`, `ending()`, `landed()`, `jump()`, `thud()`, `lastFall()`, `curtain()` |
| `card.js` | `mountCard`: loads near the screen, draws only when visible, gives memory back far away, fewer pixels on a slow device, still for no motion |
| `util.js` | easing, `spring`, `dent`, seeded `rng` |

## What `show.js` must return

`play(dt)`, `at(t)`, `time`, `counts`, `press()`, `grab()`, `drag()`, `release()`, `setDark()`, `size()`, `warm()`, `dispose()`. Optional: `caption`, `tap(x, y)`, `over(x, y)`, `hover(x, y, on)`, `leave()` with `inside`.

## Rules

1. Make the film a pure function of `t`. Use `rng(seed)`, not `Math.random`. The first and the last moment of the loop are the same.
2. One list of events moves the pieces and gives `counts`. Do not type a number twice.
3. Orange is only for what the film is about. The rest is steel, off-white and grey.
4. End with the signature: camera key from `ending()`, `curtain()` into `studio.alone()`, all pieces but one in place 0.9 s before the end, the last one with `lastFall()`, then `jump()` and `thud()`. Hold for 1.5 s or more. The number stands in the middle (`x` 0). A long number: multiply `CELL`, `CUBE` and `cells.width` by the same factor.
5. A material of your own: `studio.misty(material)`, or it does not take part in the ending. A `ShaderMaterial`: see `qa-swarm/stage.js`.
6. Draw text or screens in a canvas with "Mona Sans". The font is ready when `createShow` runs.
