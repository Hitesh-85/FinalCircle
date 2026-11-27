import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    path.resolve(__dirname, 'client/index.html'),
    path.resolve(__dirname, 'client/src/**/*.{js,ts,jsx,tsx}'),
  ],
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
