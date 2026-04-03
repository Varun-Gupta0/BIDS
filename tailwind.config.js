/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './App.{js,jsx,ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  presets: [require("nativewind/preset")], // ✅ THIS LINE FIXES YOUR ERROR
  theme: {
    extend: {
      colors: {
        bids: {
          background: '#0A0A0A',
          card: '#1A1A1A',
          yellow: '#FFC300',
          gold: '#FFD700',
        },
      },
      borderRadius: {
        xl2: '14px',
      },
    },
  },
  plugins: [],
};