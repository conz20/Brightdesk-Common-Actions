#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = path.resolve(SCRIPT_DIR, '..');
const SETUP_NODE_SHA = '949feb2413d6458794dcd2491c4babbbce0c15c1';
const REQUIRED_PRIVATE_RUNNER_LABELS = ['self-hosted', 'macOS', 'ARM64'];

function fail(message) {
  throw new Error('Common Actions contract: ' + message);
}

export function verifyActionContract({ rootDir = DEFAULT_ROOT } = {}) {
  const actionPath = path.join(rootDir, 'actions', 'setup-node-24', 'action.yml');
  const workflowPath = path.join(rootDir, '.github', 'workflows', 'quality.yml');
  const action = fs.readFileSync(actionPath, 'utf8');
  const workflow = fs.readFileSync(workflowPath, 'utf8');

  if (!/^  using:\s*composite\s*$/m.test(action)) fail('setup-node-24 must be a composite action.');
  if (!action.includes('actions/setup-node@' + SETUP_NODE_SHA)) fail('setup-node must be pinned to the approved immutable commit.');
  if (!/node-version:\s*['"]?24\.22\.2['"]?/m.test(action)) fail('the action must install Node.js 24.22.3.');
  if (!/package-manager-cache:\s*\$\{\{\s*inputs\.package-manager-cache\s*\}\}/m.test(action)) fail('the optional package-manager cache input is not wired through.');
  if (!/actual="\$\(node --version\)"/.test(action) || !/expected='v24\.22\.2'/.test(action)) fail('the composite action must check the exact runtime after setup.');

  const permissionDeclarations = [...workflow.matchAll(/^([ \t]*)permissions\s*:/gm)];
  if (permissionDeclarations.length !== 1 || permissionDeclarations[0][1] !== '') {
    fail('job-level permissions are not allowed; the workflow must use one top-level least-privilege block.');
  }
  const permissionsBlock = workflow.match(/^permissions:[ \t]*\r?\n((?:(?: {2,}|\t)[^\r\n]*\r?\n)*)/m);
  const permissionEntries = permissionsBlock
    ? permissionsBlock[1].split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    : [];
  if (permissionEntries.length !== 1 || permissionEntries[0] !== 'contents: read') {
    fail('the fixture workflow must use contents: read only.');
  }
  if (!/uses:\s*\.\/actions\/setup-node-24/m.test(workflow)) fail('the fixture workflow must execute the local composite action.');
  if (!/npm ci --no-audit --no-fund/.test(workflow)) fail('the fixture workflow must install from its lock file.');
  if (!/npm test/.test(workflow)) fail('the fixture workflow must run the action contract tests.');

  const runnerMatch = workflow.match(/^\s*runs-on:\s*\[([^\]]+)\]\s*$/m);
  const runnerLabels = runnerMatch
    ? runnerMatch[1].split(',').map((label) => label.trim())
    : [];
  if (!REQUIRED_PRIVATE_RUNNER_LABELS.every((label) => runnerLabels.includes(label))) {
    fail('the quality workflow must use the approved private macOS ARM64 runner labels.');
  }
  if (/ubuntu-latest|windows-latest|macos-latest/.test(workflow)) {
    fail('the quality workflow must not request a GitHub-hosted runner.');
  }

  return { nodeVersion: '24.22.3', setupNodePinned: true, selfConsumptionConfigured: true, privateRunner: true };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = verifyActionContract();
    console.log('Brightdesk Common Actions contract verified: Node.js ' + result.nodeVersion + '; setup-node pinned; local fixture workflow present.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
