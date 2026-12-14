import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { REQUIRED_VIEWPORTS, readProof, previewFailure } from './qa-contract.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'taste-qa-test-'));
const qa = fileURLToPath(new URL('./qa.mjs', import.meta.url));
const choose = fileURLToPath(new URL('./choose.mjs', import.meta.url));
const proof = { label: 'Keyboard test', action: { type: 'press', selector: '#next', key: 'Enter' },
  before: 'Frame 1', expect: { selector: '#state', state: 'text', value: 'Frame 2' } };
const page = path.join(dir, 'fixture.html');
const contract = page + '.taste-proof.json';
const state = { schema: 2, sha: 'test', viewportSizes: REQUIRED_VIEWPORTS, screenshotViewports: REQUIRED_VIEWPORTS,
  reducedMotionChecked: REQUIRED_VIEWPORTS, errors: 0 };
const run = (script, args) => spawnSync(process.execPath, [script, ...args], {
  cwd: dir, env: process.env, encoding: 'utf8', timeout: 60000 });
try {
  fs.writeFileSync(contract, JSON.stringify(proof));
  const contractHash = readProof(contract).sha;
  assert.match(contractHash, /^[a-f0-9]{64}$/);
  assert.equal(previewFailure(state, 'test'), null);
  assert.match(previewFailure({ ...state, viewportSizes: ['390x844', '1440x900'] }, 'test'), /must cover/);
  assert.match(previewFailure({ ...state, reducedMotionChecked: ['360x800'] }, 'test'), /must cover/);
  assert.match(previewFailure({ ...state, screenshotViewports: ['360x800'] }, 'test'), /screenshots/);
  assert.match(previewFailure(state, 'different'), /edited/);
  assert.match(previewFailure(state, 'test', contractHash), /interaction proof/);
  fs.writeFileSync(contract, JSON.stringify({ ...proof, action: { ...proof.action, type: 'evaluate' } }));
  assert.throws(() => readProof(contract), /click or press/);
  fs.writeFileSync(contract, JSON.stringify(proof));
  // A changed sketch must not be confirmed on the evidence of an earlier board.
  const choiceDir = path.join(dir, 'taste-choice');
  fs.writeFileSync(page, 'Changed');
  fs.mkdirSync(choiceDir);
  fs.writeFileSync(path.join(choiceDir, 'candidates.json'), JSON.stringify({ candidates: [{ style: 'broadsheet-gazette', file: page, sha: 'old' }] }));
  const confirm = run(choose, ['--confirm', 'broadsheet-gazette', '--by', 'user']);
  assert.equal(confirm.status, 1, confirm.stderr);
  assert.match(confirm.stderr, /changed or moved/);
  if (!process.argv.includes('--unit')) {
    const fixture = (style) => '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Proof fixture</title><style>body{margin:25px;background:#f3f0ed;color:#21332c;font:19px system-ui}button{padding:12px}h1{font-size:24px}' + style + '</style><h1>Interaction proof for a short chapter</h1><p id="state">Frame 1</p><button id="next">Next frame</button><script>next.onclick=()=>state.textContent="Frame 2"</script></html>';
    const qaRun = () => {
      const ret = run(qa, [page, '--json', '--wait', '1', '--no-install']);
      assert.ok(ret.stdout.trim().startsWith('{'), ret.stderr || String(ret.error));
      return [ret.status, JSON.parse(ret.stdout)];
    };
    fs.writeFileSync(page, fixture(''));
    let [status, report] = qaRun();
    assert.equal(status, 0, JSON.stringify(report.findings));
    assert.equal(report.proof.length, 8);
    assert.ok(report.proof.every((p) => p.ok && p.before === 'Frame 1' && p.observed === 'Frame 2' && fs.existsSync(p.screenshot)));
    const stamp = JSON.parse(fs.readFileSync(path.join(dir, 'taste-qa', 'qa-stamp.json'), 'utf8'))[page];
    assert.equal(previewFailure(stamp, stamp.sha, contractHash), null);
    fs.writeFileSync(contract, JSON.stringify({ ...proof, expect: { ...proof.expect, value: 'Frame 9' } }));
    [status, report] = qaRun();
    assert.equal(status, 1);
    assert.ok(report.proof.every((p) => !p.ok && p.observed === 'Frame 2'));
    fs.unlinkSync(contract);
    fs.writeFileSync(page, fixture('@keyframes rotate{to{transform:rotate(20deg)}}@media(min-width:1000px){#next{animation:rotate 2s infinite}}'));
    [status, report] = qaRun();
    assert.equal(status, 1);
    const violations = report.findings.filter((f) => f.id === 'reduced-motion-ignored');
    assert.deepEqual(violations.map((f) => f.vp), ['1440x900']);
  }
  console.log('Taste QA: ' + (process.argv.includes('--unit') ? 'contract/gate/candidate unit tests' : 'contract and real Chromium keyboard, failed proof and desktop reduced-motion regression') + ' passed.');
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
