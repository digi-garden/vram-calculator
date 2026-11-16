import { expect, test } from '@playwright/test';
import { CIRCLE_NOTE_URL, PAGES_URL } from '../../playwright.config';

for (const target of [
  { name: 'Pages independent URL', url: PAGES_URL },
  { name: 'CircleNote subpath', url: CIRCLE_NOTE_URL },
]) {
  test(`usage and FAQ card follows existing sections on ${target.name}`, async ({ page }) => {
    await page.goto(target.url);
    const card = page.getByRole('region', { name: 'VRAM Calculator の用途・使い方・よくある質問' });
    await expect(card).toBeVisible();
    await expect(card.getByRole('heading', { level: 2 })).toHaveText('VRAM Calculator の用途・使い方・よくある質問');
    await expect(card.getByRole('heading', { level: 3 })).toHaveText([
      '主な用途・使用例',
      '最短の利用手順',
      '利用上の注意点',
      'よくある質問（FAQ）',
    ]);
    await expect(card.locator('ol > li')).toHaveCount(3);
    await expect(card.locator('dl > div')).toHaveCount(3);
    await expect(card).toContainText('Ollama');
    await expect(card).toContainText('その他（容量を入力）');
    await expect(card).toContainText('モデルファイルのサイズ');
    await expect(card).toContainText('会話の記憶（KVキャッシュ）の形式');
    await expect(card).toContainText('画面表示やほかのアプリが使う分');
    await expect(card).toContainText('Q. 入力した内容は外部に送信されますか？');
    await expect(card).toContainText('Q.「ぎりぎりです」「足りません」と出たときは？');
    await expect(card).toContainText('Q. 実際の使用量と合わないときは？');

    const existingHeadings = ['計算のしかた', '実際の使用量を確かめる方法', 'ご注意', '安全性とプライバシー'];
    for (const heading of existingHeadings) {
      await expect(page.getByRole('heading', { level: 2, name: heading })).toBeVisible();
    }
    const cardPosition = await card.evaluate((el) => Array.from(document.querySelectorAll('h2')).indexOf(el.querySelector('h2')!));
    expect(cardPosition).toBeLessThan(await page.getByRole('heading', { name: '計算のしかた' }).evaluate((el) => Array.from(document.querySelectorAll('h2')).indexOf(el)));
    const privacyLink = page.getByRole('region', { name: 'プライバシーと利用案内' })
      .getByRole('link', { name: '安全性とプライバシーについて詳しく見る' });
    await expect(privacyLink).toHaveAttribute('href', '#privacy');
    await privacyLink.click();
    await expect(page).toHaveURL(/#privacy$/);
    await expect(page.locator('#privacy')).toBeInViewport();
  });
}
