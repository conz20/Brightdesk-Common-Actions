import { readFile, lstat, realpath } from 'node:fs/promises';
import path from 'node:path';

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg']);

function getAttribute(tag, name) {
  const match = tag.match(new RegExp('\\b' + name + '\\s*=\\s*(?:"([^"]*)"|\\'([^\\']*)\\'|([^\\s>]+))', 'i'));
  return match ? (match[1] ?? match[2] ?? match[3] ?? '') : null;
}

function collectImages(markdown) {
  const images = [];
  for (const match of markdown.matchAll(/<img\\b[^>]*>/gi)) {
    images.push({ source: getAttribute(match[0], 'src'), alt: getAttribute(match[0], 'alt'), kind: 'HTML img' });
  }
  for (const match of markdown.matchAll(/!\\[([^\\]]*)\\]\\((<[^>]+>|[^\\s)]+)(?:\\s+["'][^"']*["'])?\\)/g)) {
    images.push({ source: match[2].replace(/^<|>$/g, ''), alt: match[1], kind: 'Markdown image' });
  }
  return images;
}

function unsafeSvgReason(source) {
  const checks = [
    [/<!DOCTYPE|<!ENTITY/i, 'DTD and entity declarations are not allowed'],
    [/<\\s*script\\b/i, 'script elements are not allowed'],
    [/<\\s*foreignObject\\b/i, 'foreignObject elements are not allowed'],
    [/\\son[a-z]+\\s*=/i, 'event-handler attributes are not allowed'],
    [/(?:href|xlink:href)\\s*=\\s*["']\\s*(?:https?:|file:|javascript:|data:)/i, 'external or executable href values are not allowed'],
    [/@import|url\\(\\s*["']?\\s*(?:https?:|file:|javascript:)/i, 'external CSS resources are not allowed'],
    [/javascript\\s*:/i, 'javascript URLs are not allowed']
  ];
  for (const [pattern, reason] of checks) if (pattern.test(source)) return reason;
  if (!/^\\s*(?:<\\?xml[^>]*>\\s*)?<svg(?:\\s|>)/i.test(source)) return 'file does not begin with an SVG root element';
  if (!/<\\/svg\\s*>\\s*$/i.test(source)) return 'SVG root element is not closed at end of file';
  return null;
}

export async function validateReadmeVisuals(rootDir = process.cwd()) {
  const root = await realpath(rootDir);
  const readmePath = path.join(root, 'README.md');
  const markdown = await readFile(readmePath, 'utf8');
  const errors = [];
  const images = collectImages(markdown);

  for (const image of images) {
    if (!image.source) {
      errors.push(image.kind + ' is missing a source path');
      continue;
    }
    if (!image.alt || !image.alt.trim()) errors.push(image.kind + ' "' + image.source + '" is missing descriptive alt text');
    if (/^(?:https?:)?\\/\\//i.test(image.source)) {
      errors.push('Remote README images are not allowed: ' + image.source);
      continue;
    }
    const cleanSource = decodeURIComponent(image.source.split(/[?#]/, 1)[0]);
    const target = path.resolve(root, cleanSource);
    const relative = path.relative(root, target);
    if (!relative || relative === '..' || relative.startsWith('..' + path.sep)) {
      errors.push('README image escapes the repository: ' + image.source);
      continue;
    }
    try {
      const info = await lstat(target);
      if (!info.isFile() || info.isSymbolicLink()) {
        errors.push('README image must be a regular file: ' + image.source);
        continue;
      }
      const extension = path.extname(target).toLowerCase();
      if (!IMAGE_EXTENSIONS.has(extension)) {
        errors.push('Unsupported README image format: ' + image.source);
        continue;
      }
      if (extension === '.svg') {
        const svg = await readFile(target, 'utf8');
        const reason = unsafeSvgReason(svg);
        if (reason) errors.push('Unsafe SVG "' + image.source + '": ' + reason);
      }
    } catch {
      errors.push('README image does not exist: ' + image.source);
    }
  }

  return { errors, imageCount: images.length };
}

if (import.meta.url === new URL(process.argv[1], 'file:').href) {
  const result = await validateReadmeVisuals();
  if (result.errors.length) {
    for (const error of result.errors) console.error('ERROR: ' + error);
    process.exitCode = 1;
  } else {
    console.log('README visual references passed (' + result.imageCount + ' images checked).');
  }
}
