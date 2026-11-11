import { describe, expect, it } from 'vitest';
import { verifyIndexHtml } from './verify-build-paths.mjs';

const ok = `<html><head>
<link rel="icon" href="./favicon.svg">
<link rel="canonical" href="https://circle-note.com/vram-calculator/">
<script type="module" crossorigin src="./assets/index-abc.js"></script>
<link rel="stylesheet" crossorigin href="./assets/index-abc.css">
</head></html>`;

describe('verifyIndexHtml', () => {
  it('相対パスと https の絶対URLだけなら成功すること', () => {
    expect(() => verifyIndexHtml(ok)).not.toThrow();
  });

  it('/assets/ で始まる絶対パスがあれば失敗すること', () => {
    expect(() => verifyIndexHtml(ok.replace('./assets/index-abc.js', '/assets/index-abc.js'))).toThrow(
      /must be relative/,
    );
  });

  it('/vram-calculator/ で始まるパスがあれば失敗すること', () => {
    expect(() => verifyIndexHtml(ok.replace('./favicon.svg', '/vram-calculator/favicon.svg'))).toThrow(
      /must be relative/,
    );
  });

  it('http:// の外部URLがあれば失敗すること', () => {
    expect(() => verifyIndexHtml(ok.replace('./favicon.svg', 'http://example.com/favicon.svg'))).toThrow();
  });
});
