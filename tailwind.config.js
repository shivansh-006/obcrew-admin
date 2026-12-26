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
          void: '#0B1211',
          dark: '#101817',
          charcoalDeep: '#0E1715',
          charcoal: '#1A2623',
          charcoalHover: '#121C1A',
          lime: '#D5E24A',
          limeHover: '#C6D43B',
          canvas: '#D0DDD4',
          surface: '#FFFFFF',
          surfaceData: '#F7FAF8',
          surfaceTint: '#EAF2EF',
          sage: '#839D92',
          ink: '#101817',
          inkSecondary: '#394A43',
          muted: '#52645D',
          border: '#A3B197',
          success: '#1B744C',
          successHover: '#155C3C',
          warning: '#E99A35',
          warningText: '#93550B',
          error: '#C83731',
          errorHover: '#A92B26',
        },
      },
      fontFamily: {
        microgramma: ['var(--font-microgramma)', 'var(--font-michroma)', 'Michroma', 'sans-serif'],
        michroma: ['var(--font-michroma)', 'Michroma', 'sans-serif'],
        heading: ['var(--font-microgramma)', 'var(--font-michroma)', 'Michroma', 'sans-serif'],
        sans: ['var(--font-geist-sans)', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.375rem',
        '4xl': '1.75rem',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
