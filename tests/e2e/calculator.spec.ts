import { expect, test } from '@playwright/test';

const APP_PATH = '/vram-calculator/';

test.describe('VRAM計算機', () => {
  test('JS未実行のHTMLに正規URL・タイトル・説明が含まれること', async ({ request }) => {
    const response = await request.get(APP_PATH);
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain('<title>VRAM計算機 | ローカルLLMがGPUに収まるかの目安</title>');
    expect(html).toContain('<link rel="canonical" href="https://circle-note.com/vram-calculator/"');
    expect(html).toContain('<meta property="og:url" content="https://circle-note.com/vram-calculator/"');
    expect(html).toContain('<meta property="og:site_name" content="CircleNote"');
    expect(html).toContain('<html lang="ja">');
  });

  test('厳しいCSPのもとで、CSP違反も外部への通信も起きずに計算できること', async ({ page, baseURL }) => {
    const externalRequests: string[] = [];
    const cspViolations: string[] = [];
    const origin = new URL(baseURL!).origin;

    page.on('request', (request) => {
      if (!request.url().startsWith(origin)) externalRequests.push(request.url());
    });
    page.on('console', (message) => {
      if (/Content Security Policy|Refused to/i.test(message.text())) cspViolations.push(message.text());
    });

    const response = await page.goto(APP_PATH);
    expect(response?.headers()['content-security-policy']).toContain("connect-src 'none'");

    await expect(page.getByTestId('verdict')).toHaveAttribute('data-verdict', 'fits');

    await page.getByLabel('GPU', { exact: true }).selectOption('custom');
    await page.getByLabel('ビデオメモリーの容量').fill('6');
    await expect(page.getByTestId('verdict')).toHaveAttribute('data-verdict', 'exceeds');
    await expect(page.getByTestId('verdict')).toContainText('足りません');

    expect(cspViolations).toEqual([]);
    expect(externalRequests).toEqual([]);
  });

  test('ロゴとfaviconが同じオリジンから読み込まれること', async ({ page }) => {
    await page.goto(APP_PATH);
    const logo = page.getByRole('img', { name: 'digi-garden' });
    await expect(logo).toBeVisible();
    const naturalWidth = await logo.evaluate((image: HTMLImageElement) => image.naturalWidth);
    expect(naturalWidth).toBeGreaterThan(0);

    const favicon = await page.request.get(`${APP_PATH}favicon.svg`);
    expect(favicon.status()).toBe(200);
  });

  test('キーボードだけで条件を変えられ、フォーカスが見えること', async ({ page }) => {
    await page.goto(APP_PATH);
    // スキップリンク → ヘッダーのリンク2つ → GPU
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: '本文へ移動' })).toBeFocused();
    const gpu = page.getByLabel('GPU', { exact: true });
    for (let i = 0; i < 5 && !(await gpu.evaluate((element) => element === document.activeElement)); i += 1) {
      await page.keyboard.press('Tab');
    }
    await expect(gpu).toBeFocused();
    const outline = await gpu.evaluate((element) => getComputedStyle(element).boxShadow);
    expect(outline).not.toBe('none');

    await page.getByLabel('モデル', { exact: true }).focus();
    await page.keyboard.press('Tab'); // 量子化の形式
    await page.keyboard.press('Tab'); // モデルファイルのサイズ
    await page.keyboard.type('30');
    await expect(page.getByTestId('verdict')).toHaveAttribute('data-verdict', 'exceeds');
  });
});
