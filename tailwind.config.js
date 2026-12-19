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
          lime: '#D5E24A',
          limeHover: '#C6D43B',
          charcoal: '#2A2720',
          charcoalHover: '#1B1915',
          canvas: '#D0DDD4',
          surface: '#FFFFFF',
          surfaceTint: '#EAF2EF',
          sage: '#839D92',
          ink: '#263431',
          muted: '#78857F',
          border: '#A3B197',
          success: '#23865A',
          successHover: '#1C6D49',
          warning: '#E99A35',
          warningText: '#B57018',
          error: '#D94B45',
          errorHover: '#C03D37',
          dark: '#101817',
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
