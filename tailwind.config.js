/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'BIZ UDPGothic',
          'Hiragino Sans',
          'Hiragino Kaku Gothic ProN',
          'Yu Gothic UI',
          'Meiryo',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Cascadia Mono',
          'Menlo',
          'Consolas',
          'monospace',
        ],
      },
      colors: {
        paper: '#F8F7F4',
        ink: '#1C1917',
      },
      boxShadow: {
        subtle: '0 1px 2px rgba(28, 25, 23, 0.05)',
        panel: '0 4px 14px rgba(28, 25, 23, 0.08)',
      },
    },
  },
  plugins: [],
};
