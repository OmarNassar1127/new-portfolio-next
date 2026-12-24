#!/usr/bin/env node
// Shoots the first frame of a film for the light and the dark site: what a visitor sees until the film runs.
// Build the mockup, run this, build again:  node sims/shared-cards/tools/stills.mjs <mockup.html> <card folder>
import path from 'node:path';
import {createRequire} from 'node:module';
import {open} from './browser.mjs';

const sharp = createRequire(import.meta.url)('sharp'), [html, folder] = process.argv.slice(2);
for (const name of ['light', 'dark']) {
  const {browser, page} = await open(html, {width: 1560, height: 600, quiet: true, bare: true, dark: name === 'dark'});
  await page.evaluate(() => { const {show, film} = window.CARDS[0]; show.at(film.first); });
  const {size} = await sharp(await page.screenshot()).webp({quality: 82}).toFile(path.join(folder, `still-${name}.webp`));
  console.log(`still-${name}.webp ${(size / 1024).toFixed(0)} KB`);
  await browser.close();
}
