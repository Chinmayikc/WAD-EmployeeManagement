/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "var(--color-paper)",
        surface: "var(--color-surface)",
        ink: "var(--color-ink)",
        muted: "var(--color-muted)",
        line: "var(--color-line)",
        accent: "var(--color-accent)",
        "on-accent": "var(--color-on-accent)",
        "accent-edge": "var(--color-accent-edge)",
        "accent-soft": "var(--color-accent-soft)",
        positive: "var(--color-positive)",
        "positive-soft": "var(--color-positive-soft)",
        negative: "var(--color-negative)",
        "negative-soft": "var(--color-negative-soft)",
        overlay: "var(--color-overlay)",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Fraunces", "Georgia", "serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
