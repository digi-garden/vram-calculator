// モデルの構成データ。
// 数値は各モデルの公式 config.json（Hugging Face）から転記している。転記元は sources に記録する。
// 新しいモデルを足すときも、公式の config.json で確認できた値だけを入れる。

/** 注意機構（アテンション）の層のまとまり。KVキャッシュの計算に使う。 */
export interface AttentionGroup {
  /** この種類の層の数 */
  layers: number;
  /** KV ヘッド数（num_key_value_heads） */
  kvHeads: number;
  /** ヘッドの次元（head_dim） */
  headDim: number;
  /**
   * スライディングウィンドウの長さ（トークン数）。
   * 指定がある層は、コンテキスト長に関係なくこの長さまでしかKVキャッシュを持たない。
   */
  slidingWindow?: number;
}

export interface ModelPreset {
  id: string;
  /** 画面に表示する名前 */
  name: string;
  /** Ollama で使うときの名前の例 */
  ollamaName: string;
  /** パラメーター数（10億単位）。公称値 */
  paramsBillion: number;
  /** 扱える最大のコンテキスト長 */
  maxContext: number;
  attention: AttentionGroup[];
  /**
   * コンテキスト長に関係なく必要になる状態の大きさ（GiB）。
   * 線形アテンション（Gated DeltaNet など）の層が持つ状態に使う。
   */
  fixedStateGiB?: number;
  /**
   * Ollama で配布されているファイルの実測サイズ（`ollama list` の SIZE、1GB = 1000^3 バイト）。
   * 量子化の形式が ollamaQuantId のときは、パラメーター数からの推定の代わりにこの値を使う。
   */
  ollamaFile?: { sizeGB: number; quantId: string; measuredOn: string };
  /** 計算の前提として画面に出す補足 */
  notes: string[];
  sources: string[];
}

export const MODEL_PRESETS: ModelPreset[] = [
  {
    id: 'gemma4-12b',
    name: 'Gemma 4 12B',
    ollamaName: 'gemma4:12b',
    paramsBillion: 12,
    maxContext: 262144,
    // 2026-11-12、Ollama 0.40.15 の gemma4:12b（ID 6114515d63c1）で `ollama list` が 8.0 GB
    ollamaFile: { sizeGB: 8.0, quantId: 'Q4_K_M', measuredOn: '2026年11月12日' },
    attention: [
      // 6層ごとに「スライディングウィンドウ5層＋全体を見る層1層」の繰り返し（48層中40層）
      { layers: 40, kvHeads: 8, headDim: 256, slidingWindow: 1024 },
      // 全体を見る層（48層中8層）。num_global_key_value_heads = 1、global_head_dim = 512
      { layers: 8, kvHeads: 1, headDim: 512 },
    ],
    notes: [
      '量子化がQ4_K_Mのときは、モデル本体の大きさに「ollama list」で実際に表示されたサイズ（8.0GB）を使います。パラメーター数からの推定（約6.8GB）より大きいためです。',
      '48層のうち40層は直近1,024トークンだけを見る層のため、コンテキスト長を伸ばしても会話の記憶はゆっくりしか増えません。',
      '全体を見る層はキーと値を共有する設計（attention_k_eq_v）ですが、実行環境が共有して保存するかは確認できていないため、多めに見積もるようにキーと値を別々に数えています。',
    ],
    sources: ['https://huggingface.co/google/gemma-4-12B-it/blob/main/config.json'],
  },
  {
    id: 'qwen3.5-9b',
    name: 'Qwen3.5 9B',
    ollamaName: 'qwen3.5:9b',
    paramsBillion: 9,
    maxContext: 262144,
    attention: [
      // 4層ごとに1層が通常のアテンション（32層中8層）。残り24層は線形アテンション
      { layers: 8, kvHeads: 4, headDim: 256 },
    ],
    // 線形アテンション24層の状態: 32ヘッド × 128 × 128 × 4バイト ≒ 2MiB/層（畳み込みの状態を含め約0.05GiB）
    fixedStateGiB: 0.05,
    notes: [
      '32層のうち24層は線形アテンション（Gated DeltaNet）で、会話の記憶がコンテキスト長に比例して増えるのは残りの8層だけです。',
      'パラメーター数は言語モデル部分の公称値（9B）です。画像を読むための部分は含めていません。',
      'GeForce RTX 3060で実測したところ、「モデルファイルのサイズ」を空欄にしたときの計算が実測に近く（差は0.1GB以内）、「ollama list」のサイズ（6.6GB）を入れると約1GB多めになりました。',
    ],
    sources: [
      'https://huggingface.co/Qwen/Qwen3.5-9B/blob/main/config.json',
      'https://huggingface.co/Qwen/Qwen3.5-9B',
    ],
  },
];

export const CUSTOM_MODEL_ID = 'custom';
