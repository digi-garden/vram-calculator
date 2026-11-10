/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export const APP_BASE_PATH = '/vram-calculator';

export const CONTENT_SECURITY_POLICY =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; font-src 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'";

// https://vitejs.dev/config/
export default defineConfig({
  base: `${APP_BASE_PATH}/`,
  plugins: [react()],
  build: {
    // Cloudflare Pages の出力フォルダは dist。アプリは dist/vram-calculator/ に置き、
    // Router Worker がパスを変えずに転送しても同じURLで動くようにする。
    outDir: 'dist/vram-calculator',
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
