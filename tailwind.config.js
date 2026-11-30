/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: '#074139',
          light: '#95D0CC',
          mint: '#E6F5F2',
          mintBorder: '#CAEDE6',
          deep: '#0B1528',
          cyan: '#00E5FF',
          amber: '#F59E0B',
        },
      },
      fontFamily: {
        microgramma: ['var(--font-microgramma)', 'var(--font-michroma)', 'Michroma', 'sans-serif'],
        michroma: ['var(--font-michroma)', 'Michroma', 'sans-serif'],
        heading: ['var(--font-microgramma)', 'var(--font-michroma)', 'Michroma', 'sans-serif'],
        sans: ['var(--font-geist-sans)', 'sans-serif'],
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
