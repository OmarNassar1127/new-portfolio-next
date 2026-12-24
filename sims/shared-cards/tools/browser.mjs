// Opens a built mockup in Safari's engine, for the other tools. bare: only the picture, filling the window.
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';

const {webkit} = createRequire(path.join(os.homedir(), '.claude/skills/shot/shot.mjs'))('playwright');
export async function open(html, {width = 1440, height = 900, scale = 1, phone = false, quiet = false, dark = false, bare = false, nl = false, card = 0} = {}) {
  const browser = await webkit.launch();
  const page = await (await browser.newContext({viewport: {width, height}, deviceScaleFactor: scale, isMobile: phone, hasTouch: phone, reducedMotion: quiet ? 'reduce' : 'no-preference'})).newPage();
  page.on('pageerror', (e) => console.log('ERROR', e.stack.slice(0, 700)));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('CONSOLE', m.text().slice(0, 700)));
  page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) console.log('NETWORK', r.url()); });
  await page.goto('file://' + path.resolve(html) + (nl ? '#nl' : ''));
  if (bare) await page.addStyleTag({content: 'main{max-width:none!important;padding:0!important}.section,.hint,.caption,.press,.text{display:none!important}.card{margin:0!important;border:0!important;border-radius:0!important}.picture{height:100vh!important;max-height:none!important}'});
  if (dark) await page.evaluate(() => document.querySelector('.theme').click());
  await page.evaluate((i) => scrollTo(0, document.querySelectorAll('.card')[i].offsetTop - 14), card);
  await page.waitForFunction((i) => window.CARDS[i].show, card, {timeout: 20000});
  await page.waitForTimeout(700);
  return {browser, page};
}
