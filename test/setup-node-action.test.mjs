import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyActionContract } from '../scripts/verify-action-contract.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('the reusable composite action pins the Brightdesk Node.js version', () => {
  const action = fs.readFileSync(path.join(root, 'actions/setup-node-24/action.yml'), 'utf8');
  assert.match(action, /using:\\s*composite/);
  assert.match(action, /actions\\/setup-node@[a-f0-9]{40}/);
  assert.match(action, /node-version:\\s*["']?24\\.22\\.2/);
  assert.match(action, /package-manager-cache:\\s*\\$\\{\\{\\s*inputs\\.package-manager-cache\\s*\\}\\}/);
  assert.match(action, /node --version/);
});

test('the repository quality workflow exercises its own composite action', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/quality.yml'), 'utf8');
  assert.match(workflow, /permissions:\\s*\\n\\s+contents:\\s*read/);
  assert.match(workflow, /uses:\\s*\\.\\/actions\\/setup-node-24/);
  assert.match(workflow, /npm ci/);
  assert.match(workflow, /npm test/);
});

test('the quality workflow only targets the approved private macOS runner', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/quality.yml'), 'utf8');
  assert.match(workflow, /runs-on:\\s*\\[self-hosted,\\s*macOS,\\s*ARM64\\]/);
  assert.doesNotMatch(workflow, /ubuntu-latest|windows-latest|macos-latest/);
});

test('the action and fixture workflow meet the shared contract', () => {
  const result = verifyActionContract({ rootDir: root });
  assert.equal(result.nodeVersion, '24.22.2');
  assert.equal(result.setupNodePinned, true);
  assert.equal(result.selfTested, true);
  assert.equal(result.privateRunner, true);
});
