/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export const CONTENT_SECURITY_POLICY =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; font-src 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'";

// https://vitejs.dev/config/
export default defineConfig({
  // アプリは Pages プロジェクトのルート（/）で配信する。
  // 本番では Router Worker が https://circle-note.com/vram-calculator/ の
  // プレフィックスを除去して転送するため、ブラウザーから見たURLは2通りある。
  //   - Pages の独立URL:   https://<project>.pages.dev/
  //   - CircleNote 配下:   https://circle-note.com/vram-calculator/
  // base を '/' にすると /assets/... の絶対パスになり、CircleNote 配下では
  // circle-note.com/assets/... を読みに行って失敗する。どちらのURLでも動くよう、
  // アセットは index.html からの相対パス（./assets/...）で出力する。
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
    headers: {
      'Content-Security-Policy': CONTENT_SECURITY_POLICY,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    exclude: ['node_modules', 'dist', '.git', 'tests/e2e/**'],
  },
});
