/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        teal: { masha: 'rgb(var(--masha-color-secondary-rgb) / <alpha-value>)' },
        deep: 'rgb(var(--masha-color-primary-deep-rgb) / <alpha-value>)',
        gold: {
          DEFAULT: 'rgb(var(--masha-color-gold-bright-rgb) / <alpha-value>)',
          dark: 'rgb(var(--masha-color-gold-rgb) / <alpha-value>)',
        },
        cream: 'rgb(var(--masha-color-cream-rgb) / <alpha-value>)',
      },
      fontFamily: {
        serif: ['var(--masha-font-heading)'],
        sans: ['var(--masha-font-body)'],
      },
    },
  },
  plugins: [],
}
