# VRAM計算機

ローカルLLMを動かすときに、GPUのビデオメモリー（VRAM）に収まるかの目安を計算するWebツールです。CircleNote（`https://circle-note.com/vram-calculator/`）で公開する予定の、開発中の製品です。

> リポジトリ区分: Private（開発・運用担当者向け）  
> 開発状態: 開発中（v0.1.0）  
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

- 言語・フレームワーク: TypeScript 5、React 18、Vite 8、Tailwind CSS 3
- テスト: Vitest 4、Testing Library、Playwright
- 必要なツール: Node.js 22 以上、npm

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

スクリーンリーダーでの読み上げは自動テストの対象外です。公開前に代表的な操作を手動で確認します。

## リリース

- リリース判定: brand-assets の製品リリース統合チェックリストを使います
- バージョン: `package.json` の `version`
- 公開先: Cloudflare Pages。CircleNote の Router Worker が `/vram-calculator/` のプレフィックスを除去して転送します（詳細は [docs/deployment.md](docs/deployment.md)）。デプロイと CircleNote への統合はポータル移行側で行います

## ドキュメント

- [計算方法とデータの出典](docs/calculation.md)
- [配信構成](docs/deployment.md)

## ライセンス・権利表記

- ソースコード: 利用条件は未定です（公開前に決めます）
- ロゴ・favicon（`public/brand/`、`public/favicon*`、`public/apple-touch-icon.png`）: デジガーデンの正式ブランドアセットです。brand-assets リポジトリから変更せずにコピーしています
- 依存ライブラリ: `package-lock.json` を参照してください。配布物に含まれるのは React と React DOM（MIT License）です

## 提供元

[digi-garden](https://digi-garden.com/)
