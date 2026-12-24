#!/usr/bin/env node
// Finds captions without a Dutch line in captions-nl.js: plays every film from start to end on both sizes, and does what
// a visitor can do. Exit code 1 if one is missing.   node sims/shared-cards/tools/words.mjs <mockup.html> [<mockup.html> ...]
import {dutch} from '../captions-nl.js';
import {open} from './browser.mjs';

let missing = 0;
for (const html of process.argv.slice(2)) {
  const said = new Set();
  for (const size of [{}, {width: 393, height: 740, phone: true}]) {
    const {browser, page} = await open(html, {...size, quiet: true});
    for (const s of await page.evaluate(() => {
      const show = window.CARDS[0].show, all = new Set(), hear = () => all.add(show.caption ?? ''), run = (s) => { for (let i = 0; i < s * 15; i++) { show.play(1 / 15); hear(); } };
      for (let t = 0; t < 40; t += 0.1) { show.at(t); hear(); } // longer than any film: past the end it says its first line
      for (let i = 0; i < 12; i++) { show.at(0.3); show.press(); run(i ? 9 : 34); }
      if (show.take) for (let i = 0; i < 50; i++) { show.at(9); show.take(i); hear(); run(0.3); } // tuning: every ball
      if (show.dive) for (let i = 0; i < 5; i++) { show.at(9); show.dive(i); hear(); } // swarm: every kind of customer
      for (let t = 1; t < 34; t += 1.5) for (let x = 0.06; x < 1; x += 0.11) for (let y = 0.12; y < 1; y += 0.13) { show.at(t); show.tap?.(x, y); show.play(0.05); hear(); }
      return [...all];
    })) if (s) said.add(s);
    await browser.close();
  }
  const none = [...said].filter((s) => !dutch(s));
  missing += none.length;
  console.log(html.split('/').at(-1), said.size, 'captions,', none.length, 'without Dutch');
  none.forEach((s) => console.log('   ', s));
}
process.exit(missing ? 1 : 0);
