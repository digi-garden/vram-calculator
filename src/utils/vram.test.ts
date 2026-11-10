import { describe, expect, it } from 'vitest';
import { MODEL_PRESETS } from '../data/models';
import { KV_CACHE_OPTIONS, QUANT_OPTIONS } from '../data/options';
import { estimateVram, kvCacheGiB, maxFittingContext, weightsGiB, type VramInput } from './vram';

const gemma4 = MODEL_PRESETS.find((model) => model.id === 'gemma4-12b')!;
const qwen35 = MODEL_PRESETS.find((model) => model.id === 'qwen3.5-9b')!;
const f16 = KV_CACHE_OPTIONS.find((option) => option.id === 'f16')!.bytesPerElement;
const q8 = KV_CACHE_OPTIONS.find((option) => option.id === 'q8_0')!.bytesPerElement;
const q4km = QUANT_OPTIONS.find((option) => option.id === 'Q4_K_M')!.bitsPerWeight;

function baseInput(overrides: Partial<VramInput> = {}): VramInput {
  return {
    vramGiB: 12,
    reservedGiB: 0.5,
    paramsBillion: gemma4.paramsBillion,
    bitsPerWeight: q4km,
    attention: gemma4.attention,
    fixedStateGiB: gemma4.fixedStateGiB,
    contextLength: 16384,
    kvBytesPerElement: f16,
    parallel: 1,
    overheadGiB: 1,
    ...overrides,
  };
}

describe('weightsGiB', () => {
  it('llama.cpp の公表値（Llama 3.1 8B / Q4_K_M = 4.58GiB）と一致すること', () => {
    expect(weightsGiB({ paramsBillion: 8.03, bitsPerWeight: q4km })).toBeCloseTo(4.58, 2);
  });

  it('ollama list のサイズ（1GB = 1000^3 バイト）が指定されたら GiB に換算して優先すること', () => {
    expect(weightsGiB({ paramsBillion: 12, bitsPerWeight: q4km, weightsFileGB: 8.1 })).toBeCloseTo(
      8.1e9 / 1024 ** 3,
      6,
    );
  });

  it('サイズに0が入っている場合はパラメーター数から計算すること', () => {
    expect(weightsGiB({ paramsBillion: 8.03, bitsPerWeight: q4km, weightsFileGB: 0 })).toBeCloseTo(4.58, 2);
  });
});

describe('kvCacheGiB', () => {
  it('Gemma 4 12B / 16,384トークン / f16 は、ウィンドウ層0.3125GiB＋全体層0.25GiB になること', () => {
    expect(kvCacheGiB(gemma4.attention, 16384, f16)).toBeCloseTo(0.5625, 6);
  });

  it('スライディングウィンドウ層はコンテキスト長が伸びてもウィンドウの長さで頭打ちになること', () => {
    // 2,048トークン: ウィンドウ層は1,024トークン分（0.3125GiB）、全体層は2,048トークン分（0.03125GiB）
    expect(kvCacheGiB(gemma4.attention, 2048, f16)).toBeCloseTo(0.34375, 6);
  });

  it('Qwen3.5 9B / 16,384トークン / f16 は 0.5GiB になること', () => {
    expect(kvCacheGiB(qwen35.attention, 16384, f16)).toBeCloseTo(0.5, 6);
  });

  it('同時処理数に比例して増えること', () => {
    expect(kvCacheGiB(qwen35.attention, 16384, f16, 2)).toBeCloseTo(1.0, 6);
  });

  it('q8_0 は f16 の 34/64 になること', () => {
    expect(kvCacheGiB(qwen35.attention, 16384, q8)).toBeCloseTo(0.5 * (34 / 64), 6);
  });
});

describe('estimateVram', () => {
  it('内訳の合計が total と一致すること', () => {
    const result = estimateVram(baseInput({ attention: qwen35.attention, fixedStateGiB: qwen35.fixedStateGiB }));
    expect(result.totalGiB).toBeCloseTo(
      result.weightsGiB + result.kvCacheGiB + result.fixedStateGiB + result.overheadGiB,
      10,
    );
  });

  it('RTX 3060 12GB で Gemma 4 12B（Q4_K_M、16,384トークン）は収まる判定になること', () => {
    const result = estimateVram(baseInput());
    expect(result.availableGiB).toBe(11.5);
    expect(result.verdict).toBe('fits');
    expect(result.gpuShare).toBe(1);
  });

  it('余裕が使える容量の10%未満なら「ぎりぎり」になること', () => {
    // 使える容量 10GiB、合計 9.5GiB（余裕 0.5GiB）
    const result = estimateVram(
      baseInput({ vramGiB: 10, reservedGiB: 0, weightsFileGB: (8.5 * 1024 ** 3) / 1e9, attention: [], overheadGiB: 1 }),
    );
    expect(result.totalGiB).toBeCloseTo(9.5, 6);
    expect(result.verdict).toBe('tight');
  });

  it('使える容量を超えたら「足りない」になり、GPUに載る割合を返すこと', () => {
    const result = estimateVram(
      baseInput({ vramGiB: 8, reservedGiB: 0, weightsFileGB: (15 * 1024 ** 3) / 1e9, attention: [], overheadGiB: 1 }),
    );
    expect(result.verdict).toBe('exceeds');
    expect(result.gpuShare).toBeCloseTo(0.5, 6);
  });

  it('表示などで使われる分が容量より大きくても、使える容量は0未満にならないこと', () => {
    expect(estimateVram(baseInput({ vramGiB: 1, reservedGiB: 2 })).availableGiB).toBe(0);
  });
});

describe('maxFittingContext', () => {
  const candidates = [2048, 4096, 8192, 16384, 32768, 65536, 131072, 262144];

  it('収まる最大のコンテキスト長を返すこと', () => {
    const { contextLength: _ignored, ...rest } = baseInput({
      attention: qwen35.attention,
      weightsFileGB: undefined,
      paramsBillion: 0,
      overheadGiB: 0,
      reservedGiB: 0,
      vramGiB: 2.2,
    });
    // Qwen3.5 9B の KV は 16,384トークンで0.5GiB。2.2GiB なら 65,536（2GiB）まで収まる
    expect(maxFittingContext(rest, candidates)).toBe(65536);
  });

  it('1つも収まらない場合は null を返すこと', () => {
    const { contextLength: _ignored, ...rest } = baseInput({ vramGiB: 2 });
    expect(maxFittingContext(rest, candidates)).toBeNull();
  });
});
