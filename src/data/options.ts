// 選択肢のデータ。

export interface QuantOption {
  id: string;
  label: string;
  /** 1パラメーターあたりのビット数（実効値） */
  bitsPerWeight: number;
}

// llama.cpp tools/quantize/README.md の Llama-3.1-8B の実測値（bits/weight）
// https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/README.md
export const QUANT_OPTIONS: QuantOption[] = [
  { id: 'Q3_K_M', label: 'Q3_K_M', bitsPerWeight: 3.996 },
  { id: 'Q4_K_S', label: 'Q4_K_S', bitsPerWeight: 4.6672 },
  { id: 'Q4_K_M', label: 'Q4_K_M（Ollamaで多い形式）', bitsPerWeight: 4.8944 },
  { id: 'Q5_K_M', label: 'Q5_K_M', bitsPerWeight: 5.7036 },
  { id: 'Q6_K', label: 'Q6_K', bitsPerWeight: 6.5633 },
  { id: 'Q8_0', label: 'Q8_0', bitsPerWeight: 8.5008 },
  { id: 'F16', label: 'F16（量子化なし）', bitsPerWeight: 16.0005 },
];

export const DEFAULT_QUANT_ID = 'Q4_K_M';

export interface KvCacheOption {
  id: string;
  label: string;
  /** 1要素あたりのバイト数 */
  bytesPerElement: number;
}

// ggml の型の大きさ: f16 = 2バイト、q8_0 = 32要素で34バイト、q4_0 = 32要素で18バイト
// Ollama では OLLAMA_KV_CACHE_TYPE で切り替える（既定は f16）
export const KV_CACHE_OPTIONS: KvCacheOption[] = [
  { id: 'f16', label: 'f16（標準）', bytesPerElement: 2 },
  { id: 'q8_0', label: 'q8_0（約半分）', bytesPerElement: 34 / 32 },
  { id: 'q4_0', label: 'q4_0（約4分の1）', bytesPerElement: 18 / 32 },
];

export const DEFAULT_KV_CACHE_ID = 'f16';

export const CONTEXT_OPTIONS = [2048, 4096, 8192, 16384, 32768, 65536, 131072, 262144];

export const DEFAULT_CONTEXT = 16384;

export interface GpuOption {
  id: string;
  label: string;
  vramGiB: number;
}

// ビデオメモリーの容量はメーカー公表のもの。表記の「12GB」は 12GiB（12,288MiB）として扱う
export const GPU_OPTIONS: GpuOption[] = [
  { id: 'rtx3060-12', label: 'GeForce RTX 3060（12GB）', vramGiB: 12 },
  { id: 'rtx4060-8', label: 'GeForce RTX 4060（8GB）', vramGiB: 8 },
  { id: 'rtx4060ti-16', label: 'GeForce RTX 4060 Ti（16GB）', vramGiB: 16 },
  { id: 'rtx4070-12', label: 'GeForce RTX 4070（12GB）', vramGiB: 12 },
  { id: 'rtx4080-16', label: 'GeForce RTX 4080（16GB）', vramGiB: 16 },
  { id: 'rtx4090-24', label: 'GeForce RTX 4090（24GB）', vramGiB: 24 },
  { id: 'rtx3090-24', label: 'GeForce RTX 3090（24GB）', vramGiB: 24 },
  { id: 'rtx5060ti-16', label: 'GeForce RTX 5060 Ti（16GB）', vramGiB: 16 },
  { id: 'rtx5070-12', label: 'GeForce RTX 5070（12GB）', vramGiB: 12 },
  { id: 'rtx5080-16', label: 'GeForce RTX 5080（16GB）', vramGiB: 16 },
  { id: 'rtx5090-32', label: 'GeForce RTX 5090（32GB）', vramGiB: 32 },
];

export const CUSTOM_GPU_ID = 'custom';
export const DEFAULT_GPU_ID = 'rtx3060-12';

/** 画面表示やほかのアプリが使うビデオメモリーの初期値（GiB） */
export const DEFAULT_RESERVED_GIB = 1.0;

/** 計算用バッファや実行環境が使う分の初期値（GiB） */
export const DEFAULT_OVERHEAD_GIB = 1.0;
