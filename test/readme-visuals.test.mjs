import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { collectImages, validateReadmeVisuals } from '../scripts/validate-readme-visuals.mjs';

async function fixture(t, readme, files = {}) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'brightdesk-readme-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    const target = path.join(root, name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
  }
  await writeFile(path.join(root, 'README.md'), readme);
  return root;
}

test('accepts existing local image with descriptive alt text', async (t) => {
  const root = await fixture(t, '![Brightdesk mark](assets/mark.png)', {
    'assets/mark.png': Buffer.from([1, 2, 3])
  });
  const result = await validateReadmeVisuals(root);
  assert.deepEqual(result.errors, []);
  assert.equal(result.imageCount, 1);
});

test('rejects missing image files', async (t) => {
  const root = await fixture(t, '![Workspace](assets/missing.png)');
  const result = await validateReadmeVisuals(root);
  assert.match(result.errors.join(' '), /does not exist/);
});

test('rejects images without alternative text', async (t) => {
  const root = await fixture(t, '<img src="assets/mark.png">', {
    'assets/mark.png': Buffer.from([1])
  });
  const result = await validateReadmeVisuals(root);
  assert.match(result.errors.join(' '), /alt text/);
});

test('rejects remotely hosted README images', async (t) => {
  const root = await fixture(t, '![Remote](https://example.com/image.png)');
  const result = await validateReadmeVisuals(root);
  assert.match(result.errors.join(' '), /remote README images/i);
});

test('rejects unsafe SVG scripts and external references', async (t) => {
  const root = await fixture(t, '![Mark](assets/mark.svg)', {
    'assets/mark.svg': '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
  });
  const result = await validateReadmeVisuals(root);
  assert.match(result.errors.join(' '), /script elements/);
});

test('rejects README image paths that escape the repository', async (t) => {
  const root = await fixture(t, '![Outside](../outside.png)');
  const result = await validateReadmeVisuals(root);
  assert.match(result.errors.join(' '), /escapes the repository/);
});

test('checks nested README files using paths relative to each README', async (t) => {
  const root = await fixture(t, '# Root');
  await mkdir(path.join(root, 'docs', 'assets'), { recursive: true });
  await writeFile(path.join(root, 'docs', 'README.md'), '![Diagram](assets/diagram.svg)');
  await writeFile(path.join(root, 'docs', 'assets', 'diagram.svg'), '<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  const result = await validateReadmeVisuals(root);
  assert.deepEqual(result.errors, []);
  assert.equal(result.readmeCount, 2);
  assert.equal(result.imageCount, 1);
});

test('rejects missing image files referenced with Markdown reference syntax', async (t) => {
  const root = await fixture(t, [
    '![Workflow diagram][workflow-diagram]',
    '',
    '[workflow-diagram]: assets/missing-diagram.svg'
  ].join('\n'));
  const result = await validateReadmeVisuals(root);
  assert.match(result.errors.join(' '), /does not exist/);
  assert.equal(result.imageCount, 1);
});

test('accepts full, collapsed and shortcut reference-style images', async (t) => {
  const root = await fixture(t, [
    '![Workflow diagram][workflow-diagram]',
    '![Architecture][]',
    '![Brightdesk mark]',
    '',
    '[workflow-diagram]: assets/workflow.svg "Workflow"',
    '[Architecture]: <assets/architecture.svg>',
    '[Brightdesk mark]: assets/mark.svg'
  ].join('\\n'), {
    'assets/workflow.svg': '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
    'assets/architecture.svg': '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
    'assets/mark.svg': '<svg xmlns="http://www.w3.org/2000/svg"></svg>'
  });
  const result = await validateReadmeVisuals(root);
  assert.deepEqual(result.errors, []);
  assert.equal(result.imageCount, 3);
});

test('visual quality workflow checks out and verifies the exact event commit', async () => {
  const workflow = await readFile(new URL('../.github/workflows/visual-quality.yml', import.meta.url), 'utf8');
  const expectedRef = 'ref: ${{ github.event.pull_request.head.sha || github.sha }}';
  const expectedSha = 'EXPECTED_SHA: ${{ github.event.pull_request.head.sha || github.sha }}';
  assert.ok(workflow.includes(expectedRef));
  assert.ok(workflow.includes(expectedSha));
  assert.ok(workflow.includes('git rev-parse HEAD'));
});

test('parses full, collapsed and shortcut reference image destinations', () => {
  const markdown = [
    '![Workflow diagram][workflow-diagram]',
    '![Architecture][]',
    '![Brightdesk mark]',
    '',
    '[workflow-diagram]: assets/workflow.svg "Workflow"',
    '[Architecture]: <assets/architecture.svg>',
    '[Brightdesk mark]: assets/mark.svg'
  ].join('\\n');
  const images = collectImages(markdown);
  assert.deepEqual(images.map(image => image.source), [
    'assets/workflow.svg',
    'assets/architecture.svg',
    'assets/mark.svg'
  ]);
});
