/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Brand teal
        teal: {
          50:  '#F0FDFA',
          100: '#CCFBF1',
          200: '#99F6E4',
          300: '#67E8F9',
          400: '#22D3EE',
          500: '#14B8A6',
          600: '#0D9488',  // primary
          700: '#0F766E',  // hover
          800: '#115E59',  // active/darker
          900: '#134E4A',
          950: '#0B2F2D',
        },
        // Keep violet for legacy compat only
        violet: {
          50:  '#f3f1ff',
          100: '#ebe8ff',
          200: '#d4ceff',
          300: '#b3a8ff',
          400: '#8d7bff',
          500: '#6b52ff',
          600: '#5B4BFF',
          700: '#4a3ae0',
          800: '#3b2ebc',
          900: '#312799',
          950: '#1e1860',
        },
        // Tinted background — light teal
        surface: '#F0FDFA',
        // Dark mode surface
        dark: {
          950: '#0d0d1a',
          900: '#13132b',
          800: '#1a1a38',
          700: '#222248',
          600: '#2e2e5e',
          border: '#2e2e5e',
        },
        // Status colors
        status: {
          green:   '#16a34a',
          greenBg: '#dcfce7',
          red:     '#dc2626',
          redBg:   '#fee2e2',
          amber:   '#d97706',
          amberBg: '#fef3c7',
          gray:    '#6b7280',
          grayBg:  '#f3f4f6',
        },
        // Neutral
        ink: {
          950: '#0b1120',
          900: '#1a2340',
          800: '#374165',
          700: '#5a6484',
          600: '#8891aa',
          500: '#b4bad0',
        },
        // Keep legacy for compat
        paper: '#F0FDFA',
        sand:  '#e9eaf8',
        rust: '#dc2626',
      },
      fontFamily: {
        sans:    ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        body:    ['"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        // Keep serif alias so any remaining serif classes don't break
        serif:   ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono:    ['ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        '2xl':  '1rem',
        '3xl':  '1.25rem',
        '4xl':  '1.5rem',  // 16px cards
      },
      boxShadow: {
        card:   '0 1px 3px rgba(13,148,136,0.06), 0 8px 24px rgba(13,148,136,0.08)',
        'card-hover': '0 4px 6px rgba(13,148,136,0.08), 0 16px 40px rgba(13,148,136,0.14)',
        glow:   '0 0 0 3px rgba(13,148,136,0.25)',
        'glow-sm': '0 0 0 2px rgba(13,148,136,0.2)',
      },
      backgroundImage: {
        'gradient-brand': 'linear-gradient(135deg, #0D9488 0%, #0F766E 100%)',
        'gradient-mesh':  'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(13,148,136,0.18) 0%, transparent 70%), radial-gradient(ellipse 60% 50% at 90% 40%, rgba(20,184,166,0.12) 0%, transparent 60%)',
        'gradient-dark':  'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(13,148,136,0.3) 0%, transparent 70%)',
      },
      animation: {
        'lift': 'lift 150ms ease-out',
        'fade-in': 'fadeIn 200ms ease-out',
      },
      keyframes: {
        lift: {
          '0%':   { transform: 'translateY(0)' },
          '100%': { transform: 'translateY(-2px)' },
        },
        fadeIn: {
          '0%':   { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      transitionDuration: {
        '120': '120ms',
        '150': '150ms',
        '200': '200ms',
      },
    },
  },
  plugins: [],
}
