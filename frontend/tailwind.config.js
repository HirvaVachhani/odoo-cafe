/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  safelist: [
    {
      pattern: /(bg|text|border|shadow)-(gray|red|blue|green|yellow|purple|pink|indigo|orange|cyan|emerald|teal|sky|lime|amber)-[0-9]+(\/[0-9]+)?/,
      variants: ['hover', 'focus', 'active'],
    },
    {
      pattern: /shadow-\[.+\]/
    }
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
