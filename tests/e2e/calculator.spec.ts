import { expect, test, type Page } from '@playwright/test';
import { CIRCLE_NOTE_URL, PAGES_URL } from '../../playwright.config';
import { readFileSync } from 'node:fs';

/** フッターの「他のツール」の正（@digi-garden/circlenote-tools の tools.json）。自分（vram-calculator）は出さない */
const OTHER_TOOL_PATHS: string[] = (
  JSON.parse(readFileSync(new URL('../../node_modules/@digi-garden/circlenote-tools/tools.json', import.meta.url), 'utf8')) as {
    tools: { id: string; path: string }[];
  }
).tools
  .filter((tool) => tool.id !== 'vram-calculator')
  .map((tool) => tool.path);

// 同じビルドを2つのURLで確認する。
// - Pages の独立URL（ルートで配信）
// - CircleNote 配下（Router Worker がプレフィックス /vram-calculator を除去して転送）
const TARGETS = [
  { name: 'Pagesの独立URL', url: PAGES_URL },
  { name: 'CircleNote配下のURL', url: CIRCLE_NOTE_URL },
];

const EXPECTED_EXTERNAL_LINKS = [
  'https://digi-garden.com/',
  '/',
  // フッターの「他のツール」（@digi-garden/circlenote-tools の tools.json から作る）
  ...OTHER_TOOL_PATHS,
  './third-party-licenses/README.md',
  'https://digi-garden.com/privacy/',
  'https://digi-garden.com/contact/',
];

/** ページが読み込んだリクエストを記録する */
function recordRequests(page: Page, baseUrl: string) {
  const outsideBase: string[] = [];
  const failed: string[] = [];
  const cspViolations: string[] = [];

  page.on('request', (request) => {
    if (!request.url().startsWith(baseUrl)) outsideBase.push(request.url());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) failed.push(`${response.status()} ${response.url()}`);
  });
  page.on('requestfailed', (request) => failed.push(`failed ${request.url()}`));
  page.on('console', (message) => {
    if (/Content Security Policy|Refused to/i.test(message.text())) cspViolations.push(message.text());
  });

  return { outsideBase, failed, cspViolations };
}

