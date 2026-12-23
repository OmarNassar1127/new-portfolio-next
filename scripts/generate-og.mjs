// Renders scripts/generate-og.html to public/og-image.png with the site's own font.
// Needs a build in out/ and Playwright (set PLAYWRIGHT_DIR to a folder that has it).
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
const { webkit } = createRequire(path.join(process.env.PLAYWRIGHT_DIR || process.cwd(), '/'))('playwright');
const files = (dir) => readdirSync(dir, { recursive: true }).map((f) => path.join(dir, f));
const css = files('out/_next/static').filter((f) => f.endsWith('.css')).map((f) => readFileSync(f, 'utf8')).join('\n');
const face = [...css.matchAll(/@font-face\s*{[^}]*}/g)].map((m) => m[0]).find((f) => /Mona Sans/.test(f) && !/italic|Fallback/i.test(f) && /U\+(\?\?|0{0,4}-0{0,2}FF)/i.test(f));
if (!face) throw new Error('Mona Sans not found in out/: run the build first');
const file = files('out/_next/static').find((f) => f.endsWith(path.basename(face.match(/url\(["']?([^)"']+)/)[1])));
const font = `@font-face{font-family:Mona;font-weight:200 900;font-stretch:75% 125%;src:url(data:font/woff2;base64,${readFileSync(file, 'base64')})}`;
const browser = await webkit.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(readFileSync('scripts/generate-og.html', 'utf8').replace('/*FONTS*/', font));
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: 'public/og-image.png' });
await browser.close();
