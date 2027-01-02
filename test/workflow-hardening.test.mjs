import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { verifyActionContract } from '../scripts/verify-action-contract.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTRACT_FILES = [
  'actions/setup-node-26/action.yml',
  'scripts/check-node-version.mjs',
  '.github/workflows/quality.yml',
  '.github/workflows/visual-quality.yml',
];

function read(file) {
  return fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
}

// Copies the contract files to a temporary folder and changes one of them.
function fixtureWith(t, file, change) {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-common-actions-'));
  t.after(() => fs.rmSync(tempRoot, { recursive: true, force: true }));
  for (const name of CONTRACT_FILES) {
    const original = read(name);
    const content = name === file ? change(original) : original;
    if (name === file) assert.notEqual(content, original, 'the fixture must change ' + file);
    fs.mkdirSync(path.dirname(path.join(tempRoot, name)), { recursive: true });
    fs.writeFileSync(path.join(tempRoot, name), content);
  }
  return tempRoot;
}

for (const file of ['.github/workflows/quality.yml', '.github/workflows/visual-quality.yml']) {
  test(`the contract rejects a checkout that keeps its token in ${file}`, (t) => {
    const removed = fixtureWith(t, file, (text) => text.replace(/^ +persist-credentials: false\n/m, ''));
    assert.throws(() => verifyActionContract({ rootDir: removed }), /persist-credentials: false/);
    const enabled = fixtureWith(t, file, (text) => text.replace('persist-credentials: false', 'persist-credentials: true'));
    assert.throws(() => verifyActionContract({ rootDir: enabled }), /persist-credentials: false/);
  });
}

test('the contract rejects third-party actions pinned to a movable tag', (t) => {
  for (const file of CONTRACT_FILES.filter((name) => name.endsWith('.yml'))) {
    const tempRoot = fixtureWith(t, file, (text) => text + '\n      - uses: example/action@v1\n');
    assert.throws(() => verifyActionContract({ rootDir: tempRoot }), /full commit SHA/);
  }
});

test('the security audit covers the reusable actions as well as the workflows', () => {
  assert.match(read('.github/workflows/quality.yml'), /--strict-collection --min-severity low \.github\/workflows actions$/m);
});

test('the runtime check in the reusable action accepts only the exact Node.js version', { skip: process.platform === 'win32' && 'needs a POSIX shell' }, (t) => {
  const block = read('actions/setup-node-26/action.yml').split(/^ {6}run: \|\n/m)[1];
  const script = block.replace(/^ {8}/gm, '');
  const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-fake-node-'));
  t.after(() => fs.rmSync(bin, { recursive: true, force: true }));
  const runWith = (version) => {
    fs.writeFileSync(path.join(bin, 'node'), `#!/bin/sh\necho '${version}'\n`, { mode: 0o755 });
    return spawnSync('bash', ['-e', '-c', script], { encoding: 'utf8', env: { PATH: bin + path.delimiter + process.env.PATH } });
  };
  const expected = 'v' + JSON.parse(read('package.json')).engines.node;
  const accepted = runWith(expected);
  assert.equal(accepted.status, 0, accepted.stderr);
  const rejected = runWith('v26.0.0');
  assert.equal(rejected.status, 1);
  assert.match(rejected.stderr, /but found v26\.0\.0/);
});

test('the README names only the Node.js version that the repository pins', () => {
  const pinned = JSON.parse(read('package.json')).engines.node;
  const named = [...read('README.md').matchAll(/\*\*(\d+\.\d+\.\d+)(?: LTS)?\*\*/g)].map((match) => match[1]);
  assert.ok(named.length > 0);
  assert.deepEqual([...new Set(named)], [pinned]);
});
