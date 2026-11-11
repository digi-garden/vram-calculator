import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from './App';

function verdict() {
  return screen.getByTestId('verdict');
}

describe('App', () => {
  it('初期表示で RTX 3060 12GB / Gemma 4 12B の結果が「収まります」と文字で表示されること', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: /VRAM計算機/ })).toBeInTheDocument();
    expect(verdict()).toHaveAttribute('data-verdict', 'fits');
    expect(within(verdict()).getByText('収まります')).toBeInTheDocument();
    expect(within(screen.getByTestId('breakdown')).getByText('モデル本体')).toBeInTheDocument();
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
});
