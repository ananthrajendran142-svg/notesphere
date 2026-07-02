/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        notion: {
          bg: 'var(--notion-bg)',
          text: 'var(--notion-text)',
          sidebar: 'var(--notion-sidebar)',
          border: 'var(--notion-border)',
          hover: 'var(--notion-hover)',
          focus: 'var(--notion-focus)',
          secondary: 'var(--notion-secondary)',
          lightYellow: 'var(--notion-light-yellow)',
        }
      }
    },
  },
  plugins: [],
}
