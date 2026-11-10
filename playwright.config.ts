import { defineConfig, devices } from '@playwright/test';

declare const process: any;

/** Pages の独立URLにあたる、vite preview のルート */
export const PAGES_URL = 'http://localhost:4173/';
/** CircleNote 配下の公開URLにあたる、プレフィックスを除去するプロキシ経由のURL */
export const CIRCLE_NOTE_URL = 'http://localhost:4174/vram-calculator/';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // ローカルで別の場所のChromiumを使うとき用。CIでは未設定
        launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
      },
    },
  ],
  webServer: [
    {
      command: 'npm run preview',
      url: PAGES_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
    },
    {
      command: 'node tests/e2e/prefix-proxy.mjs',
      url: CIRCLE_NOTE_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
    },
  ],
});
