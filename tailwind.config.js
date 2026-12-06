/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "rgb(var(--color-primary-rgb) / <alpha-value>)",
          "primary-dark": "rgb(var(--color-primary-dark-rgb) / <alpha-value>)",
          secondary: "rgb(var(--color-secondary-rgb) / <alpha-value>)",
          accent: "rgb(var(--color-accent-rgb) / <alpha-value>)",
          surface: "rgb(var(--color-surface-rgb) / <alpha-value>)",
          ivory: "rgb(var(--color-ivory-rgb) / <alpha-value>)",
          ink: "rgb(var(--color-ink-rgb) / <alpha-value>)",
        },
        fest: {
          blue: "#0038FF",
          cobalt: "#0055FF",
          yellow: "#FFD100",
          amber: "#FFC300",
          pink: "#E6007E",
          magenta: "#FF1F8F",
          orange: "#FF5500",
          coral: "#FF6B2B",
          emerald: "#00A878",
          teal: "#0D9488",
          cream: "#FFFDF7",
          ink: "#0F172A",
          muted: "#475569",
        },
      },
      fontFamily: {
        sans: ["Outfit", "Inter", "Poppins", "Noto Sans Malayalam", "sans-serif"],
        display: ["Outfit", "Inter", "Poppins", "sans-serif"],
        arabic: ["Noto Naskh Arabic", "serif"],
      },
    },
  },
  plugins: [],
};
