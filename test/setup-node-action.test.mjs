import os from 'node:os';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyActionContract } from '../scripts/verify-action-contract.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('the reusable composite action pins the Brightdesk Node.js version', () => {
  const action = fs.readFileSync(path.join(root, 'actions/setup-node-26/action.yml'), 'utf8');
  assert.match(action, /using:\s*composite/);
  assert.match(action, /actions\/setup-node@[a-f0-9]{40}/);
  assert.match(action, /node-version:\s*["']?26\.14\.0/);
  assert.match(action, /package-manager-cache:\s*\$\{\{\s*inputs\.package-manager-cache\s*\}\}/);
  assert.match(action, /node --version/);
});

test('the repository quality workflow exercises its own composite action', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/quality.yml'), 'utf8');
  assert.match(workflow, /permissions:\s*\n\s+contents:\s*read/);
  assert.match(workflow, /uses:\s*\.\/actions\/setup-node-26/);
  assert.match(workflow, /npm ci/);
  assert.match(workflow, /npm test/);
});

test('the quality workflow uses the private macOS ARM64 runner and permits a runner-specific label', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/quality.yml'), 'utf8');
  const match = workflow.match(/^\s*runs-on:\s*\[([^\]]+)\]\s*$/m);
  assert.ok(match, 'the quality workflow must declare an explicit runner label list');
  const labels = match[1].split(',').map((label) => label.trim());
  for (const required of ['self-hosted', 'macOS', 'ARM64']) {
    assert.ok(labels.includes(required), `the runner must include the ${required} label`);
  }
  assert.doesNotMatch(workflow, /ubuntu-latest|windows-latest|macos-latest/);
});

test('the action and fixture workflow meet the shared contract', () => {
  const result = verifyActionContract({ rootDir: root });
  assert.equal(result.nodeVersion, '26.14.0');
  assert.equal(result.setupNodePinned, true);
  assert.equal(result.selfConsumptionConfigured, true);
  assert.equal('selfTested' in result, false);
  assert.equal(result.privateRunner, true);
});

test('package metadata, lockfile and runtime selectors share the current Node.js LTS pin', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
  assert.equal(manifest.engines.node, '26.14.0');
  assert.equal(lock.packages[''].engines.node, '26.14.0');
  assert.equal(fs.readFileSync(path.join(root, '.node-version'), 'utf8').trim(), '26.14.0');
  assert.equal(fs.readFileSync(path.join(root, '.nvmrc'), 'utf8').trim(), '26.14.0');
});

test('the contract rejects permissions beyond contents: read', t => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-common-actions-'));
  t.after(() => fs.rmSync(tempRoot, { recursive: true, force: true }));
  fs.mkdirSync(path.join(tempRoot, 'actions', 'setup-node-26'), { recursive: true });
  fs.mkdirSync(path.join(tempRoot, '.github', 'workflows'), { recursive: true });
  fs.copyFileSync(path.join(root, 'actions/setup-node-26/action.yml'), path.join(tempRoot, 'actions/setup-node-26/action.yml'));
  const workflowPath = path.join(tempRoot, '.github/workflows/quality.yml');
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/quality.yml'), 'utf8')
    .replace('  contents: read\n', '  contents: read\n  packages: write\n');
  fs.writeFileSync(workflowPath, workflow);
  assert.throws(() => verifyActionContract({ rootDir: tempRoot }), /contents: read only/i);
});

test('the contract rejects job-level permission overrides', t => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-common-actions-'));
  t.after(() => fs.rmSync(tempRoot, { recursive: true, force: true }));
  fs.mkdirSync(path.join(tempRoot, 'actions', 'setup-node-26'), { recursive: true });
  fs.mkdirSync(path.join(tempRoot, '.github', 'workflows'), { recursive: true });
  fs.copyFileSync(path.join(root, 'actions/setup-node-26/action.yml'), path.join(tempRoot, 'actions/setup-node-26/action.yml'));
  const workflowPath = path.join(tempRoot, '.github/workflows/quality.yml');
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/quality.yml'), 'utf8')
    .replace('    name: Verify reusable action contracts\n', '    name: Verify reusable action contracts\n    permissions:\n      contents: write\n');
  fs.writeFileSync(workflowPath, workflow);
  assert.throws(() => verifyActionContract({ rootDir: tempRoot }), /job-level permissions are not allowed/i);
});
