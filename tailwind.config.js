/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FAF6F0',
        'paper-deep': '#F2EAE0',
        surface: '#FFFFFF',
        ink: '#1A1412',
        muted: '#6E6055',
        line: '#E6DBD0',
        vermilion: '#B91C1C',
        'vermilion-dark': '#991B1B',
        matcha: '#236642',
        amberwarm: '#B45309',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        jp: ['"Noto Serif JP"', 'serif'],
      },
      boxShadow: {
        soft: '0 14px 36px -14px rgba(26, 20, 18, 0.14)',
        card: '0 1px 2px rgba(26, 20, 18, 0.04), 0 10px 28px -16px rgba(26, 20, 18, 0.12)',
        lift: '0 20px 44px -16px rgba(26, 20, 18, 0.24)',
        sheet: '0 -14px 48px -12px rgba(26, 20, 18, 0.22)',
        pill: '0 2px 8px -2px rgba(26, 20, 18, 0.12)',
      },
      transitionTimingFunction: {
        spring: 'cubic-bezier(0.22, 1, 0.36, 1)',
        bounce: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
    },
  },
  plugins: [],
};
