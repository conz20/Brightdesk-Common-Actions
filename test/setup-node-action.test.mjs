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
  assert.match(workflow, /confirm_included_compute_available/);
  assert.ok(workflow.includes('if: inputs.confirm_included_compute_available == true'));
  assert.equal(workflow.includes('\n  pull_request:') || workflow.includes('\n  push:'), false);
});

test('the action quality workflow uses a standard GitHub-hosted runner only', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/quality.yml'), 'utf8');
  assert.match(workflow, /^\s*runs-on:\s*ubuntu-latest\s*$/m);
  assert.doesNotMatch(workflow, /\bself-hosted\b|\bmacOS\b|\bARM64\b|windows-latest|macos-latest/);
});

test('the action and fixture workflow meet the shared contract', () => {
  const result = verifyActionContract({ rootDir: root });
  assert.equal(result.nodeVersion, '26.14.0');
  assert.equal(result.setupNodePinned, true);
  assert.equal(result.githubHostedRunner, true);
  assert.equal(result.privateRunner, false);
  assert.equal('selfTested' in result, false);
});

test('package metadata, lockfile, selectors and runtime check share the current Node.js LTS pin', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
  const runtimeCheck = fs.readFileSync(path.join(root, 'scripts/check-node-version.mjs'), 'utf8');
  assert.equal(manifest.engines.node, '26.14.0');
  assert.equal(lock.packages[''].engines.node, '26.14.0');
  assert.equal(fs.readFileSync(path.join(root, '.node-version'), 'utf8').trim(), '26.14.0');
  assert.equal(fs.readFileSync(path.join(root, '.nvmrc'), 'utf8').trim(), '26.14.0');
  assert.match(runtimeCheck, /const expected = ['"]v26\.14\.0['"]/);
});

test('the contract rejects permissions beyond contents: read', t => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-common-actions-'));
  t.after(() => fs.rmSync(tempRoot, { recursive: true, force: true }));
  fs.mkdirSync(path.join(tempRoot, 'actions', 'setup-node-26'), { recursive: true });
  fs.mkdirSync(path.join(tempRoot, '.github', 'workflows'), { recursive: true });
  fs.mkdirSync(path.join(tempRoot, 'scripts'), { recursive: true });
  fs.copyFileSync(path.join(root, 'actions/setup-node-26/action.yml'), path.join(tempRoot, 'actions/setup-node-26/action.yml'));
  fs.copyFileSync(path.join(root, 'scripts/check-node-version.mjs'), path.join(tempRoot, 'scripts', 'check-node-version.mjs'));
  fs.copyFileSync(path.join(root, '.github/workflows/visual-quality.yml'), path.join(tempRoot, '.github/workflows/visual-quality.yml'));
  const workflowPath = path.join(tempRoot, '.github/workflows/quality.yml');
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/quality.yml'), 'utf8')
    .replace(/\r\n/g, '\n')
    .replace('  contents: read\n', '  contents: read\n  packages: write\n');
  fs.writeFileSync(workflowPath, workflow);
  assert.throws(() => verifyActionContract({ rootDir: tempRoot }), /contents: read only/i);
});

test('the contract rejects job-level permission overrides', t => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-common-actions-'));
  t.after(() => fs.rmSync(tempRoot, { recursive: true, force: true }));
  fs.mkdirSync(path.join(tempRoot, 'actions', 'setup-node-26'), { recursive: true });
  fs.mkdirSync(path.join(tempRoot, '.github', 'workflows'), { recursive: true });
  fs.mkdirSync(path.join(tempRoot, 'scripts'), { recursive: true });
  fs.copyFileSync(path.join(root, 'actions/setup-node-26/action.yml'), path.join(tempRoot, 'actions/setup-node-26/action.yml'));
  fs.copyFileSync(path.join(root, 'scripts/check-node-version.mjs'), path.join(tempRoot, 'scripts', 'check-node-version.mjs'));
  fs.copyFileSync(path.join(root, '.github/workflows/visual-quality.yml'), path.join(tempRoot, '.github/workflows/visual-quality.yml'));
  const workflowPath = path.join(tempRoot, '.github/workflows/quality.yml');
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/quality.yml'), 'utf8')
    .replace(/\r\n/g, '\n')
    .replace('    name: Verify reusable action contracts\n', '    name: Verify reusable action contracts\n    permissions:\n      contents: write\n');
  fs.writeFileSync(workflowPath, workflow);
  assert.throws(() => verifyActionContract({ rootDir: tempRoot }), /job-level permissions are not allowed/i);
});

test('the reusable and visual workflows pin the latest approved setup-node v7.2.0 commit', () => {
  const expectedSha = '8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce';
  const action = fs.readFileSync(path.join(root, 'actions/setup-node-26/action.yml'), 'utf8');
  const visualWorkflow = fs.readFileSync(path.join(root, '.github/workflows/visual-quality.yml'), 'utf8');
  assert.ok(action.includes('actions/setup-node@' + expectedSha));
  assert.ok(visualWorkflow.includes('actions/setup-node@' + expectedSha));
  assert.match(visualWorkflow, /node-version:\s*26\.14\.0/);
});
