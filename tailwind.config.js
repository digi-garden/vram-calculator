/** @type {import('tailwindcss').Config} */
// CircleNote semantic theme. Hex values enable Tailwind v3 opacity classes (e.g. bg-cn-surface/60).
// See brand-assets guidelines/circlenote-design-guidelines-v1.0.md.
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cn: {
          bg: '#071318',
          'bg-glow': '#123039',
          surface: '#0F2329',
          border: '#29464D',
          'border-strong': '#45656A',
          text: '#E5EEF0',
          'text-muted': '#B8C8CC',
          'text-subtle': '#8FA5AA',
          accent: '#79D6CA',
          'accent-hover': '#9CE5DC',
          'accent-border': '#34786E',
          'on-accent': '#071318',
          link: '#B2EEE6',
          focus: '#E5EEF0',
          apricot: '#F29A65',
          warning: '#F5C477',
          error: '#FFB4AB',
          success: '#79D6CA',
        },
      },
    },
  },
  plugins: [],
};
