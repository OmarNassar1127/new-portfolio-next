// Makes questions.json from the recorded run of 16 December 2026, which is in git at 2b4e0bb. Run it again only when that
// run is replaced:  node sims/tuning/data.mjs
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';

const show = (f) => execFileSync('git', ['show', `2b4e0bb:${f}`], {cwd: import.meta.dirname, encoding: 'utf8'});
const all = JSON.parse(show('public/data/hillclimb-questions.json'));
const runs = [...show('data/hillclimb.ts').matchAll(/^ {2}'([01]{50})',$/gm)].map((m) => m[1]);
const page = show('public/sims/hillclimb.html'), from = page.indexOf('const RUN = ') + 12;
const rounds = JSON.parse(page.slice(from, page.indexOf('};', from) + 1)).rounds, lines = (op) => rounds[1].diff.filter((d) => d.op === op && d.line).map((d) => d.line);
// a question that was right in all three runs needs one answer; the others keep what they need to compare
const questions = all.map((q, i) => (runs.every((r) => r[i] === '1') ? {q: q.question, a: [q.answers[0]]} : {q: q.question, a: q.answers, why: q.reasons, ...(q.changed && {changed: q.changed})}));
fs.writeFileSync(new URL('questions.json', import.meta.url), JSON.stringify({runs, before: lines('-'), after: lines('+'), questions}, null, 1) + '\n');
console.log(runs.map((r) => r.split('1').length - 1), questions.length, 'questions', lines('-').length, 'old lines', lines('+').length, 'new lines');
