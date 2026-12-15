# VRAM計算機

ローカルLLMを動かすときに、GPUのビデオメモリー（VRAM）に収まるかの目安を計算するWebツールです。CircleNote（`https://circle-note.com/vram-calculator/`）で公開しています。

> リポジトリ区分: Public  
> 開発状態: 公開中（版ごとの変更は [CHANGELOG](CHANGELOG.md)）  
> 関連文書: [計算方法とデータの出典](docs/calculation.md)、[配信構成](docs/deployment.md)

## 製品概要

- 想定利用者: Ollama などでローカルLLMを動かそうとしている個人
- 主な機能:
  - GPU・モデル・量子化・コンテキスト長などから、VRAMの使用量の目安と内訳を表示
  - 「収まります／ぎりぎりです／足りません」の判定と、足りないときにGPUで動く割合の目安
  - 選んだGPUで収まるコンテキスト長の目安
  - `ollama list` のサイズを入れると、モデル本体の大きさをその値で計算
- 対応プラットフォーム: Web（ブラウザー）
- データの取扱い: 計算はブラウザー内だけで行います。CSP の `connect-src 'none'` で外部への通信を禁止し、E2Eテストで外部への通信が起きないことを確認しています。入力内容は保存しません。

## 開発環境

- 言語・フレームワーク: TypeScript 7、React 19、Vite 8、Tailwind CSS 4
- テスト: Vitest 5、Testing Library、Playwright
- 必要なツール: Node.js 24（`.nvmrc` 参照）、npm

構成は Mask & Unmask（`digi-garden/mask-unmask`）にそろえています。

## セットアップ

```bash
npm ci
```

設定ファイルや秘密値はありません。

## 起動・ビルド

```bash
npm run dev      # 開発サーバー（http://localhost:5173/）
npm run build    # dist/ に出力し、セキュリティヘッダーと参照パスを検証
npm run preview  # ビルド結果の確認（http://localhost:4173/）
```

## テスト

```bash
npm run type-check
npm test           # 計算ロジック、画面、ビルド検証スクリプトの単体テスト
npm run test:e2e   # ビルドしてから Playwright で確認
```

E2Eテストでは、同じビルドを「Pages の独立URL（/）」と「CircleNote 配下（プレフィックス /vram-calculator を除去して転送）」の2つのURLで開き、次を確認しています。

- JavaScript を実行しないHTMLに、正規URL・タイトル・説明があり、アセットを相対パスで参照している
- JS・CSS・画像・favicon がすべてそのURLの配下から読み込まれ、失敗したリクエストがない
- 厳しいCSPのもとでCSP違反が起きず、外部への通信もない
- 画面内リンクの移動先が正しい
- キーボードだけで条件を変えられ、フォーカスが見える

スクリーンリーダーでの読み上げは自動テストの対象外のため、手動で確認しています。

### スクリーンリーダーでの確認結果（2026年11月13日、iPhone の VoiceOver）

- 入力欄の名前が読み上げられる（例：「GPU、ポップアップボタン」）
- 3本指のスワイプでページをスクロールできる
- 画面下の要約の帯が「計算結果へ移動。判定：…」と読まれ、ダブルタップで結果の見出しへ移動できる

**既知の制限:** 条件を変えたときの結果は `role="status"` の領域で通知していますが、iOS の VoiceOver では選択肢の画面を閉じた直後の変化が自動で読み上げられない場合があります。その場合も、画面下の要約の帯から結果の見出しへ移動すれば、判定と使用量を確認できます。

## リリース

- リリース判定: brand-assets の製品リリース統合チェックリストを使います
- バージョン: `package.json` の `version`。バージョン番号、`CHANGELOG.md`、タグ（`vX.Y.Z`）、GitHub Release は release-please が作ります（下記）
- 公開先: Cloudflare Pages。CircleNote の Router Worker が `/vram-calculator/` のプレフィックスを除去して転送します（詳細は [docs/deployment.md](docs/deployment.md)）。デプロイと CircleNote への統合はポータル移行側で行います

### CI

`.github/workflows/ci.yml` で、PR と main への push のたびに次を動かします。

- `ci`：型チェック・単体テスト・ビルド
- `secrets`：秘密情報が履歴に入っていないかを、全履歴で調べる（gitleaks）
- `e2e`：ブラウザでの動作確認（Playwright）

`ci` と `secrets` は、ルールセットで必須のチェックにする前提の名前です（CircleNote の雛形 `digi-garden/circlenote-template` と同じ）。

### 依存関係の更新とリリースの自動化

依存関係の更新PRは Dependabot（`.github/dependabot.yml`）、リリース作業は release-please（`.github/workflows/release-please.yml`、`release-please-config.json`、`.release-please-manifest.json`）で行います。使う秘密情報は、リリース用の GitHub App の秘密鍵1つだけです（下記）。

