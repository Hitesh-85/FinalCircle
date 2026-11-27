/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bgmi: {
          orange: '#ff6b00',
          yellow: '#f59e0b',
          dark: '#090a0f',
          surface: '#12141c',
          border: '#1e2230',
        },
      },
    },
  },
  plugins: [],
};
