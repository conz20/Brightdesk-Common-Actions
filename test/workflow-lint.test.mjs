import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workflow = readFileSync(new URL('../.github/workflows/quality.yml', import.meta.url), 'utf8');

test('manual quality workflow runs pinned, checksum-verified actionlint over every workflow', () => {
  assert.match(workflow, /Lint GitHub Actions workflows with actionlint 1\.7\.12/);
  assert.match(workflow, /actionlint_1\.7\.12_linux_amd64\.tar\.gz/);
  assert.match(workflow, /8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8/);
  assert.match(workflow, /actionlint" \.github\/workflows\/\*\.yml/);
});

test('workflow linting preserves the owner-confirmed no-paid-overage gate and read-only permissions', () => {
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /confirm_included_compute_available/);
  assert.match(workflow, /default: false/);
  assert.match(workflow, /if: inputs\.confirm_included_compute_available == true/);
  assert.match(workflow, /permissions:\s*\n\s+contents:\s*read/);
  assert.doesNotMatch(workflow, /pull_request:/);
  assert.doesNotMatch(workflow, /workflow_dispatch:\s*\n\s+inputs:[\s\S]*?default:\s*true/);
});
