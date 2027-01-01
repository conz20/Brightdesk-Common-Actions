#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = path.resolve(SCRIPT_DIR, '..');
const SETUP_NODE_SHA = '8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce';
const NODE_VERSION = '26.15.1';
const GITHUB_HOSTED_RUNNER = 'ubuntu-latest';

function fail(message) {
  throw new Error('Common Actions contract: ' + message);
}

// Every step that checks out code must discard the job token afterwards.
function verifyCheckoutCredentials(name, text) {
  for (const step of text.split(/^ {6}- /m).slice(1)) {
    if (/uses:\s*actions\/checkout@/.test(step) && !/^ {10}persist-credentials:\s*false\s*$/m.test(step)) {
      fail(name + ' must set persist-credentials: false on every checkout.');
    }
  }
}

// Tags can be moved to different code, so only full commit SHAs are accepted.
function verifyImmutablePins(name, text) {
  for (const [, reference] of text.matchAll(/^\s*(?:-\s+)?uses:\s*([^\s#]+)/gm)) {
    if (!reference.startsWith('./') && !/@[a-f0-9]{40}$/.test(reference)) {
      fail(name + ' must pin ' + reference + ' to a full commit SHA.');
    }
  }
}

export function verifyActionContract({ rootDir = DEFAULT_ROOT } = {}) {
  const actionPath = path.join(rootDir, 'actions', 'setup-node-26', 'action.yml');
  const workflowPath = path.join(rootDir, '.github', 'workflows', 'quality.yml');
  const runtimeCheckPath = path.join(rootDir, 'scripts', 'check-node-version.mjs');
  const visualWorkflowPath = path.join(rootDir, '.github', 'workflows', 'visual-quality.yml');
  const action = fs.readFileSync(actionPath, 'utf8');
  const workflow = fs.readFileSync(workflowPath, 'utf8');
  const runtimeCheck = fs.readFileSync(runtimeCheckPath, 'utf8');
  const visualWorkflow = fs.readFileSync(visualWorkflowPath, 'utf8');

  if (!/^  using:\s*composite\s*$/m.test(action)) fail('setup-node-26 must be a composite action.');
  if (!action.includes('actions/setup-node@' + SETUP_NODE_SHA)) fail('setup-node must be pinned to the approved immutable commit.');
  if (!/node-version:\s*['"]?26\.15\.1['"]?/m.test(action)) fail('the action must install Node.js ' + NODE_VERSION + '.');
  if (!action.includes('inputs.package-manager-cache')) fail('the optional package-manager cache input is not wired through.');
  if (!runtimeCheck.includes("const expected = 'v" + NODE_VERSION + "';")) fail('the runtime assertion must require the same exact Node.js version as the composite action.');
  if (!visualWorkflow.includes('actions/setup-node@' + SETUP_NODE_SHA)) fail('the visual-quality workflow must use the same current immutable setup-node pin.');
  if (!/node-version:\s*26\.15\.1/m.test(visualWorkflow)) fail('the visual-quality workflow must use Node.js ' + NODE_VERSION + '.');

  for (const [name, text] of [['setup-node-26', action], ['quality.yml', workflow], ['visual-quality.yml', visualWorkflow]]) {
    verifyImmutablePins(name, text);
  }
  verifyCheckoutCredentials('quality.yml', workflow);
  verifyCheckoutCredentials('visual-quality.yml', visualWorkflow);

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
  if (!/workflow_dispatch:[\s\S]*confirm_included_compute_available:[\s\S]*default: false/m.test(workflow)) {
    fail('the private quality workflow must be manual-only and default to no execution.');
  }
  if (!/if:\s*inputs\.confirm_included_compute_available == true/m.test(workflow)) {
    fail('the private quality job must require explicit confirmation that included compute is available.');
  }
  if (/^ {2}(pull_request|push):/m.test(workflow)) {
    fail('automatic triggers are not allowed while private Actions compute is owner-controlled.');
  }
  if (!/uses:\s*\.\/actions\/setup-node-26/m.test(workflow)) fail('the fixture workflow must execute the local composite action.');
  if (!/npm ci --no-audit --no-fund/.test(workflow)) fail('the fixture workflow must install from its lock file.');
  if (!/npm test/.test(workflow)) fail('the fixture workflow must run the action contract tests.');

  const runnerMatch = workflow.match(/^\s*runs-on:\s*([^\s#]+)\s*$/m);
  if (runnerMatch?.[1] !== GITHUB_HOSTED_RUNNER) {
    fail('the quality workflow must use the standard GitHub-hosted Ubuntu runner; self-hosted runners are not allowed.');
  }

  return { nodeVersion: NODE_VERSION, setupNodePinned: true, githubHostedRunner: true, privateRunner: false };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = verifyActionContract();
    console.log('Brightdesk Common Actions contract verified: Node.js ' + result.nodeVersion + '; setup-node pinned; manual included-compute gate present.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
