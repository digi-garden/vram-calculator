// ビデオメモリー（VRAM）の使用量の目安を計算する。
// すべての値は GiB（1024^3 バイト）で扱う。GPUの「12GB」表記は 12GiB にあたる。

import type { AttentionGroup } from '../data/models';

export const BYTES_PER_GIB = 1024 ** 3;
/** Ollama の `ollama list` などのサイズ表記は 1GB = 1000^3 バイト */
export const BYTES_PER_GB_DECIMAL = 1000 ** 3;

export interface VramInput {
  /** GPU のビデオメモリー容量（GiB） */
  vramGiB: number;
  /** 画面表示やほかのアプリが使う分（GiB） */
  reservedGiB: number;
  /** パラメーター数（10億単位）。weightsFileGB が指定されていないときに使う */
  paramsBillion: number;
  /** 量子化の実効ビット数 */
  bitsPerWeight: number;
  /** モデルファイルの大きさ（`ollama list` の SIZE、1GB = 1000^3 バイト）。指定時はこちらを優先 */
  weightsFileGB?: number;
  attention: AttentionGroup[];
  /** コンテキスト長に関係なく必要な状態（GiB） */
  fixedStateGiB?: number;
  contextLength: number;
  /** KVキャッシュ1要素あたりのバイト数 */
  kvBytesPerElement: number;
  /** 同時に処理する数（OLLAMA_NUM_PARALLEL） */
  parallel: number;
  /** 計算用バッファなど（GiB） */
  overheadGiB: number;
}

export type Verdict = 'fits' | 'tight' | 'exceeds';

export interface VramEstimate {
  weightsGiB: number;
  kvCacheGiB: number;
  fixedStateGiB: number;
  overheadGiB: number;
  totalGiB: number;
  availableGiB: number;
  verdict: Verdict;
  /** GPU に載る割合の目安（0〜1）。収まる場合は 1 */
  gpuShare: number;
}

/** 余裕が使える容量の10%未満になったら「ぎりぎり」とする */
export const TIGHT_MARGIN_RATIO = 0.1;

export function weightsGiB(input: Pick<VramInput, 'paramsBillion' | 'bitsPerWeight' | 'weightsFileGB'>): number {
  if (input.weightsFileGB !== undefined && input.weightsFileGB > 0) {
    return (input.weightsFileGB * BYTES_PER_GB_DECIMAL) / BYTES_PER_GIB;
  }
  const bytes = (input.paramsBillion * 1e9 * input.bitsPerWeight) / 8;
  return bytes / BYTES_PER_GIB;
}

/**
 * KVキャッシュの大きさ。
 * 層ごとに「キーと値の2つ × KVヘッド数 × ヘッドの次元 × 保持するトークン数 × 1要素のバイト数」。
 * スライディングウィンドウの層は、ウィンドウの長さまでしか保持しない。
 */
export function kvCacheGiB(
  attention: AttentionGroup[],
  contextLength: number,
  kvBytesPerElement: number,
  parallel = 1,
): number {
  let bytes = 0;
  for (const group of attention) {
    const tokens = group.slidingWindow ? Math.min(contextLength, group.slidingWindow) : contextLength;
    bytes += 2 * group.layers * group.kvHeads * group.headDim * tokens * kvBytesPerElement;
  }
  return (bytes * Math.max(1, parallel)) / BYTES_PER_GIB;
}

export function estimateVram(input: VramInput): VramEstimate {
  const weights = weightsGiB(input);
  const kv = kvCacheGiB(input.attention, input.contextLength, input.kvBytesPerElement, input.parallel);
  const fixedState = (input.fixedStateGiB ?? 0) * Math.max(1, input.parallel);
  const overhead = Math.max(0, input.overheadGiB);
  const total = weights + kv + fixedState + overhead;
  const available = Math.max(0, input.vramGiB - Math.max(0, input.reservedGiB));

  let verdict: Verdict;
  if (total > available) {
    verdict = 'exceeds';
  } else if (available - total < available * TIGHT_MARGIN_RATIO) {
    verdict = 'tight';
  } else {
    verdict = 'fits';
  }

  const gpuShare = total <= 0 ? 1 : Math.min(1, available / total);

  return {
    weightsGiB: weights,
    kvCacheGiB: kv,
    fixedStateGiB: fixedState,
    overheadGiB: overhead,
    totalGiB: total,
    availableGiB: available,
    verdict,
    gpuShare,
  };
}

/**
 * 使える容量に収まる最大のコンテキスト長の目安。
 * candidates の中から、収まる（ぎりぎりを含む）最大の値を返す。1つも収まらなければ null。
 */
export function maxFittingContext(input: Omit<VramInput, 'contextLength'>, candidates: number[]): number | null {
  let best: number | null = null;
  for (const contextLength of [...candidates].sort((a, b) => a - b)) {
    if (estimateVram({ ...input, contextLength }).verdict !== 'exceeds') {
      best = contextLength;
    }
  }
  return best;
}

export function formatGiB(value: number): string {
  return `${value.toFixed(1)} GB`;
}
