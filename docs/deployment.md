# 配信構成

## 公開URL

- 本番: `https://circle-note.com/vram-calculator/`
- 確認用: Cloudflare Pages の仮URL（`https://<プロジェクト名>.pages.dev/vram-calculator/`）

circle-note.com では、ポータル（`/`）と各アプリを別々の Cloudflare Pages プロジェクトで配信し、Router Worker がパスに応じて振り分けます。VRAM計算機はそのうちの1つです。

## Cloudflare Pages の設定

| 項目 | 値 |
|---|---|
| フレームワーク プリセット | なし（None） |
| ビルドコマンド | `npm run build` |
| ビルド出力ディレクトリ | `dist` |
| ルートディレクトリ | （空欄） |
| 本番ブランチ | `main` |
| 環境変数 `NODE_VERSION` | `20` |

## ビルド出力

```text
dist/
├── _headers          … すべてのパスにCSPなどのセキュリティヘッダーを付ける
├── _redirects        … /vram-calculator → /vram-calculator/（301）、/ → /vram-calculator/（302）
└── vram-calculator/  … アプリ本体（index.html、assets/、ロゴ、favicon）
```

- アプリは `/vram-calculator/` の下に置いています。Router Worker がパスを変えずに（`/vram-calculator/...` のまま）Pages に転送すれば、同じURLで動きます。
- `/ → /vram-calculator/` は仮URLで開いたときのための規則です。本番の `circle-note.com/` はポータルが配信するので使われません。
- `npm run build` の最後に `scripts/verify-build-headers.mjs` と `scripts/verify-build-redirects.mjs` が走り、内容が想定と違えばビルドを失敗させます。

## Router Worker に必要な設定（ポータル側）

- `/vram-calculator` と `/vram-calculator/*` を、このプロジェクトの Pages に転送する
- パスの先頭（`/vram-calculator`）は削らずに転送する
- レスポンスヘッダー（CSPなど）はそのまま返す

## セキュリティヘッダー

```text
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; font-src 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Cache-Control: public, max-age=0, must-revalidate, no-transform
```

Mask & Unmask と同じ内容です。
