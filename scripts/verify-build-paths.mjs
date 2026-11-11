// dist/index.html の参照パスを検証する。
// アプリは Pages のルート（/）と CircleNote 配下（/vram-calculator/）の両方で配信されるため、
// 同じオリジン内のファイルは必ず相対パス（./...）で参照する。
// 「/assets/...」のような絶対パスがあると、CircleNote 配下で読み込みに失敗する。
import { access, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ALLOWED_ABSOLUTE_PREFIXES = ['https://', '#'];

export function findReferences(html) {
  return [...html.matchAll(/\s(?:src|href)="([^"]*)"/g)].map((match) => match[1]);
}

export function verifyIndexHtml(html) {
  const problems = [];
  for (const reference of findReferences(html)) {
    if (ALLOWED_ABSOLUTE_PREFIXES.some((prefix) => reference.startsWith(prefix))) continue;
    if (!reference.startsWith('./')) {
      problems.push(`same-origin reference must be relative (./...): ${reference}`);
    }
  }
  if (!/src="\.\/assets\/[^"]+\.js"/.test(html)) {
    problems.push('script entry ./assets/*.js not found');
  }
  if (problems.length > 0) {
    throw new Error(problems.join('\n'));
  }
}

const scriptPath = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === scriptPath) {
  const distRoot = resolve(dirname(scriptPath), '..', 'dist');
  const html = await readFile(resolve(distRoot, 'index.html'), 'utf8');
  verifyIndexHtml(html);

  // 参照先のファイルが実在することも確認する
  for (const reference of findReferences(html).filter((value) => value.startsWith('./'))) {
    await access(resolve(distRoot, reference));
  }

  // _redirects は使わない（パスの振り分けは Router Worker が行う）
  await access(resolve(distRoot, '_redirects')).then(
    () => {
      throw new Error('dist/_redirects must not exist; routing is handled by the CircleNote Router Worker');
    },
    () => {},
  );
}
