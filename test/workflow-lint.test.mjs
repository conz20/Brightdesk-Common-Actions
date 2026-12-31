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


test('manual quality workflow audits every workflow with checksum-pinned zizmor', () => {
  assert.match(workflow, /Audit GitHub Actions workflows with zizmor 1\.34\.0/);
  assert.match(workflow, /zizmor\/releases\/download\/v1\.34\.0\/zizmor-x86_64-unknown-linux-gnu\.tar\.gz/);
  assert.match(workflow, /00033f081cb32597a3b65c1eb127d463fa2ea3a568ff3f0c0a0b7eeb4c0fed50/);
  assert.match(workflow, /--strict-collection --min-severity low \.github\/workflows/);
});
