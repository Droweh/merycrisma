/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        wine: {
          950: '#16070b',
          900: '#241016',
          800: '#3a1720',
          700: '#5a1f2b',
        },
        cream: {
          50: '#fbf5e9',
          100: '#f4e8d2',
          200: '#e6d2ae',
          300: '#d4b787',
        },
        gold: {
          300: '#ecd49a',
          400: '#d8b46a',
          500: '#bd924a',
          600: '#967036',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'Cambria', 'serif'],
      },
    },
  },
  plugins: [],
};
