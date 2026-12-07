import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from './App';
import { CIRCLENOTE_TOOLS } from './config/circleNoteTools';

function verdict() {
  return screen.getByTestId('verdict');
}

describe('App', () => {
  it('初期表示で RTX 3060 12GB / Gemma 4 12B の結果が「収まります」と文字で表示されること', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'VRAM Calculator' })).toBeInTheDocument();
    expect(screen.getByText('ローカルLLMのVRAM必要量を見積もる計算機')).toBeInTheDocument();
    expect(verdict()).toHaveAttribute('data-verdict', 'fits');
    expect(within(verdict()).getByText('収まります')).toBeInTheDocument();
    expect(within(screen.getByTestId('breakdown')).getByText('モデル本体（ollama list の実測値）')).toBeInTheDocument();
  });

  it('Gemma 4 12B / Q4_K_M ではモデル本体に ollama list の実測値（8.0GB = 7.5GiB）を使うこと', () => {
    render(<App />);
    const row = within(screen.getByTestId('breakdown')).getByText('モデル本体（ollama list の実測値）').parentElement!;
    expect(row).toHaveTextContent('7.5 GB');
  });

  it('量子化を変えると推定に切り替わり、サイズを入力すると入力値を使うこと', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.selectOptions(screen.getByLabelText('量子化の形式'), 'Q8_0');
    expect(within(screen.getByTestId('breakdown')).getByText('モデル本体（パラメーター数からの推定）')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/モデルファイルのサイズ/), '13');
    const row = within(screen.getByTestId('breakdown')).getByText('モデル本体（入力したサイズ）').parentElement!;
    expect(row).toHaveTextContent('12.1 GB');
  });

  it('画面表示などで使われる分の初期値が1.0GBであること', () => {
    render(<App />);
    expect(screen.getByLabelText('画面表示やほかのアプリが使う分')).toHaveValue('1');
  });

  it('すべての入力欄にラベルが付いていること', () => {
    render(<App />);
    for (const name of ['GPU', 'モデル', '量子化の形式', 'コンテキスト長（一度に覚えておける長さ）', '会話の記憶（KVキャッシュ）の形式']) {
      expect(screen.getByLabelText(name)).toBeInTheDocument();
    }
    expect(screen.getByLabelText(/モデルファイルのサイズ/)).toBeInTheDocument();
  });

  it('容量の小さいGPUに変えると「足りません」になり、GPUに載る割合が表示されること', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.selectOptions(screen.getByLabelText('GPU'), 'custom');
    const vram = screen.getByLabelText('ビデオメモリーの容量');
    await user.clear(vram);
    await user.type(vram, '6');
    expect(verdict()).toHaveAttribute('data-verdict', 'exceeds');
    expect(within(verdict()).getByText('足りません')).toBeInTheDocument();
    expect(within(verdict()).getByText(/GPUで動くのは全体の約\d+%の見込みです/)).toBeInTheDocument();
  });

  it('不正な値を入力すると、入力欄に関連付けたエラーを表示し、計算結果を出さないこと', async () => {
    const user = userEvent.setup();
    render(<App />);
    const reserved = screen.getByLabelText('画面表示やほかのアプリが使う分');
    await user.clear(reserved);
    await user.type(reserved, 'abc');
    expect(reserved).toHaveAttribute('aria-invalid', 'true');
    expect(reserved).toHaveAccessibleDescription(expect.stringContaining('0以上の数を入力してください。'));
    expect(screen.queryByTestId('verdict')).not.toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: '計算結果' })).getByText(/入力内容を確認してください/)).toBeInTheDocument();
  });

  it('全角数字の入力も受け付けること', async () => {
    const user = userEvent.setup();
    render(<App />);
    const size = screen.getByLabelText(/モデルファイルのサイズ/);
    await user.type(size, '８．１');
    expect(size).not.toHaveAttribute('aria-invalid');
    expect(verdict()).toBeInTheDocument();
  });

  it('「その他」のモデルを選ぶと構成の入力欄が表示されること', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.selectOptions(screen.getByLabelText('モデル'), 'custom');
    expect(screen.getByLabelText('層の数（num_hidden_layers）')).toBeInTheDocument();
    expect(screen.getByLabelText('KVヘッド数（num_key_value_heads）')).toBeInTheDocument();
    expect(verdict()).toBeInTheDocument();
  });

  it('「入力をリセット」で初期値に戻ること', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.selectOptions(screen.getByLabelText('GPU'), 'rtx4060-8');
    await user.click(screen.getByRole('button', { name: '入力をリセット' }));
    expect(screen.getByLabelText('GPU')).toHaveValue('rtx3060-12');
  });

  it('安全性とプライバシーの節があり、フッターからページ内リンクで移動できること', () => {
    render(<App />);
    const section = screen.getByRole('region', { name: '安全性とプライバシー' });
    expect(section).toHaveAttribute('id', 'privacy');
    expect(within(section).getByText(/外部に送信しません/)).toBeInTheDocument();
    expect(within(section).getByText(/Network Error Logging/)).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: '利用規約・プライバシー等' });
    expect(within(nav).getByRole('link', { name: '安全性とプライバシー' })).toHaveAttribute('href', '#privacy');
    expect(screen.getByRole('link', { name: 'digi-garden' })).toHaveAttribute('href', 'https://digi-garden.com/');
    expect(screen.getByRole('link', { name: 'CircleNote' })).toHaveAttribute('href', '/');
  });

  it('結果が変わると、少し待ってから読み上げ用の領域に判定と使用量が入ること（最初の表示では空）', async () => {
    const user = userEvent.setup();
    render(<App />);
    const status = screen.getByTestId('result-announcer');
    expect(status).toHaveAttribute('role', 'status');
    expect(status).toBeEmptyDOMElement();
    await user.selectOptions(screen.getByLabelText('GPU'), 'rtx4060-8');
    await waitFor(() => expect(status).toHaveTextContent(/^計算結果：足りません。使う量 \d+\.\d GB、使える容量 7\.0 GB。$/), { timeout: 2000 });
  });

  it('画面下の要約は、結果へ移動するリンクとして読み上げられること', async () => {
    const user = userEvent.setup();
    render(<App />);
    const link = screen.getByRole('link', { name: '計算結果へ移動。判定：収まります' });
    expect(link).toHaveAttribute('href', '#result-heading');
    await user.click(link);
    expect(screen.getByRole('heading', { name: '計算結果' })).toHaveFocus();
  });

  it('計算のしかたに、実測で確認した範囲と差の大きさが書かれていること', () => {
    render(<App />);
    const section = screen.getByRole('region', { name: '計算のしかた' });
    expect(within(section).getByText(/コンテキスト長4,096〜131,072の8通りを実測したところ、計算結果との差は0.4GB以内でした/)).toBeInTheDocument();
    expect(within(section).getByText(/ほかのGPUやモデルでは確認していません/)).toBeInTheDocument();
  });
  it('フッターの「他のツール」に、ツール一覧（@digi-garden/circlenote-tools）の自分以外の公開中ツールがすべて並ぶこと', () => {
    render(<App />);
    const nav = screen.getByRole('navigation', { name: 'CircleNoteの他のツール' });
    const links = within(nav).getAllByRole('link');
    const expected = CIRCLENOTE_TOOLS.filter((tool) => tool.id !== 'vram-calculator');
    expect(links.map((a) => a.textContent)).toEqual(expected.map((tool) => tool.label));
    expect(links.map((a) => a.getAttribute('href'))).toEqual(expected.map((tool) => tool.path));
    expect(within(nav).getByRole('link', { name: 'Snap-Redact' })).toHaveAttribute('href', '/snap-redact/');
  });
});
