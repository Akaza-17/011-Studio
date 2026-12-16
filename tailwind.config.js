/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./*.html", "./js/*.js"],
  theme: {
    extend: {
      colors: {
        brand: {
          linen: '#F4F1EA',
          sand: '#EAE5DC',
          taupe: '#D5CCBE',
          charcoal: '#1A1A1A',
          muted: '#736B63',
          accent: '#C5A880'
        }
      },
      fontFamily: {
        sans: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        cormorant: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        hero: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        body: ['"Cormorant Garamond"', 'Georgia', 'serif']
      }
    }
  },
  plugins: [],
}
