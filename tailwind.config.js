/** @type {import('tailwindcss').Config} */
// CircleNote semantic theme. See brand-assets guidelines/circlenote-design-guidelines-v1.0.md.
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cn: {
          bg: 'var(--cn-bg)',
          'bg-glow': 'var(--cn-bg-glow)',
          surface: 'var(--cn-surface)',
          border: 'var(--cn-border)',
          'border-strong': 'var(--cn-border-strong)',
          text: 'var(--cn-text)',
          'text-muted': 'var(--cn-text-muted)',
          'text-subtle': 'var(--cn-text-subtle)',
          accent: 'var(--cn-accent)',
          'accent-hover': 'var(--cn-accent-hover)',
          'accent-border': 'var(--cn-accent-border)',
          'on-accent': 'var(--cn-on-accent)',
          link: 'var(--cn-link)',
          focus: 'var(--cn-focus)',
          apricot: 'var(--cn-apricot)',
          warning: 'var(--cn-warning)',
          error: 'var(--cn-error)',
          success: 'var(--cn-success)',
        },
      },
    },
  },
  plugins: [],
};
