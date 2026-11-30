/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Charcoal / black surfaces
        ink: {
          950: "#07080a",
          900: "#0c0e11",
          800: "#12151a",
          700: "#1a1e25",
          600: "#252a33",
          500: "#363c47",
        },
        // Accents
        lime: { DEFAULT: "#c8f542", soft: "#e4fb9a", deep: "#9bc41f" },
        cyan: { DEFAULT: "#2dd4ee" },
        ember: { DEFAULT: "#ff8a3d" },
      },
      fontFamily: {
        display: ['"Barlow Condensed"', "Impact", "sans-serif"],
        sans: ["Manrope", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glass: "0 10px 40px -10px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.06)",
        glow: "0 0 32px -6px rgba(200,245,66,0.45)",
      },
    },
  },
  plugins: [],
};
