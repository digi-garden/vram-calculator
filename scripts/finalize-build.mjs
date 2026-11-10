// ビルド後の仕上げ。
// - Vite は public/_headers を dist/vram-calculator/ に出力するので、Cloudflare Pages が読む dist/ 直下へ移す
// - dist/_redirects を書き出す（内容は redirect-rules.mjs に一元化）
import { rename, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REDIRECT_RULES } from './redirect-rules.mjs';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputRoot = resolve(repositoryRoot, 'dist');
const appOutput = resolve(outputRoot, 'vram-calculator');

await rm(resolve(outputRoot, '_headers'), { force: true });
await rename(resolve(appOutput, '_headers'), resolve(outputRoot, '_headers'));

await writeFile(resolve(outputRoot, '_redirects'), `${REDIRECT_RULES.join('\n')}\n`, 'utf8');
