import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REDIRECT_RULES } from './redirect-rules.mjs';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const redirects = await readFile(resolve(repositoryRoot, 'dist/_redirects'), 'utf8');

const rules = redirects
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter(Boolean);

if (rules.length !== REDIRECT_RULES.length || rules.some((rule, index) => rule !== REDIRECT_RULES[index])) {
  throw new Error(`dist/_redirects must contain only:\n${REDIRECT_RULES.join('\n')}`);
}

if (redirects.includes('/vram-calculator/assets/') || redirects.includes('/vram-calculator/index.html')) {
  throw new Error('dist/_redirects must not contain self-proxy or SPA fallback rules');
}