- **Dependabot**：毎週月曜 08:30（日本時間）に、マイナー・パッチの更新をまとめたPR（配信用 `deps:`、開発用 `chore(deps-dev):`、GitHub Actions `ci(deps):`）と、メジャー更新の個別PRを作ります。セキュリティ更新は設定画面の Dependabot security updates により随時届きます。自動マージは使いません
- **CircleNote のツール一覧**：フッターの「他のツール」は、共通のパッケージ `@digi-garden/circlenote-tools`（`github:digi-garden/circlenote-tools#vX.Y.Z`）の `tools.json` から作ります。新しい版は Dependabot が専用のグループ（`deps:`、cooldown の対象外）で届けるので、package.json を手で書き換えません
- **バージョンの上げ方**：`feat:` はマイナー、`fix:` と `deps:` はパッチを上げます（0.x の間は、破壊的変更でも 1.0.0 にはしません。1.0.0 にするときはコミット本文に `Release-As: 1.0.0` を書きます）。`chore:`、`ci:`、`docs:`、`test:`、`style:`、`build:`、`refactor:` だけではリリースPRは作られません
- **PRのタイトル**：スカッシュマージでは PR のタイトルがマージ後のコミットのタイトルになり、リリースノートに使われます。tailwindcss は devDependencies ですが生成CSSとして配信されるため、tailwindcss を含む開発用の更新PRは、マージ前に PR のタイトルを `deps:` に直します
- **リリースPR**：main へのマージのたびに release-please が `chore: release vX.Y.Z` のPRを作成・更新します。マージすると `package.json`、`package-lock.json`、`CHANGELOG.md` が更新され、タグ `vX.Y.Z` と GitHub Release が作られます。main へのマージで本番に配信されるため、依存関係の更新PRをマージしたら、リリースPRも早めにマージします
- **OSSライセンスのページ**：配信物に含まれるライブラリ（`scripts/copy-runtime-licenses.mjs` と同じ基準）が前回のタグから変わった場合、リリースPRに「OSSライセンスページの追加が必要です」というコメントが付きます（`scripts/check-oss-changes.mjs`）。その場合は、公式サイトに `https://digi-garden.com/licenses/vram-calculator/vX.Y.Z/` を追加してからリリースPRをマージします。ただし、自前のデータのパッケージ `@digi-garden/circlenote-tools`（CircleNote のツール一覧）は、版が変わっただけではページの追加を求めません（コメントに参考として載ります）。加わったときと外れたときは、ほかのライブラリと同じく追加が必要です
- **リリース用の GitHub App**：release-please は、CircleNote のツールで共通の GitHub App `digi-garden-release-bot` の短い期限のトークンで動かします。GITHUB_TOKEN で作ったリリースPRでは CI が人の承認待ちになり、ルールセットの必須チェック（`ci`・`secrets`）が付かないためです
  - リポジトリの変数 `RELEASE_APP_CLIENT_ID`（App の Client ID）と Secret `RELEASE_APP_PRIVATE_KEY`（このリポジトリ用に作った秘密鍵）があれば、App のトークンで動きます。トークンの対象はこのリポジトリだけで、権限は contents・issues・pull-requests の書き込みだけです
  - 変数があるのに Secret がないときは、エラーで止まります（GITHUB_TOKEN には切り替えません）
  - 変数がないときは、GITHUB_TOKEN で動きます（リリースPRの CI は承認待ちになります。PR の画面の **Approve workflows to run** で動かせます）
  - 秘密鍵は手元に控えを置きません。漏れたおそれがあるとき・年に1回の見直しでは、App の設定画面の **Credentials** → **Key pairs** で新しい鍵を作って Secret を登録し直し、古い鍵を削除します。手順は雛形の `docs/new-tool-setup.md` 3章と同じです
  - このリポジトリ用の鍵の指紋（秘密情報ではありません。Key pairs の一覧と見比べて、どの鍵がこのリポジトリ用かを見分けます）：

    | 作った日 | 指紋 |
    | :--- | :--- |
    | 2026-12-15 | `SHA256:yRmpKSWNhHnNO8lZ6GGtI55iwTj1vRUOZvfRtrJqKBU=` |

## ドキュメント

- [計算方法とデータの出典](docs/calculation.md)
- [配信構成](docs/deployment.md)

## ライセンス・権利表記

- ソースコードは [MIT ライセンス](LICENSE) で公開しています
- 配信物に含まれる第三者のソフトウェアのライセンスは、ツールのフッターの「OSSライセンス」（`third-party-licenses/README.md`）で表示しています
- サービスの利用条件は [利用規約](https://digi-garden.com/terms/)、データの取扱いは [プライバシーポリシー](https://digi-garden.com/privacy/) をご覧ください
- favicon（`public/favicon*`、`public/apple-touch-icon.png`）: デジガーデンのブランドアセットです。brand-assets リポジトリから変更せずにコピーしています

## 提供元

[digi-garden](https://digi-garden.com/)

## 依存関係の定期監査

`.github/workflows/dependency-audit.yml` が毎週月曜の朝（日本時間）に `npm audit` を実行します。Actionsの画面から手動でも実行できます（`workflow_dispatch`）。

- **失敗の条件**：Moderate以上の脆弱性が見つかったとき。`npm audit` が異常終了したときや、JSONが壊れていて判定できないときも失敗にします。判定は `scripts/dependency-audit.mjs` で行います
- **参考情報**：`npm outdated` の結果は、ジョブのSummaryに一覧として出すだけで、失敗にはしません
- **失敗したら**：Summaryで件数を確認し、`npm explain <パッケージ名>` で、アプリに含まれる依存か開発用のツールかを見分けます。そのうえで、修正版に更新するか、影響を評価して記録します

判定基準と実装は、Context-Packer（`digi-garden/context-packer`）と同じです。
