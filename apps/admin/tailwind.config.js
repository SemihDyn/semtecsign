/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef4ff",
          100: "#d9e6ff",
          200: "#b9d1ff",
          300: "#8eb4ff",
          400: "#5f8fff",
          500: "#3a6bff",
          600: "#2347e6",
          700: "#1c38b4",
          800: "#1a3091",
          900: "#192c74",
        },
      },
    },
  },
  plugins: [],
};
