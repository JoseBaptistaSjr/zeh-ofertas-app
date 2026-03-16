/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#6B21A8",
        accent: "#FACC15",
        success: "#16A34A",
        background: "#F5F5F7",
        text: "#1A202C",
        textMuted: "#718096",
        surface: "#FFFFFF",
        border: "#E2E8F0",
      },
    },
  },
  plugins: [],
};
