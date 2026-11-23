import { readFile, readdir } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { CIRCLE_NOTE_URL, PAGES_URL } from '../../playwright.config';

type LockPackage = { version?: string; dev?: boolean; license?: string };
const lock = JSON.parse(await readFile('package-lock.json', 'utf8')) as { packages: Record<string, LockPackage> };
const packagePrefix = 'node_modules/';
// Derive runtime packages from the lockfile so dependency updates cannot silently drop a notice.
const runtimePackages = Object.entries(lock.packages)
  .filter(([path, metadata]) => path.startsWith(packagePrefix) && metadata.dev !== true)
  .map(([path, metadata]) => ({ name: path.slice(packagePrefix.length), ...metadata }));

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

    expect(runtimePackages.length).toBeGreaterThan(0);
    for (const pkg of runtimePackages) {
      expect(pkg.version, `Missing lockfile version for ${pkg.name}`).toBeTruthy();
      expect(manifest, pkg.name).toContain(`## ${pkg.name}@${pkg.version} (lockfile: ${pkg.license ?? 'UNKNOWN'})`);
      expect(manifest, pkg.name).toContain(`- ${pkg.name.replaceAll('/', '__')}-${pkg.version}-`);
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
    for (const [name, license] of [['tailwindcss', 'MIT'], ['lightningcss', 'MPL-2.0']]) {
      const metadata = lock.packages[`${packagePrefix}${name}`];
      expect(metadata?.version, `Missing ${name} lockfile version`).toBeTruthy();
      expect(metadata.dev).toBe(true);
      expect(manifest.split('\n')).toContain(`### ${name}@${metadata.version} (lockfile: ${license}; build-time CSS)`);
      const filename = `${name}-${metadata.version}-LICENSE`;
      expect(manifest.split('\n')).toContain(`- ${filename}`);
      const response = await request.get(new URL(`third-party-licenses/${filename}`, target.base).toString());
      expect(response.status(), filename).toBe(200);
      expect(await response.body()).toEqual(await readFile(`node_modules/${name}/LICENSE`));
    }
    expect(manifest).not.toMatch(/^### @tailwindcss\/postcss@/m);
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
