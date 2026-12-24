#!/usr/bin/env node
// Plays a film once in real time on a laptop and a phone screen and measures it.
//   node sims/shared-cards/tools/perf.mjs <mockup.html> [seconds]
import {open} from './browser.mjs';

const [html, seconds = '26'] = process.argv.slice(2);
for (const [name, o] of [['laptop 1440x900 @2x', {scale: 2}], ['phone 393x740 @3x', {width: 393, height: 740, scale: 3, phone: true}]]) {
  const {browser, page} = await open(html, o);
  const r = await page.evaluate((frames) => new Promise((done) => {
    const card = window.CARDS[0], show = card.show, play = show.play, work = [], gaps = [];
    let last = 0;
    show.play = (dt) => { const a = performance.now(); play(dt); work.push(performance.now() - a); };
    requestAnimationFrame(function f(now) {
      if (last) gaps.push(now - last);
      last = now;
      if (gaps.length < frames) return requestAnimationFrame(f);
      const q = (a, p) => +[...a].sort((x, y) => x - y)[Math.floor(a.length * p)].toFixed(1);
      done({'ms per frame, middle': q(gaps, 0.5), 'ms per frame, slowest 1%': q(gaps, 0.99), 'frames over 25 ms': `${gaps.filter((x) => x > 25).length} of ${gaps.length}`, 'script ms, middle': q(work, 0.5), 'script ms, slowest 5%': q(work, 0.95), sharpness: card.ratio, ...show.stats?.()});
    });
  }), Math.round(+seconds * 60));
  console.log(name, r);
  await browser.close();
}
