import { useEffect, useRef, useState } from 'react';
import type { CalculatorResult } from '../hooks/useCalculatorState';
import { formatGiB, type Verdict } from '../utils/vram';

const WEIGHTS_SOURCE_TEXT: Record<CalculatorResult['weightsSource'], string> = {
  input: '入力したサイズ',
  measured: 'ollama list の実測値',
  estimated: 'パラメーター数からの推定',
};

const VERDICT_TEXT: Record<Verdict, { title: string; body: string; mark: string; className: string }> = {
  fits: {
    title: '収まります',
    body: 'すべてGPUで動く見込みです。',
    mark: '○',
    className: 'border-cn-accent bg-cn-surface text-cn-accent',
  },
  tight: {
    title: 'ぎりぎりです',
    body: '収まる計算ですが、余裕がほとんどありません。ほかのアプリを閉じるか、コンテキスト長を短くすると安心です。',
    mark: '△',
    className: 'border-cn-warning bg-cn-surface text-cn-warning',
  },
  exceeds: {
    title: '足りません',
    body: '入りきらない分はCPUとメインメモリーで動くため、回答が遅くなります。',
    mark: '×',
    className: 'border-cn-error bg-cn-surface text-cn-error',
  },
};

export function ResultPanel({ result, context }: { result: CalculatorResult; context: number }) {
  const { estimate } = result;

  return (
    <section aria-labelledby="result-heading" className="rounded-lg border border-cn-border bg-cn-surface p-5 shadow-xs">
      <h2 id="result-heading" tabIndex={-1} className="text-lg font-bold text-cn-text focus:outline-hidden focus-visible:ring-[3px] focus-visible:ring-offset-[3px] focus-visible:ring-offset-cn-bg focus-visible:ring-cn-focus">
        計算結果
      </h2>
      <div className="mt-3">
        {!estimate ? (
          <p className="text-cn-text-muted">入力内容を確認してください。赤字の項目を直すと計算します。</p>
        ) : (
          <ResultBody result={result} context={context} />
        )}
      </div>
    </section>
  );
}

function ResultBody({ result, context }: { result: CalculatorResult; context: number }) {
  const estimate = result.estimate!;
  const verdict = VERDICT_TEXT[estimate.verdict];
  const usedRatio = estimate.availableGiB > 0 ? Math.min(1, estimate.totalGiB / estimate.availableGiB) : 1;
  const gpuPercent = Math.floor(estimate.gpuShare * 100);

  return (
    <>
      <div className={`rounded-md border-2 p-4 ${verdict.className}`} data-testid="verdict" data-verdict={estimate.verdict}>
        <p className="text-xl font-bold">
          <span aria-hidden="true" className="mr-2">
            {verdict.mark}
          </span>
          {verdict.title}
        </p>
        <p className="mt-1 text-sm">{verdict.body}</p>
        {estimate.verdict === 'exceeds' && (
          <p className="mt-1 text-sm">
            GPUで動くのは全体の約{gpuPercent}%の見込みです。Ollamaでは「ollama ps」のPROCESSOR欄で実際の割合を確認できます。
          </p>
        )}
      </div>

      <p className="mt-4 text-sm text-cn-text">
        使う量 <strong className="text-base">{formatGiB(estimate.totalGiB)}</strong> ／ 使える容量{' '}
        <strong className="text-base">{formatGiB(estimate.availableGiB)}</strong>
      </p>
      <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-cn-border" aria-hidden="true">
        <div
          className={`h-full rounded-full ${estimate.verdict === 'exceeds' ? 'bg-cn-error' : 'bg-cn-accent'}`}
          style={{ width: `${Math.round(usedRatio * 100)}%` }}
        />
      </div>

      <h3 className="mt-5 text-sm font-semibold text-cn-text">内訳</h3>
      <dl className="mt-2 divide-y divide-cn-border text-sm" data-testid="breakdown">
        <Row label={`モデル本体（${WEIGHTS_SOURCE_TEXT[result.weightsSource]}）`} value={formatGiB(estimate.weightsGiB)} />
        <Row label={`会話の記憶（KVキャッシュ、${context.toLocaleString('ja-JP')}トークン分）`} value={formatGiB(estimate.kvCacheGiB)} />
        {estimate.fixedStateGiB > 0 && <Row label="線形アテンションの状態" value={formatGiB(estimate.fixedStateGiB)} />}
        <Row label="計算用バッファなど" value={formatGiB(estimate.overheadGiB)} />
        <Row label="合計" value={formatGiB(estimate.totalGiB)} strong />
      </dl>

      <p className="mt-4 text-sm text-cn-text" data-testid="max-context">
        {result.maxContext === null
          ? 'この設定では、選べるどのコンテキスト長でも収まりません。量子化を小さくするか、モデルを小さくしてください。'
          : `このGPUで収まるコンテキスト長の目安：${result.maxContext.toLocaleString('ja-JP')}トークンまで`}
      </p>
    </>
  );
}

