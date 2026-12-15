# 配信構成

## 公開URL

| 用途 | URL |
|---|---|
| 本番（CircleNote 配下） | `https://circle-note.com/vram-calculator/` |
| Pages の独立URL | `https://vram-calculator-244.pages.dev/` |

circle-note.com では、ポータルと各アプリを別々の Cloudflare Pages プロジェクトで配信します。CircleNote の Router Worker が `/vram-calculator/` のプレフィックスを除去して、このプロジェクトの Pages に転送します。

```text
https://circle-note.com/vram-calculator/assets/index-xxx.js
  └─ Router Worker（/vram-calculator を除去）
       └─ https://vram-calculator-244.pages.dev/assets/index-xxx.js
```

Cloudflare Pages へのデプロイと CircleNote への統合（Router Worker の設定）は、ポータル移行側で行います。このリポジトリからは、ほかのアプリや Router Worker を変更しません。

## どちらのURLでも動く仕組み

- アプリは Pages のルート（`/`）で配信します。ビルド出力は `dist/` 直下です。
- Vite の `base` は `'./'`（相対パス）にしています。`index.html` からは `./assets/...`、`./favicon.svg` のように参照するため、ブラウザーから見たURLが `/` でも `/vram-calculator/` でも、同じ階層のファイルを読みます。
  - `base: '/'` にすると `/assets/...` の絶対パスで出力されます。CircleNote 配下では `https://circle-note.com/assets/...` を読みに行き、Router Worker の担当外になるため読み込めません（E2Eテストで失敗することを確認済み）。
- 画面内のリンクは、ページ内リンク（`#main` など）と `https://` で始まる絶対URL（CircleNote トップ、digi-garden.com）だけです。どちらのURLで開いても同じ場所へ移動します。
- Web Worker、Service Worker、動的 import は使っていません。
- `_redirects` は使いません（パスの振り分けは Router Worker の担当）。

`npm run build` の最後に `scripts/verify-build-paths.mjs` が走り、`index.html` に `/` で始まる参照があったり、参照先のファイルがなかったり、`_redirects` が出力されていたりすると、ビルドを失敗させます。

### Router Worker 側に前提としていること（参考）

- `/vram-calculator/` 以下へのリクエストを、プレフィックスを除去して転送する
- 末尾スラッシュのない `/vram-calculator` は `/vram-calculator/` へリダイレクトする（相対パスは末尾スラッシュがないと1つ上の階層を指すため）
- レスポンスヘッダー（CSPなど）はそのまま返す

## Cloudflare Pages の設定値

| 項目 | 値 |
|---|---|
| フレームワーク プリセット | なし（None） |
| ビルドコマンド | `npm run build` |
| ビルド出力ディレクトリ | `dist` |
| ルートディレクトリ | （空欄） |
| 本番ブランチ | `main` |
| 環境変数 `NODE_VERSION` | `24` |

## ビルド出力

```text
dist/
├── _headers              … すべてのパスにCSPなどのセキュリティヘッダーを付ける
├── index.html
├── assets/               … JS・CSS
├── third-party-licenses/ … 配信物に含まれる第三者ソフトウェアのライセンス文書
└── favicon.svg ほか      … favicon-16.png / favicon-32.png / apple-touch-icon.png
```

## セキュリティヘッダー

CircleNote（Mask & Unmask）と同じ内容です。`scripts/verify-build-headers.mjs` で内容を検証します。

```text
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; font-src 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Cache-Control: public, max-age=0, must-revalidate, no-transform
```

## E2Eテストでの再現

`npm run test:e2e` は、同じビルドを2つのURLで確認します。

| URL | 再現しているもの |
|---|---|
| `http://localhost:4173/` | Pages の独立URL（`vite preview`） |
| `http://localhost:4174/vram-calculator/` | CircleNote 配下（`tests/e2e/prefix-proxy.mjs` がプレフィックスを除去して 4173 へ転送。`/vram-calculator/` 以外は404） |
