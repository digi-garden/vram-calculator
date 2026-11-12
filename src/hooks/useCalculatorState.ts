import { useMemo, useState } from 'react';
import { CUSTOM_MODEL_ID, MODEL_PRESETS, type AttentionGroup } from '../data/models';
import {
  CONTEXT_OPTIONS,
  CUSTOM_GPU_ID,
  DEFAULT_CONTEXT,
  DEFAULT_GPU_ID,
  DEFAULT_KV_CACHE_ID,
  DEFAULT_OVERHEAD_GIB,
  DEFAULT_QUANT_ID,
  DEFAULT_RESERVED_GIB,
  GPU_OPTIONS,
  KV_CACHE_OPTIONS,
  QUANT_OPTIONS,
} from '../data/options';
import { estimateVram, maxFittingContext, type VramEstimate, type VramInput } from '../utils/vram';

export type FieldName =
  | 'customVram'
  | 'reserved'
  | 'fileSize'
  | 'customParams'
  | 'customLayers'
  | 'customKvHeads'
  | 'customHeadDim'
  | 'overhead';

export interface CalculatorState {
  gpuId: string;
  customVram: string;
  reserved: string;
  modelId: string;
  customParams: string;
  customLayers: string;
  customKvHeads: string;
  customHeadDim: string;
  quantId: string;
  fileSize: string;
  context: number;
  kvId: string;
  parallel: number;
  overhead: string;
}

export const INITIAL_STATE: CalculatorState = {
  gpuId: DEFAULT_GPU_ID,
  customVram: '12',
  reserved: String(DEFAULT_RESERVED_GIB),
  modelId: MODEL_PRESETS[0].id,
  customParams: '8',
  customLayers: '32',
  customKvHeads: '8',
  customHeadDim: '128',
  quantId: DEFAULT_QUANT_ID,
  fileSize: '',
  context: DEFAULT_CONTEXT,
  kvId: DEFAULT_KV_CACHE_ID,
  parallel: 1,
  overhead: String(DEFAULT_OVERHEAD_GIB),
};

type Rule = { min: number; allowEmpty?: boolean; integer?: boolean; message: string };

const RULES: Record<FieldName, Rule> = {
  customVram: { min: 1, message: '容量は1以上の数を入力してください。' },
  reserved: { min: 0, message: '0以上の数を入力してください。' },
  fileSize: { min: 0.1, allowEmpty: true, message: 'サイズは0.1以上の数を入力するか、空欄にしてください。' },
  customParams: { min: 0.1, message: 'パラメーター数は0.1以上の数を入力してください。' },
  customLayers: { min: 1, integer: true, message: '層の数は1以上の整数を入力してください。' },
  customKvHeads: { min: 1, integer: true, message: 'KVヘッド数は1以上の整数を入力してください。' },
  customHeadDim: { min: 1, integer: true, message: 'ヘッドの次元は1以上の整数を入力してください。' },
  overhead: { min: 0, message: '0以上の数を入力してください。' },
};

function parseNumber(value: string): number | null {
  const normalized = value.trim().replace(/[０-９．]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0));
  if (normalized === '') return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export function validateField(name: FieldName, value: string): string | null {
  const rule = RULES[name];
  const parsed = parseNumber(value);
  if (parsed === null) return rule.allowEmpty ? null : rule.message;
  if (Number.isNaN(parsed) || parsed < rule.min || (rule.integer && !Number.isInteger(parsed))) {
    return rule.message;
  }
  return null;
}

/** モデル本体の大きさを何から求めたか */
export type WeightsSource = 'input' | 'measured' | 'estimated';

export interface CalculatorResult {
  errors: Partial<Record<FieldName, string>>;
  weightsSource: WeightsSource;
  estimate: VramEstimate | null;
  maxContext: number | null;
  modelMaxContext: number;
}

function activeFields(state: CalculatorState): FieldName[] {
  const fields: FieldName[] = ['reserved', 'fileSize', 'overhead'];
  if (state.gpuId === CUSTOM_GPU_ID) fields.push('customVram');
  if (state.modelId === CUSTOM_MODEL_ID) {
    fields.push('customParams', 'customLayers', 'customKvHeads', 'customHeadDim');
  }
  return fields;
}

export function calculate(state: CalculatorState): CalculatorResult {
  const errors: Partial<Record<FieldName, string>> = {};
  for (const field of activeFields(state)) {
    const error = validateField(field, state[field]);
    if (error) errors[field] = error;
  }

  const preset = MODEL_PRESETS.find((model) => model.id === state.modelId);
  const modelMaxContext = preset?.maxContext ?? Math.max(...CONTEXT_OPTIONS);

  if (Object.keys(errors).length > 0) {
    return { errors, weightsSource: 'estimated', estimate: null, maxContext: null, modelMaxContext };
  }

  const num = (value: string) => parseNumber(value) ?? 0;
  const vramGiB =
    state.gpuId === CUSTOM_GPU_ID
      ? num(state.customVram)
      : (GPU_OPTIONS.find((gpu) => gpu.id === state.gpuId)?.vramGiB ?? 0);

  const attention: AttentionGroup[] = preset
    ? preset.attention
    : [{ layers: num(state.customLayers), kvHeads: num(state.customKvHeads), headDim: num(state.customHeadDim) }];

  const userFileSize = parseNumber(state.fileSize);
  const presetFile = preset?.ollamaFile && preset.ollamaFile.quantId === state.quantId ? preset.ollamaFile : undefined;
  const fileSize = userFileSize ?? presetFile?.sizeGB ?? null;
  const weightsSource: WeightsSource = userFileSize !== null ? 'input' : presetFile ? 'measured' : 'estimated';
  const input: Omit<VramInput, 'contextLength'> = {
    vramGiB,
    reservedGiB: num(state.reserved),
    paramsBillion: preset ? preset.paramsBillion : num(state.customParams),
    bitsPerWeight: QUANT_OPTIONS.find((quant) => quant.id === state.quantId)?.bitsPerWeight ?? 16,
    weightsFileGB: fileSize === null ? undefined : fileSize,
    attention,
    fixedStateGiB: preset?.fixedStateGiB,
    kvBytesPerElement: KV_CACHE_OPTIONS.find((kv) => kv.id === state.kvId)?.bytesPerElement ?? 2,
    parallel: state.parallel,
    overheadGiB: num(state.overhead),
  };

  const candidates = CONTEXT_OPTIONS.filter((value) => value <= modelMaxContext);
  return {
    errors,
    weightsSource,
    estimate: estimateVram({ ...input, contextLength: state.context }),
    maxContext: maxFittingContext(input, candidates),
    modelMaxContext,
  };
}

export function useCalculatorState() {
  const [state, setState] = useState<CalculatorState>(INITIAL_STATE);
  const result = useMemo(() => calculate(state), [state]);

  const update = <K extends keyof CalculatorState>(key: K, value: CalculatorState[K]) => {
    setState((previous) => {
      const next = { ...previous, [key]: value };
      // モデルを変えたら、そのモデルの最大コンテキスト長を超えないようにそろえる
      if (key === 'modelId') {
        const preset = MODEL_PRESETS.find((model) => model.id === value);
        if (preset && next.context > preset.maxContext) next.context = preset.maxContext;
      }
      return next;
    });
  };

  const reset = () => setState(INITIAL_STATE);

  return { state, result, update, reset };
}
