// Cloudflare Pages の _redirects に書く規則。
// - /vram-calculator（末尾スラッシュなし）は正規URLへ恒久リダイレクト
// - Pages の仮URL（*.pages.dev）の / を開いた場合はアプリへ案内する。
//   本番の circle-note.com/ はポータル側が配信するため、この規則は使われない
export const REDIRECT_RULES = [
  '/vram-calculator /vram-calculator/ 301',
  '/ /vram-calculator/ 302',
];
