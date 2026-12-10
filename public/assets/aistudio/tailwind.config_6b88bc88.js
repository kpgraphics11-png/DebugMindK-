/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#060a14',
          900: '#0a101f',
          850: '#0e1627',
          800: '#131d33',
          700: '#1b2740',
          600: '#263455',
          500: '#35466f',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Consolas',
          'monospace',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgba(2, 6, 17, 0.45), 0 4px 16px rgba(2, 6, 17, 0.25)',
        glow: '0 0 24px rgba(34, 211, 238, 0.10)',
      },
    },
  },
  plugins: [],
};
