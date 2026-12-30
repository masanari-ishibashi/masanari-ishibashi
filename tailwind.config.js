/** @type {import('tailwindcss').Config} */
// NativeWind v4 still uses a Tailwind v3 config. Colors here are the single
// source of truth for the app's palette; the three entry types each get a
// calm, distinguishable hue (kindness=green, gratitude=amber, gift=blue).
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  // Follow the device appearance (see the media query in src/global.css).
  darkMode: 'media',
  theme: {
    extend: {
      colors: {
        // Semantic surfaces / text (resolved via CSS vars in global.css so we
        // get automatic light/dark without duplicating class names).
        bg: 'rgb(var(--bg) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        'surface-2': 'rgb(var(--surface-2) / <alpha-value>)',
        border: 'rgb(var(--border) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        'ink-soft': 'rgb(var(--ink-soft) / <alpha-value>)',
        'ink-faint': 'rgb(var(--ink-faint) / <alpha-value>)',
        accent: 'rgb(var(--accent) / <alpha-value>)',

        // Entry-type accents (fg = icon/text, bg = soft chip background).
        kindness: 'rgb(var(--kindness) / <alpha-value>)',
        'kindness-soft': 'rgb(var(--kindness-soft) / <alpha-value>)',
        gratitude: 'rgb(var(--gratitude) / <alpha-value>)',
        'gratitude-soft': 'rgb(var(--gratitude-soft) / <alpha-value>)',
        gift: 'rgb(var(--gift) / <alpha-value>)',
        'gift-soft': 'rgb(var(--gift-soft) / <alpha-value>)',
      },
    },
  },
  plugins: [],
};
