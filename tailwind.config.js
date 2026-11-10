/** @type {import('tailwindcss').Config} */
// 色はデジガーデン ブランドガイドライン v1.0 の正式4色を使う。
// アプリコットはオフホワイト上で文字に使えるコントラストがない（約2.1:1）ため、
// 小さな装飾にだけ使う。
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          main: '#216B73', // ブルーグリーン（文字・ボタン。オフホワイト上で約5.9:1）
          accent: '#F29A65', // アプリコット（小さなアクセントのみ）
          bg: '#FAFAF8', // オフホワイト
          dark: '#153F44', // ダークブルーグリーン
        },
      },
    },
  },
  plugins: [],
};
