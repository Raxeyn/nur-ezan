/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        gold: { DEFAULT: '#F5C26B', soft: '#FFE1A6', deep: '#C98A2E' },
        ink: { DEFAULT: '#0B0E1A', 2: '#141a2e' },
      },
    },
  },
  plugins: [],
};
