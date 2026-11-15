import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { PAGES_URL } from '../../playwright.config';

test('CircleNote 1280px full-page layout screenshot', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(PAGES_URL);
  await expect(page.getByRole('heading', { level: 1, name: 'VRAM Calculator' })).toBeVisible();
  await mkdir('test-results/circlenote-layout', { recursive: true });
  await page.screenshot({
    path: 'test-results/circlenote-layout/vram-calculator-1280.png',
    fullPage: true,
    animations: 'disabled',
  });
});
