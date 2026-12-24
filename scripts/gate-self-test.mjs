/** Regression tests for the Stop hook and the Taste Gate.  --browser also renders pages, including every catalog specimen. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';

const SKILL = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'taste-engine');
const at = (name, root = SKILL) => path.join(root, 'scripts', name);
const { changedUiFiles } = await import(at('targets.mjs'));
const { REVIEW_SECTIONS, checkReview, countFailures, reviewPath } = await import(at('critique.mjs'));
const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'taste-gate-test-')));
// a developer's own core.quotePath must not decide the outcome
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(GIT_|TASTE_)/.test(k)));
const sh = (cwd, cmd, ...args) => spawnSync(cmd, args, { cwd, env, encoding: 'utf8' });
const hook = (cwd, root = SKILL) => spawnSync(process.execPath, [at('slop-check.mjs', root), '--hook', '--stdin'], { cwd, env, input: '{}', encoding: 'utf8' });
const put = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
const BAD = '<!doctype html><html lang="en"><head><style>.a{transition:all .3s}</style></head><body>x</body></html>';
const SAW = ['The slab reads first, then the headline, then the total in the corner.', 'Headline leads; the marked words come second and the slider is the first action.',
  'Dragging the slider makes the letter shorter, which only this product does.', 'Hairlines stay crisp and the punctuation hangs correctly at double size.',
  'The control sits inside the art, under the text it is editing.', 'Swap in a bank and the letter-as-interface breaks: the slider edits a sentence, not a balance.', 'First round fixed a broken headline wrap; second round enlarged the letter.'];
const review = (page, shot, answers = SAW, url = null) => put(reviewPath(page, url), `Looked at ${shot}\n` + REVIEW_SECTIONS.map((s, i) => `## ${s}\n${answers[i]}\n`).join('\n'));

function unit() {
  // a pass resets the count; a run that only lacked its review is not a failure
  assert.equal(countFailures([{ pass: false, reviewOnly: true }, { pass: false }, { pass: true }, { pass: false }]), 1);
  assert.equal(countFailures([{ pass: false, reviewOnly: true }]), 0);

  const page = path.join(tmp, 'r', 'p.html');
  review(page, 'shot.png'); assert.equal(checkReview(page, ['shot.png']).ok, true);
  review(page, 'shot.png', SAW.map((_, i) => (i === 5 ? 'No — because ' : '') + 'x'.repeat(60 + i))); assert.match(checkReview(page, ['shot.png']).why, /filler/);
  review(page, 'shot.png', SAW.map((s, i) => (i === 5 ? s : SAW[0]))); assert.match(checkReview(page, ['shot.png']).why, /same text/);

  // every changed page is found: new folder, non-ASCII name, rename, any cwd, while a tracked file changed too
  const repo = path.join(tmp, 'demo', 'repo'); put(path.join(repo, 'ok.css'), '.x{color:red}'); put(path.join(repo, 'old.html'), BAD + '<!-- long enough to be detected as a rename -->');
  for (const a of [['init', '-q'], ['add', '.'], ['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'i'], ['mv', 'old.html', 'renamed page.html']]) assert.equal(sh(repo, 'git', ...a).status, 0);
  put(path.join(repo, 'ok.css'), '.x{color:blue}');
  for (const f of ['site/index.html', '首页.html', 'node_modules/x/a.html', '.cache/b.html']) put(path.join(repo, f), BAD);
  const expected = ['ok.css', 'renamed page.html', 'site/index.html', '首页.html'].sort();
  assert.deepEqual(changedUiFiles(repo).map((f) => f.replace(/\\/g, '/')).sort(), expected);
  assert.ok(changedUiFiles(path.join(repo, 'site')).includes('index.html'));
  const out = hook(repo); assert.equal(out.status, 2);
  for (const f of ['site/index.html', '首页.html']) assert.match(out.stderr.replace(/\\/g, '/'), new RegExp(f + ':1 \\(no-transition-all\\)'));

  // the skill works from a path with spaces and non-ASCII characters, and ignores its own installed files
  const home = path.join(tmp, '我的 skills', 'taste-engine'); fs.cpSync(SKILL, home, { recursive: true });
  const own = spawnSync(process.execPath, [at('slop-check.mjs', home), path.join(home, 'assets', 'styles', 'klein-monolith.html')], { encoding: 'utf8' });
  assert.doesNotMatch(own.stdout, /taste-gate-unpassed/);
  assert.deepEqual(changedUiFiles(path.dirname(home)), []);

  // components: linted always, gated once a style was chosen
  const app = path.join(tmp, 'app'); put(path.join(app, 'package.json'), '{}'); put(path.join(app, 'src/App.tsx'), 'export default () => <main className="p-2">x</main>');
  put(path.join(app, 'index.html'), '<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width"></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>');
  assert.equal(hook(app).status, 0);
  put(path.join(app, 'taste-choice/choice.json'), JSON.stringify({ style: 'klein-monolith', confidence: 'high' }));
  const gated = hook(app); assert.equal(gated.status, 2); assert.match(gated.stderr, /never rendered from a dev server[\s\S]*--url/);
}

const run = (cwd, script, ...args) => new Promise((done) => {
  const p = spawn(process.execPath, [at(script), ...args], { cwd, env }); let out = '';
  p.stdout.on('data', (d) => out += d); p.stderr.on('data', (d) => out += d); p.on('close', (status) => done({ status, out }));
});

async function framework() {
  const app = path.join(tmp, 'site'), src = path.join(app, 'src/Page.tsx');
  put(path.join(app, 'package.json'), '{}'); put(src, 'export default () => <Specimen/>'); put(path.join(app, 'src/Part.tsx'), 'export const Part = () => null');
  const specimen = path.join(SKILL, 'assets');
  const server = http.createServer((q, r) => { const f = path.join(specimen, new URL(q.url, 'http://x').pathname); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.setHeader('content-type', { '.css': 'text/css', '.html': 'text/html', '.woff2': 'font/woff2' }[path.extname(f)] || 'text/plain'); r.end(fs.readFileSync(f)); });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const origin = `http://127.0.0.1:${server.address().port}`, url = origin + '/styles/warm-editorial-calm.html';
  try {
    assert.equal((await run(app, 'critique.mjs', src)).status, 2);
    assert.equal((await run(app, 'critique.mjs', src, '--url', origin + '/missing')).status, 2);
    const first = await run(app, 'critique.mjs', src, '--url', url);
    assert.equal(first.status, 1); assert.match(first.out, /does not count towards the limit/);
    review(src, first.out.match(/critique-route-[^\s,]+-1440x900\.png/)[0], SAW, url);
    const second = await run(app, 'critique.mjs', src, '--url', url); assert.equal(second.status, 0, second.out);
    const qa = await run(app, 'qa.mjs', src, '--url', url, '--wait', '300'); assert.equal(qa.status, 0, qa.out);
    put(path.join(app, 'taste-choice/choice.json'), JSON.stringify({ style: 'warm-editorial-calm', confidence: 'high' }));
    put(path.join(app, 'taste-choice/routes.json'), JSON.stringify([{ entry: 'src/Page.tsx', url, components: ['src/Part.tsx'] }]));
    const copied = hook(app); assert.equal(copied.status, 2);   // the only complaint left: this fixture IS the specimen
    assert.match(copied.stderr, /DERIVATIVE/); assert.doesNotMatch(copied.stderr, /never|edited|does not apply|could not run/);
    fs.appendFileSync(path.join(app, 'src/Part.tsx'), '\n// edited');
    assert.match(hook(app).stderr, /edited after the last run/);
  } finally { server.close(); }
}

async function specimens() {
  const dir = path.join(SKILL, 'assets', 'styles');
  const pages = fs.readdirSync(dir).filter((f) => f.endsWith('.html')).map((f) => path.join(dir, f));
  const n = Math.max(1, Math.min(4, Math.floor(os.availableParallelism() / 2)));
  const reports = await Promise.all(Array.from({ length: n }, async (_, k) => {
    const cwd = path.join(tmp, 'cal' + k); fs.mkdirSync(cwd);
    const r = await run(cwd, 'critique.mjs', '--calibrate', ...pages.filter((_, i) => i % n === k), '--json');
    return JSON.parse(r.out.slice(r.out.indexOf('[')));
  }));
  const failing = reports.flat().filter((r) => !r.pass);
  assert.equal(reports.flat().length, pages.length);
  assert.equal(failing.length, 0, 'specimens below the Taste Gate:\n' + failing.map((r) => `${path.basename(r.file)} ${r.score}: ${r.reasons.join(' | ')}`).join('\n'));
  return pages.length;
}

try {
  unit();
  if (process.argv.includes('--browser')) { await framework(); const n = await specimens(); console.log(`Taste Gate: unit, dev-server and specimen tests passed (${n} specimens).`); }
  else console.log('Taste Gate: hook, review and counting tests passed.');
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
