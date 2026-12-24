#!/usr/bin/env node
// Shoots the first frame of a film for the light and the dark site: what a visitor sees until the film runs.
//   node sims/shared-cards/tools/stills.mjs <mockup.html> <card folder>          into the card folder, for the mockup; build it again after this
//   node sims/shared-cards/tools/stills.mjs <mockup.html> <card folder> --site   into public/images/cards, for the site: also in Dutch, and upright for phones
import path from 'node:path';
import {createRequire} from 'node:module';
import {open} from './browser.mjs';

const sharp = createRequire(import.meta.url)('sharp'), [html, folder, site] = process.argv.slice(2), id = path.basename(path.resolve(folder));
const WIDE = {width: 1560, height: 600}, UPRIGHT = {width: 361, height: 471, scale: 2, phone: true};
for (const lang of site ? ['en', 'nl'] : ['en']) for (const theme of ['light', 'dark']) for (const [end, size] of site ? [['', WIDE], ['-phone', UPRIGHT]] : [['', WIDE]]) {
  const {browser, page} = await open(html, {...size, quiet: true, bare: true, dark: theme === 'dark', nl: lang === 'nl'});
  await page.evaluate(() => { const {show, film} = window.CARDS[0]; show.at(film.first); });
  const file = site ? new URL(`../../../public/images/cards/${id}-${lang}-${theme}${end}.webp`, import.meta.url).pathname : path.join(folder, `still-${theme}.webp`);
  const {size: bytes} = await sharp(await page.screenshot()).webp({quality: 82}).toFile(file);
  console.log(`${path.basename(file)} ${(bytes / 1024).toFixed(0)} KB`);
  await browser.close();
}
