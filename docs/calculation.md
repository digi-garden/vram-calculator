# 計算方法とデータの出典

VRAM計算機の計算の前提と、使っている数値の出典をまとめます。数値を変えたときは、この文書と `src/data/` を同じコミットで更新してください。

## 単位

- 内部の計算と画面の表示は GiB（1024³バイト）です。GPUの「12GB」という表記は 12GiB（12,288MiB）にあたるため、表示も「GB」としています。
- `ollama list` のサイズ表示は 1GB = 1000³バイトなので、入力された値は GiB に換算してから使います。

## 使用量の内訳

使用量 = モデル本体 + 会話の記憶（KVキャッシュ） + 線形アテンションの状態 + 計算用バッファなど

### モデル本体

- `ollama list` のサイズが入力されたときは、その値を使います。
- 入力がないときは「パラメーター数 × 量子化の実効ビット数 ÷ 8」で計算します。

量子化の実効ビット数は、llama.cpp の `tools/quantize/README.md` にある Llama-3.1-8B の実測値です。この値で Llama 3.1 8B（8.03B）の Q4_K_M を計算すると 4.58GiB になり、同じ文書のサイズ（4.58GiB）と一致します（単体テストで確認しています）。

| 形式 | bits/weight |
|---|---|
| Q3_K_M | 3.9960 |
| Q4_K_S | 4.6672 |
| Q4_K_M | 4.8944 |
| Q5_K_M | 5.7036 |
| Q6_K | 6.5633 |
| Q8_0 | 8.5008 |
| F16 | 16.0005 |

出典: https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/README.md

### 会話の記憶（KVキャッシュ）

層のまとまりごとに次を計算して足し合わせ、同時処理数（`OLLAMA_NUM_PARALLEL`）を掛けます。

```text
2（キーと値） × 層の数 × KVヘッド数 × ヘッドの次元 × 保持するトークン数 × 1要素のバイト数
```

- スライディングウィンドウの層は、保持するトークン数を `min(コンテキスト長, ウィンドウの長さ)` とします。
- 1要素のバイト数は ggml の型の大きさです。f16 = 2、q8_0 = 34/32、q4_0 = 18/32。
- Ollama の KVキャッシュの形式は `OLLAMA_KV_CACHE_TYPE`（既定は f16）、同時処理数は `OLLAMA_NUM_PARALLEL`（既定は1）です。出典: Ollama の `docs/faq.mdx`。

### 計算用バッファなど（初期値 1.0GiB）

- Ollama は NVIDIA の GPU ごとに 457MiB を実行環境用として空けておきます（Ollama の `ml/device.go` の `MinimumMemory`）。
- これに計算の途中結果の分を足した目安として 1.0GiB にしています。実測値で調整する予定です（下の「実測による調整」を参照）。

### 判定

- 使える容量 = GPUの容量 − 画面表示やほかのアプリが使う分（初期値 0.5GiB）
- 余裕が使える容量の10%以上: 収まります
- 余裕が10%未満: ぎりぎりです
- 使用量が使える容量を超える: 足りません（GPUに載る割合の目安 = 使える容量 ÷ 使用量）

## モデルの構成

公式の config.json で確認できた値だけを登録しています。

### Gemma 4 12B（`gemma4:12b`）

- 48層。そのうち40層はスライディングウィンドウ（1,024トークン）、8層が全体を見る層（インデックス 5, 11, 17, 23, 29, 35, 41, 47）
- ウィンドウの層: `num_key_value_heads` = 8、`head_dim` = 256
- 全体を見る層: `num_global_key_value_heads` = 1、`global_head_dim` = 512
- `attention_k_eq_v` = true（全体を見る層はキーと値を共有する設計）。実行環境が1つにまとめて保存するかは確認できていないため、多めに見積もるようにキーと値を別々に数えています
- パラメーター数は公称の 12B
- 出典: https://huggingface.co/google/gemma-4-12B-it/blob/main/config.json

### Qwen3.5 9B（`qwen3.5:9b`）

- 32層。4層ごとに1層が通常のアテンション（8層）、残り24層は線形アテンション（Gated DeltaNet）
- 通常のアテンションの層: `num_key_value_heads` = 4、`head_dim` = 256
- 線形アテンションの状態: 32ヘッド × 128 × 128 × 4バイト ≒ 2MiB/層。畳み込みの状態を含めて24層で約0.05GiB
- パラメーター数は言語モデル部分の公称値 9B。画像を読む部分（`vision_config` の depth = 27、hidden_size = 1152）は含めていません
- 出典: https://huggingface.co/Qwen/Qwen3.5-9B/blob/main/config.json 、https://huggingface.co/Qwen/Qwen3.5-9B

## 実測による調整（未実施）

次の環境の実測値で、計算用バッファの初期値とモデルごとの見積もりを調整する予定です。

- 環境: Windows 11、RTX 3060 12GB、Docker Desktop 上の Ollama 0.40.15
- 取得する値: `ollama list` の SIZE、`ollama ps` の SIZE と PROCESSOR、`nvidia-smi` の使用量（モデルを読み込む前と後）
- 条件: `OLLAMA_CONTEXT_LENGTH` = 4096 と 16384、KVキャッシュ f16