for (const target of TARGETS) {
  test.describe(`VRAM計算機（${target.name}）`, () => {
    test('JS未実行のHTMLに正規URL・タイトル・説明があり、アセットは相対パスで参照していること', async ({ request }) => {
      const response = await request.get(target.url);
      expect(response.status()).toBe(200);
      const html = await response.text();
      expect(html).toContain('<html lang="ja">');
      expect(html).toContain('<title>VRAM計算機 | ローカルLLMがGPUに収まるかの目安</title>');
      expect(html).toContain('<link rel="canonical" href="https://circle-note.com/vram-calculator/"');
      expect(html).toContain('<meta property="og:url" content="https://circle-note.com/vram-calculator/"');
      expect(html).toMatch(/src="\.\/assets\/[^"]+\.js"/);
      expect(html).not.toMatch(/(?:src|href)="\/(?!\/)/);
    });

    test('JS・CSS・画像がすべてこのURLの配下から読み込まれ、CSP違反も外部への通信もなく計算できること', async ({ page }) => {
      const log = recordRequests(page, target.url);

      const response = await page.goto(target.url);
      expect(response?.headers()['content-security-policy']).toContain("connect-src 'none'");
      expect(response?.headers()['x-content-type-options']).toBe('nosniff');
      expect(response?.headers()['referrer-policy']).toBe('no-referrer');

      await expect(page.getByTestId('verdict')).toHaveAttribute('data-verdict', 'fits');

      await page.getByLabel('GPU', { exact: true }).selectOption('custom');
      await page.getByLabel('ビデオメモリーの容量').fill('6');
      await expect(page.getByTestId('verdict')).toHaveAttribute('data-verdict', 'exceeds');
      await expect(page.getByTestId('verdict')).toContainText('足りません');

      const stylesheetLoaded = await page.evaluate(() =>
        [...document.styleSheets].some((sheet) => sheet.href?.includes('/assets/') && sheet.cssRules.length > 0),
      );
      expect(stylesheetLoaded).toBe(true);

      expect(log.failed).toEqual([]);
      expect(log.outsideBase).toEqual([]);
      expect(log.cspViolations).toEqual([]);
    });

    test('提供元は文字リンクで表示しfaviconをこのURL配下から読み込むこと', async ({ page }) => {
      await page.goto(target.url);
      const attribution = page.getByRole('contentinfo').getByText('by digi-garden');
      await expect(attribution).toBeVisible();
      await expect(page.getByRole('contentinfo').getByRole('link', { name: 'digi-garden' }))
        .toHaveAttribute('href', 'https://digi-garden.com/');
      await expect(page.getByRole('banner').getByRole('link', { name: 'CircleNote' }))
        .toHaveAttribute('href', '/');
      const iconHrefs = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll((links) =>
        links.map((link) => (link as HTMLLinkElement).href),
      );
      expect(iconHrefs.length).toBe(4);
      for (const href of iconHrefs) {
        expect(href.startsWith(target.url)).toBe(true);
        expect((await page.request.get(href)).status()).toBe(200);
      }
    });

    test('画面内リンクの移動先が正しいこと', async ({ page }) => {
      await page.goto(target.url);

      const hrefs = await page.locator('a[href]').evaluateAll((links) => links.map((link) => link.getAttribute('href')!));

      // ページ内リンクは移動先の要素が存在する
      for (const href of hrefs.filter((value) => value.startsWith('#'))) {
        await expect(page.locator(href)).toHaveCount(1);
      }
      // 外部リンクは既存のHTTPS URL、CircleNote内リンクは共通シェル指定のルート相対パス
      const external = hrefs.filter((value) => !value.startsWith('#'));
      expect([...new Set(external)].sort()).toEqual([...EXPECTED_EXTERNAL_LINKS].sort());

      // スキップリンクで移動しても、このURLの配下にとどまる
      await page.keyboard.press('Tab');
      await expect(page.getByRole('link', { name: '本文へ移動' })).toBeFocused();
      await page.keyboard.press('Enter');
      expect(page.url()).toBe(`${target.url}#main`);
    });
  });
}

test('CircleNote配下で / 直下のアセットを読みに行っていないこと（プロキシが404を返すパスを使わない）', async ({ request }) => {
  // プロキシは /vram-calculator/ 以外を404にする。ルート直下を参照していればこのURLが使われ、上のテストで失敗する。
  expect((await request.get(new URL('/assets/', CIRCLE_NOTE_URL).toString())).status()).toBe(404);
});

test('キーボードだけで条件を変えられ、フォーカスが見えること', async ({ page }) => {
  await page.goto(PAGES_URL);
  const gpu = page.getByLabel('GPU', { exact: true });
  for (let i = 0; i < 6 && !(await gpu.evaluate((element) => element === document.activeElement)); i += 1) {
    await page.keyboard.press('Tab');
  }
  await expect(gpu).toBeFocused();
  const ring = await gpu.evaluate((element) => getComputedStyle(element).boxShadow);
  expect(ring).not.toBe('none');

  await page.getByLabel('モデル', { exact: true }).focus();
  await page.keyboard.press('Tab'); // 量子化の形式
  await page.keyboard.press('Tab'); // モデルファイルのサイズ
  await page.keyboard.type('30');
  await expect(page.getByTestId('verdict')).toHaveAttribute('data-verdict', 'exceeds');
});

test.describe('スマートフォン幅', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('結果が変わると読み上げ用の領域に判定が入り、画面下の要約から結果へ移動でき、ページをスクロールできること', async ({ page }) => {
    await page.goto(PAGES_URL);
    const status = page.getByRole('status');
    await expect(status).toBeEmpty();

    await page.getByLabel('GPU', { exact: true }).selectOption('rtx4060-8');
    await expect(status).toHaveText(/^計算結果：足りません。/);

    const summary = page.getByRole('link', { name: /^計算結果へ移動。判定：足りません/ });
    await expect(summary).toBeVisible();
    await summary.click();
    await expect(page.getByRole('heading', { name: '計算結果' })).toBeFocused();
    await expect(page.getByRole('heading', { name: '計算結果' })).toBeInViewport();

    // ページの一番下（フッター）までスクロールでき、要約の帯に隠れないこと
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const footerLink = page.getByRole('link', { name: 'お問い合わせ' });
    await expect(footerLink).toBeInViewport();
    const [footerBox, barBox] = await Promise.all([
      footerLink.boundingBox(),
      page.getByTestId('mobile-summary').boundingBox(),
    ]);
    expect(footerBox!.y + footerBox!.height).toBeLessThanOrEqual(barBox!.y);
  });
});
