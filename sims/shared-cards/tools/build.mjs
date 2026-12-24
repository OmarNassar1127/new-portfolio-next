#!/usr/bin/env node
// Builds one HTML file with everything inside and no network: the "Selected work" section with one card or more.
//   node sims/shared-cards/tools/build.mjs <out.html> <card folder> [<card folder> ...]
// A card folder holds card.json (words and numbers), film.js, show.js and the two stills. esbuild comes from the teardown
// skill, three.js from this repo: the version the hero already loads.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const page = path.join(path.dirname(fileURLToPath(import.meta.url)), '../page'), [out, ...folders] = process.argv.slice(2);
if (!folders.length) { console.error('usage: build.mjs <out.html> <card folder> [...]'); process.exit(2); }
const esbuild = createRequire(path.join(os.homedir(), '.claude/skills/teardown/package.json'))('esbuild');
const b64 = (f) => (fs.existsSync(f) ? fs.readFileSync(f).toString('base64') : '');
const safe = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const cards = folders.map((f) => ({dir: path.resolve(f), id: path.basename(path.resolve(f)), ...JSON.parse(fs.readFileSync(path.join(f, 'card.json')))}));
const article = (c) => `
  <article class="card" id="${c.id}">
    <div class="frame">
      <div class="picture" role="img" aria-label="${safe(c.alt)}">
        <img class="still light" src="data:image/webp;base64,${b64(path.join(c.dir, 'still-light.webp'))}" alt="">
        <img class="still night" src="data:image/webp;base64,${b64(path.join(c.dir, 'still-dark.webp'))}" alt="">
      </div>
      <p class="caption gone" aria-hidden="true"></p>
      <button type="button" class="press" data-back="${safe(c.back ?? 'Back')}">${safe(c.button)}</button>
    </div>
    <p class="hint" aria-hidden="true">${safe(c.hint)}</p>
    <div class="text">
      <div class="words"><h3>${safe(c.title)}</h3><p>${safe(c.text)}</p></div>
      <dl>${c.numbers.map((n) => `<div${n.hot ? ' class="hot"' : ''}><dt>${safe(n.label)}</dt><dd${n.key ? ` data-count="${n.key}" data-after="${safe(n.after ?? '')}"` : ''}>${safe(n.value)}${safe(n.after ?? '')}</dd></div>`).join('')}</dl>
      <p class="note">${safe(c.note)}</p>
    </div>
  </article>`;
const entry = `import {start} from ${JSON.stringify(path.join(page, 'page.js'))};\n` + cards.map((c, i) => `import {film as f${i}} from ${JSON.stringify(path.join(c.dir, 'film.js'))};\nstart(${JSON.stringify(c.id)}, f${i}, () => import(${JSON.stringify(path.join(c.dir, 'show.js'))}));`).join('\n');
const {outputFiles: [js]} = await esbuild.build({stdin: {contents: entry, resolveDir: page, loader: 'js'}, bundle: true, format: 'esm', minify: true, write: false, target: 'es2022', legalComments: 'none', logLevel: 'warning'});
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Selected work</title>
<style>@font-face{font-family:"Mona Sans";font-weight:200 900;font-display:block;src:url(data:font/woff2;base64,${b64(path.join(page, 'mona-sans.woff2'))}) format("woff2")}
${fs.readFileSync(path.join(page, 'style.css'))}</style>
</head>
<body>
<main>
  <header class="section">
    <div><h2>Selected work</h2><p>What I built, and what it delivered.</p></div>
    <button type="button" class="theme" aria-label="Dark mode" aria-pressed="false"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg></button>
  </header>
${cards.map(article).join('\n')}
</main>
<script type="module">${js.text.replace(/<\/script/g, '<\\/script')}</script>
</body>
</html>
`;
fs.writeFileSync(out, html);
console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB (script ${(js.text.length / 1024).toFixed(0)} KB)`);
