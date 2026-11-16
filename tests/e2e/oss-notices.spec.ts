import { readFile, readdir } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { CIRCLE_NOTE_URL, PAGES_URL } from '../../playwright.config';

const runtimePackages = [
  'js-tokens@4.0.0',
  'loose-envify@1.4.0',
  'react@18.3.1',
  'react-dom@18.3.1',
  'scheduler@0.23.2',
];

for (const target of [
  { name: 'Pages independent URL', base: PAGES_URL, href: './third-party-licenses/README.md' },
  { name: 'CircleNote subpath', base: CIRCLE_NOTE_URL, href: './third-party-licenses/README.md' },
]) {
  test(`OSS notices are linked and served under ${target.name}`, async ({ page, request }) => {
    await page.goto(target.base);
    const link = page.getByRole('contentinfo').getByRole('link', { name: 'OSSライセンス' });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', target.href);

    const indexUrl = new URL('third-party-licenses/README.md', target.base);
    // Preview is served by Vite; Cloudflare Pages header rules are verified as source.
    const headers = await readFile('public/_headers', 'utf8');
    expect(headers).toContain('/third-party-licenses/*');
    expect(headers).toContain('Content-Type: text/plain; charset=utf-8');
    expect(headers).toContain('Content-Disposition: inline');

    const manifestResponse = await request.get(indexUrl.toString());
    expect(manifestResponse.status()).toBe(200);
    const manifest = await manifestResponse.text();

    for (const pkg of runtimePackages) {
      expect(manifest, pkg).toContain(`## ${pkg} (lockfile: MIT)`);
    }
    for (const devOnly of ['vite@', 'typescript@', 'vitest@']) {
      expect(manifest).not.toContain(`## ${devOnly}`);
    }

    // Inspect generated CSS for upstream Tailwind copyright/license header.
    // Informational only: a missing header requires separate notice handling review.
    const cssFiles = (await readdir('dist/assets')).filter((file) => file.endsWith('.css'));
    const cssText = (await Promise.all(cssFiles.map((file) => readFile(`dist/assets/${file}`, 'utf8')))).join('\n');
    console.log(`OSS Tailwind CSS generated header: ${/tailwindcss\s+v[\d.]+\s*\|\s*MIT License/i.test(cssText) ? 'present' : 'absent'}`);

    expect(manifest).toContain('## Build-time CSS-origin code (included in generated CSS)');
    expect(manifest).toContain('### tailwindcss@3.4.19 (lockfile: MIT; build-time CSS)');
    expect(manifest).toContain('- tailwindcss-3.4.19-LICENSE');
    const files = [...manifest.matchAll(/^- (.+)$/gm)].map((match) => match[1]);
    expect(files.length).toBeGreaterThanOrEqual(runtimePackages.length);
    for (const file of files) {
      expect(file).toMatch(/^[a-zA-Z0-9._@-]+-(?:LICEN[CS]E|COPYING|NOTICE)(?:[._-][a-zA-Z0-9._-]+)?$/i);
      const response = await request.get(new URL(`third-party-licenses/${file}`, target.base).toString());
      expect(response.status(), file).toBe(200);
      expect((await response.text()).length, file).toBeGreaterThan(20);
    }
  });
}
