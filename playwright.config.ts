import { defineConfig, devices } from '@playwright/test';

declare const process: any;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173',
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
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4173/vram-calculator/',
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
});