/** 読み上げ用の短い文。判定と、使う量／使える容量だけを伝える */
export function announcementText(result: CalculatorResult): string {
  const { estimate } = result;
  if (!estimate) return '入力内容を確認してください。';
  return `計算結果：${VERDICT_TEXT[estimate.verdict].title}。使う量 ${formatGiB(estimate.totalGiB)}、使える容量 ${formatGiB(estimate.availableGiB)}。`;
}

/**
 * 結果が変わったことをスクリーンリーダーに伝える、画面には見えない領域。
 * iOS の VoiceOver は、選択肢の画面を閉じている最中の変化を読み上げないことがあるため、
 * 変化のあと少し待ってから文を差し替える。最初の表示では読み上げない。
 */
export function ResultAnnouncer({ result, delayMs = 700 }: { result: CalculatorResult; delayMs?: number }) {
  const text = announcementText(result);
  const [announced, setAnnounced] = useState('');
  const isFirst = useRef(true);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    const timer = window.setTimeout(() => setAnnounced(text), delayMs);
    return () => window.clearTimeout(timer);
  }, [text, delayMs]);

  return (
    <p role="status" aria-live="polite" aria-atomic="true" className="sr-only" data-testid="result-announcer">
      {announced}
    </p>
  );
}

/**
 * スマートフォンなど結果欄が入力欄の下に来る画面幅で、画面下に結果の要約を出す。
 * スクリーンリーダーでは「計算結果へ移動」のリンクとして読まれ、押すと結果欄の見出しへ移動する。
 */
export function MobileSummary({ result }: { result: CalculatorResult }) {
  const { estimate } = result;
  const label = estimate
    ? `計算結果へ移動。判定：${VERDICT_TEXT[estimate.verdict].title}`
    : '計算結果へ移動。入力内容を確認してください';

  const moveToResult = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const heading = document.getElementById('result-heading');
    heading?.scrollIntoView({ block: 'start' });
    heading?.focus({ preventScroll: true });
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-10 border-t border-cn-border bg-cn-surface px-4 py-2 shadow-[0_-2px_8px_rgba(0,0,0,0.08)] lg:hidden"
      data-testid="mobile-summary"
    >
      <a
        href="#result-heading"
        onClick={moveToResult}
        aria-label={label}
        className="flex min-h-[44px] items-center justify-between gap-3 text-sm focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-cn-focus"
      >
        {estimate ? (
          <>
            <span className={`font-bold ${estimate.verdict === 'exceeds' ? 'text-cn-error' : estimate.verdict === 'tight' ? 'text-cn-warning' : 'text-cn-accent'}`}>
              {VERDICT_TEXT[estimate.verdict].mark} {VERDICT_TEXT[estimate.verdict].title}
            </span>
            <span className="tabular-nums text-cn-text">
              {formatGiB(estimate.totalGiB)} ／ {formatGiB(estimate.availableGiB)}
            </span>
            <span className="text-cn-accent underline underline-offset-2">結果を見る</span>
          </>
        ) : (
          <span className="text-cn-text-muted">入力内容を確認してください。</span>
        )}
      </a>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className={strong ? 'font-semibold text-cn-text' : 'text-cn-text-muted'}>{label}</dt>
      <dd className={`shrink-0 tabular-nums ${strong ? 'font-semibold text-cn-text' : 'text-cn-text'}`}>{value}</dd>
    </div>
  );
}
