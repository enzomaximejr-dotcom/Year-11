/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'media', // follows the device light/dark setting
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: { extend: { colors: { loop: { violet: '#6D5DFB', coral: '#FF6B6B', ink: '#12111A' } } } },
  plugins: []
};
