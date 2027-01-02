import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const instructions = readFileSync(new URL('../AGENTS.md', import.meta.url), 'utf8');

test('the approved repository list holds 28 exact, unique Brightdesk names', () => {
  const entries = instructions.split(/\r?\n/).filter((line) => line.startsWith('- '));
  assert.equal(entries.length, 28);
  assert.equal(new Set(entries).size, entries.length);
  for (const entry of entries) assert.match(entry, /^- `conz20\/Brightdesk-[A-Za-z-]+`$/);
});

test('the approved repository list includes this repository', () => {
  assert.ok(instructions.includes('- `conz20/Brightdesk-Common-Actions`'));
});
