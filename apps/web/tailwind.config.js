const defaultTheme = require('tailwindcss/defaultTheme');
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { 50:'#eef2ff',100:'#e0e7ff',200:'#c7d2fe',300:'#a5b4fc',400:'#818cf8',500:'#6366f1',600:'#4f46e5',700:'#4338ca',800:'#3730a3',900:'#312e81' },
        discord: '#5865F2',
      },
      fontFamily: { sans: ['Inter', ...defaultTheme.fontFamily.sans] },
      boxShadow: {
        'glow-sm': '0 0 15px -3px rgba(99,102,241,0.3)',
        'glow-md': '0 0 30px -5px rgba(99,102,241,0.4)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-down': 'slideDown 0.3s ease-out',
      },
      keyframes: {
        fadeIn:    { from:{ opacity:'0' }, to:{ opacity:'1' } },
        slideUp:   { from:{ transform:'translateY(8px)', opacity:'0' }, to:{ transform:'translateY(0)', opacity:'1' } },
        slideDown: { from:{ transform:'translateY(-8px)', opacity:'0' }, to:{ transform:'translateY(0)', opacity:'1' } },
      },
    },
  },
  plugins: [],
};
