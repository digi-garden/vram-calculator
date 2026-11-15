import { NumberField, SelectField } from './components/Fields';
import { MobileSummary, ResultAnnouncer, ResultPanel } from './components/ResultPanel';
import { CUSTOM_MODEL_ID, MODEL_PRESETS } from './data/models';
import { CONTEXT_OPTIONS, CUSTOM_GPU_ID, GPU_OPTIONS, KV_CACHE_OPTIONS, QUANT_OPTIONS } from './data/options';
import { useCalculatorState } from './hooks/useCalculatorState';

const BASE = import.meta.env.BASE_URL;

export default function App() {
  const { state, result, update, reset } = useCalculatorState();
  const preset = MODEL_PRESETS.find((model) => model.id === state.modelId);
  const contextOptions = CONTEXT_OPTIONS.filter((value) => value <= result.modelMaxContext);

  return (
    <div className="min-h-screen bg-brand-bg pb-14 text-slate-900 lg:pb-0">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded focus:bg-white focus:px-4 focus:py-2 focus:text-brand-main"
      >
        本文へ移動
      </a>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <a href="https://digi-garden.com/" className="inline-flex min-h-[44px] items-center rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-main">
            <img src={`${BASE}brand/symbol-wordmark-horizontal.svg`} alt="digi-garden" width={140} height={32} className="h-8 w-auto" />
          </a>
          <a href="https://circle-note.com/" className="text-sm text-brand-main underline underline-offset-2">
            CircleNote トップ
          </a>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          VRAM計算機
          <span className="ml-2 inline-block h-2 w-2 rounded-full bg-brand-accent align-middle" aria-hidden="true" />
        </h1>
        <p className="mt-2 max-w-3xl text-slate-700">
          ローカルLLMを動かすときに、GPUのビデオメモリー（VRAM）に収まるかの目安を計算します。計算はこのページの中だけで行い、入力した内容を外部に送信しません。
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <form
            className="space-y-6 rounded-lg border border-slate-300 bg-white p-5 shadow-sm"
            onSubmit={(event) => event.preventDefault()}
            aria-labelledby="form-heading"
          >
            <h2 id="form-heading" className="text-lg font-bold text-slate-900">
              条件を入力
            </h2>

            <fieldset className="space-y-4">
              <legend className="text-base font-semibold text-brand-main">GPU</legend>
              <SelectField
                id="gpu"
                label="GPU"
                value={state.gpuId}
                onChange={(value) => update('gpuId', value)}
                options={[
                  ...GPU_OPTIONS.map((gpu) => ({ value: gpu.id, label: gpu.label })),
                  { value: CUSTOM_GPU_ID, label: 'その他（容量を入力）' },
                ]}
              />
              {state.gpuId === CUSTOM_GPU_ID && (
                <NumberField
                  id="custom-vram"
                  label="ビデオメモリーの容量"
                  unit="GB"
                  value={state.customVram}
                  onChange={(value) => update('customVram', value)}
                  error={result.errors.customVram}
                  hint="GPUの仕様に書かれている容量です。"
                />
              )}
              <NumberField
                id="reserved"
                label="画面表示やほかのアプリが使う分"
                unit="GB"
                value={state.reserved}
                onChange={(value) => update('reserved', value)}
                error={result.errors.reserved}
                hint="モニターをつないでいるGPUでは、画面表示やブラウザーなどのアプリにも使われ、開いているアプリが多いと2GB近くになることもあります。モデルを読み込む前の使用量を、「nvidia-smi」か、Windowsのタスクマネージャーの「パフォーマンス」→「GPU」の「専用GPUメモリ」で確認して入力してください。"
              />
            </fieldset>

            <fieldset className="space-y-4">
              <legend className="text-base font-semibold text-brand-main">モデル</legend>
              <SelectField
                id="model"
                label="モデル"
                value={state.modelId}
                onChange={(value) => update('modelId', value)}
                options={[
                  ...MODEL_PRESETS.map((model) => ({ value: model.id, label: `${model.name}（${model.ollamaName}）` })),
                  { value: CUSTOM_MODEL_ID, label: 'その他（構成を入力）' },
                ]}
              />
              {state.modelId === CUSTOM_MODEL_ID && (
                <div className="space-y-4 rounded-md border border-slate-200 p-4">
                  <p className="text-sm text-slate-700">
                    値はモデルの config.json（Hugging Face）で確認できます。かっこ内は config.json の項目名です。
                  </p>
                  <NumberField id="custom-params" label="パラメーター数" unit="B（10億）" value={state.customParams} onChange={(value) => update('customParams', value)} error={result.errors.customParams} />
                  <NumberField id="custom-layers" label="層の数（num_hidden_layers）" value={state.customLayers} onChange={(value) => update('customLayers', value)} error={result.errors.customLayers} />
                  <NumberField id="custom-kv-heads" label="KVヘッド数（num_key_value_heads）" value={state.customKvHeads} onChange={(value) => update('customKvHeads', value)} error={result.errors.customKvHeads} />
                  <NumberField id="custom-head-dim" label="ヘッドの次元（head_dim）" value={state.customHeadDim} onChange={(value) => update('customHeadDim', value)} error={result.errors.customHeadDim} hint="config.json にない場合は、hidden_size ÷ num_attention_heads で求められます。" />
                </div>
              )}
              <SelectField
                id="quant"
                label="量子化の形式"
                value={state.quantId}
                onChange={(value) => update('quantId', value)}
                options={QUANT_OPTIONS.map((quant) => ({ value: quant.id, label: quant.label }))}
                hint="Ollamaでは「ollama show モデル名」の quantization 欄で確認できます。"
              />
              <NumberField
                id="file-size"
                label="モデルファイルのサイズ"
                unit="GB"
                optional
                value={state.fileSize}
                onChange={(value) => update('fileSize', value)}
                error={result.errors.fileSize}
                hint="「ollama list」のSIZE欄の値を入れると、この値でモデル本体の大きさを計算します。空欄のときは、実測値があるモデルは実測値を、ないモデルはパラメーター数からの推定を使います。"
              />
              {preset && (
                <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700" aria-label="このモデルの計算の前提">
                  {preset.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              )}
            </fieldset>

            <fieldset className="space-y-4">
              <legend className="text-base font-semibold text-brand-main">使い方</legend>
              <SelectField
                id="context"
                label="コンテキスト長（一度に覚えておける長さ）"
                value={String(state.context)}
                onChange={(value) => update('context', Number(value))}
                options={contextOptions.map((value) => ({ value: String(value), label: `${value.toLocaleString('ja-JP')}トークン` }))}
                hint="Ollamaでは環境変数 OLLAMA_CONTEXT_LENGTH で設定します。短すぎると、長い会話の前半を忘れます。"
              />
              <SelectField
                id="kv-cache"
                label="会話の記憶（KVキャッシュ）の形式"
                value={state.kvId}
                onChange={(value) => update('kvId', value)}
                options={KV_CACHE_OPTIONS.map((kv) => ({ value: kv.id, label: kv.label }))}
                hint="Ollamaでは環境変数 OLLAMA_KV_CACHE_TYPE で設定します（標準は f16）。"
              />
              <SelectField
                id="parallel"
                label="同時に処理する数"
                value={String(state.parallel)}
                onChange={(value) => update('parallel', Number(value))}
                options={[1, 2, 3, 4].map((value) => ({ value: String(value), label: `${value}` }))}
                hint="Ollamaでは環境変数 OLLAMA_NUM_PARALLEL で設定します（標準は1）。増やすと会話の記憶もその数だけ必要です。"
              />
              <details className="rounded-md border border-slate-200 p-4">
                <summary className="cursor-pointer text-sm font-semibold text-slate-800">詳細設定</summary>
                <div className="mt-4">
                  <NumberField
                    id="overhead"
                    label="計算用バッファなど"
                    unit="GB"
                    value={state.overhead}
                    onChange={(value) => update('overhead', value)}
                    error={result.errors.overhead}
                    hint="モデル本体と会話の記憶のほかに、計算の途中結果や実行環境が使う分です。Ollamaは実行環境のために、NVIDIAのGPUごとに457MiB（約0.45GB）をあらかじめ空けておきます。初期値の1.0GBは、これに計算の途中結果の分を足した目安です。"
                  />
                </div>
              </details>
            </fieldset>

            <button
              type="button"
              onClick={reset}
              className="min-h-[44px] rounded-md border border-brand-main px-4 py-2 text-sm font-semibold text-brand-main hover:bg-brand-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-main"
            >
              入力をリセット
            </button>
          </form>

          <div className="lg:sticky lg:top-6 lg:self-start">
            <ResultPanel result={result} context={state.context} />
          </div>
        </div>

        <section aria-labelledby="how-heading" className="mt-10 max-w-3xl">
          <h2 id="how-heading" className="text-xl font-bold text-slate-900">
            計算のしかた
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-800">
            <li>
              <strong>モデル本体</strong>：パラメーター数 × 量子化の形式ごとの1パラメーターあたりのビット数 ÷ 8。ビット数は llama.cpp が公開している実測値を使っています。
            </li>
            <li>
              <strong>会話の記憶（KVキャッシュ）</strong>：層ごとに「2（キーと値）× KVヘッド数 × ヘッドの次元 × トークン数 × 1要素のバイト数」を足し合わせます。直近の一定範囲だけを見る層（スライディングウィンドウ）は、その範囲の分だけを数えます。
            </li>
            <li>
              <strong>判定</strong>：使える容量（GPUの容量 − 画面表示などで使われる分）に対して、余裕が10%以上なら「収まります」、10%未満なら「ぎりぎりです」、超えたら「足りません」としています。
            </li>
            <li>
              <strong>実測との差</strong>：GeForce RTX 3060（12GB）と Gemma 4 12B（Ollama 0.40.16）で、コンテキスト長4,096〜131,072の8通りを実測したところ、計算結果との差は0.4GB以内でした（2026年11月）。ほかのGPUやモデルでは確認していません。
            </li>
            <li>容量の表示は、GPUの仕様の表記に合わせて 1GB = 1,024³バイトで計算しています。「ollama list」の表示は 1GB = 1,000³バイトなので、入力されたサイズは換算して使います。</li>
          </ul>
        </section>

        <section aria-labelledby="check-heading" className="mt-8 max-w-3xl">
          <h2 id="check-heading" className="text-xl font-bold text-slate-900">
            実際の使用量を確かめる方法
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-slate-800">
            <li>
              モデルを読み込む前に、コマンドで「nvidia-smi --query-gpu=memory.used,memory.total --format=csv」を実行し、GPU全体の使用量を控えます（NVIDIAのGPUの場合）。これが「画面表示やほかのアプリが使う分」の目安です。
            </li>
            <li>モデルに一度話しかけて、読み込まれた状態にします。</li>
            <li>もう一度同じコマンドを実行します。手順1との差が、モデルが使っている量です。</li>
            <li>
              「ollama ps」のPROCESSOR欄が「100% GPU」ならすべてGPUで動いています。「20%/80% CPU/GPU」のように表示されたら、一部がCPUで動いています。なお、Ollamaの版によってはSIZE欄にモデル本体が含まれず、実際より小さく表示されることがあるため、使用量の確認には手順1〜3の方法をおすすめします。
            </li>
          </ol>
        </section>

        <section aria-labelledby="note-heading" className="mt-8 max-w-3xl">
          <h2 id="note-heading" className="text-xl font-bold text-slate-900">
            ご注意
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-800">
            <li>計算結果は目安です。実行環境のバージョン、GPUの種類、設定によって実際の使用量は変わります。</li>
            <li>画像を読み込む機能を使うと、そのための領域が追加で必要になる場合があります。</li>
            <li>モデルの構成は公式に公開されている config.json の値を使っています。</li>
          </ul>
        </section>

        <section id="privacy" aria-labelledby="privacy-heading" className="mt-8 max-w-3xl">
          <h2 id="privacy-heading" className="text-xl font-bold text-slate-900">
            安全性とプライバシー
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-800">
            <li>
              計算はブラウザーの中だけで行い、入力した内容（GPU、モデル、数値など）を外部に送信しません。ページのセキュリティ設定（Content Security Policy）で、このページから外部への通信を禁止しています。
            </li>
            <li>
              入力した内容は保存しません。ページを閉じたり再読み込みしたりすると、初期値に戻ります。Cookieや、ブラウザーにデータを保存する機能（localStorageなど）は使っていません。
            </li>
            <li>アクセス解析や広告のプログラムは組み込んでいません。</li>
            <li>
              ページの配信には Cloudflare を利用しています。通信の過程で、Cloudflare がIPアドレスなどの接続情報を処理する場合があります。また、ページの読み込みに失敗したときなどに、ブラウザーが Cloudflare へ通信状況を報告する仕組み（Network Error Logging）が設定されています。この報告に、入力した内容は含まれません。
            </li>
            <li>
              digi-garden 全体での情報の取り扱いは、
              <a href="https://digi-garden.com/privacy/" className="text-brand-main underline underline-offset-2">
                プライバシーポリシー
              </a>
              をご確認ください。
            </li>
          </ul>
        </section>
      </main>

      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-slate-700">
          <p>
            提供元：
            <a href="https://digi-garden.com/" className="text-brand-main underline underline-offset-2">
              digi-garden
            </a>
          </p>
          <nav aria-label="関連情報">
            <ul className="flex flex-wrap gap-4">
              <li>
                <a href="#privacy" className="text-brand-main underline underline-offset-2">
                  安全性とプライバシー
                </a>
              </li>
              <li>
                <a href="https://digi-garden.com/privacy/" className="text-brand-main underline underline-offset-2">
                  プライバシーポリシー
                </a>
              </li>
              <li>
                <a href="https://digi-garden.com/contact/" className="text-brand-main underline underline-offset-2">
                  お問い合わせ
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </footer>
      <ResultAnnouncer result={result} />
      <MobileSummary result={result} />
    </div>
  );
}
