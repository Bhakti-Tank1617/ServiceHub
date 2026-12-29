/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: {
          DEFAULT: '#7C3AED',
          hover: '#6D28D9',
          soft: '#F5F3FF',
        },
        lavender: '#A78BFA',
        charcoal: '#171717',
        canvas: '#F5F5F7',
        secondary: '#64748B',
        success: '#16A34A',
        warning: '#F59E0B',
        danger: '#DC2626',
      },
      boxShadow: {
        glass: '0 8px 32px rgba(23, 23, 23, 0.06)',
        card: '0 2px 16px rgba(23, 23, 23, 0.04)',
        'card-hover': '0 12px 32px rgba(124, 58, 237, 0.10)',
        float: '0 16px 40px rgba(23, 23, 23, 0.12)',
      },
    },
  },
  plugins: [],
};
