import { readFile, lstat, realpath, readdir } from 'node:fs/promises';
import path from 'node:path';

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg']);
const SKIP_DIRECTORIES = new Set(['.git', 'node_modules', 'dist', 'build', 'coverage']);

function getAttribute(tag, name) {
  const attributes = [...tag.matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)];
  const match = attributes.find((entry) => entry[1].toLowerCase() === name.toLowerCase());
  return match ? (match[2] ?? match[3] ?? match[4] ?? '') : null;
}

function normalizeReferenceLabel(label) {
  return label.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function collectImages(markdown) {
  const images = [];
  const definitions = new Map();

  for (const line of markdown.split(/\r\n|\n|\r/)) {
    const trimmed = line.trimStart();
    if (!trimmed.startsWith('[')) continue;
    const separator = trimmed.indexOf(']:');
    if (separator < 2) continue;

    const label = trimmed.slice(1, separator);
    const remainder = trimmed.slice(separator + 2).trimStart();
    let destination = null;

    if (remainder.startsWith('<')) {
      const closing = remainder.indexOf('>');
      if (closing > 1) destination = remainder.slice(1, closing);
    } else {
      destination = remainder.split(/\s/, 1)[0] || null;
    }

    if (destination) definitions.set(normalizeReferenceLabel(label), destination);
  }

  for (const match of markdown.matchAll(/<img\b[^>]*>/gi)) {
    images.push({ source: getAttribute(match[0], 'src'), alt: getAttribute(match[0], 'alt'), kind: 'HTML img' });
  }
  for (const match of markdown.matchAll(/!\[([^\]]*)\]\((<[^>]+>|[^\s)]+)(?:\s+["'][^"']*["'])?\)/g)) {
    images.push({ source: match[2].replace(/^<|>$/g, ''), alt: match[1], kind: 'Markdown image' });
  }
  for (const match of markdown.matchAll(/!\[([^\]]*)\][ \t]*\[([^\]]*)\]/g)) {
    const label = normalizeReferenceLabel(match[2] || match[1]);
    images.push({
      source: definitions.get(label) ?? null,
      alt: match[1],
      kind: 'Markdown reference image'
    });
  }
  for (const match of markdown.matchAll(/!\[([^\]]+)\](?![ \t]*(?:\(|\[))/g)) {
    const label = normalizeReferenceLabel(match[1]);
    images.push({
      source: definitions.get(label) ?? null,
      alt: match[1],
      kind: 'Markdown shortcut reference image'
    });
  }

  return images;
}

function unsafeSvgReason(source) {
  const checks = [
    [/<!DOCTYPE|<!ENTITY/i, 'DTD and entity declarations are not allowed'],
    [/<\s*script\b/i, 'script elements are not allowed'],
    [/<\s*foreignObject\b/i, 'foreignObject elements are not allowed'],
    [/\son[a-z]+\s*=/i, 'event-handler attributes are not allowed'],
    [/(?:href|xlink:href)\s*=\s*["']\s*(?:https?:|file:|javascript:|data:)/i, 'external or executable href values are not allowed'],
    [/@import|url\(\s*["']?\s*(?:https?:|file:|javascript:)/i, 'external CSS resources are not allowed'],
    [/javascript\s*:/i, 'javascript URLs are not allowed']
  ];
  for (const [pattern, reason] of checks) if (pattern.test(source)) return reason;
  if (!/^\s*(?:<\?xml[^>]*>\s*)?<svg(?:\s|>)/i.test(source)) return 'file does not begin with an SVG root element';
  if (!/<\/svg\s*>\s*$/i.test(source)) return 'SVG root element is not closed at end of file';
  return null;
}

async function findReadmes(directory, relativeDirectory = '') {
  const found = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && SKIP_DIRECTORIES.has(entry.name)) continue;
    const absolute = path.join(directory, entry.name);
    const relative = path.join(relativeDirectory, entry.name);
    if (entry.isDirectory()) found.push(...await findReadmes(absolute, relative));
    else if (entry.isFile() && /^README(?:\.[^.]+)?$/i.test(entry.name) && /\.md$/i.test(entry.name)) found.push({ absolute, relative });
  }
  return found;
}

export async function validateReadmeVisuals(rootDir = process.cwd()) {
  const root = await realpath(rootDir);
  const readmes = await findReadmes(root);
  const errors = [];
  let imageCount = 0;

  for (const readme of readmes) {
    const markdown = await readFile(readme.absolute, 'utf8');
    const images = collectImages(markdown);
    imageCount += images.length;
    const readmeDirectory = path.dirname(readme.absolute);

    for (const image of images) {
      const prefix = readme.relative + ': ';
      if (!image.source) {
        errors.push(prefix + image.kind + ' is missing a source path');
        continue;
      }
      if (!image.alt || !image.alt.trim()) errors.push(prefix + image.kind + ' "' + image.source + '" is missing descriptive alt text');
      if (/^(?:https?:)?\/\//i.test(image.source)) {
        errors.push(prefix + 'remote README images are not allowed: ' + image.source);
        continue;
      }

      let cleanSource;
      try {
        cleanSource = decodeURIComponent(image.source.split(/[?#]/, 1)[0]);
      } catch {
        errors.push(prefix + 'image path has invalid URL encoding: ' + image.source);
        continue;
      }

      const target = path.resolve(readmeDirectory, cleanSource);
      const relative = path.relative(root, target);
      if (!relative || relative === '..' || relative.startsWith('..' + path.sep)) {
        errors.push(prefix + 'image path escapes the repository: ' + image.source);
        continue;
      }

      try {
        const info = await lstat(target);
        if (!info.isFile() || info.isSymbolicLink()) {
          errors.push(prefix + 'image must be a regular file: ' + image.source);
          continue;
        }
        const resolved = await realpath(target);
        const resolvedRelative = path.relative(root, resolved);
        if (resolvedRelative === '..' || resolvedRelative.startsWith('..' + path.sep)) {
          errors.push(prefix + 'image resolves outside the repository: ' + image.source);
          continue;
        }
        const extension = path.extname(target).toLowerCase();
        if (!IMAGE_EXTENSIONS.has(extension)) {
          errors.push(prefix + 'unsupported image format: ' + image.source);
          continue;
        }
        if (extension === '.svg') {
          const svg = await readFile(target, 'utf8');
          const reason = unsafeSvgReason(svg);
          if (reason) errors.push(prefix + 'unsafe SVG "' + image.source + '": ' + reason);
        }
      } catch {
        errors.push(prefix + 'image does not exist: ' + image.source);
      }
    }
  }

  if (readmes.length === 0) errors.push('No Markdown README files were found.');
  return { errors, imageCount, readmeCount: readmes.length };
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file:').href) {
  const result = await validateReadmeVisuals();
  if (result.errors.length) {
    for (const error of result.errors) console.error('ERROR: ' + error);
    process.exitCode = 1;
  } else {
    console.log('README visual references passed (' + result.readmeCount + ' README files, ' + result.imageCount + ' images checked).');
  }
}
