/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#153328',
          50: '#EEF4F1',
          100: '#D6E4DD',
          200: '#B0CABD',
          300: '#83A997',
          400: '#5A8470',
          500: '#35604D',
          600: '#214738',
          700: '#153328',
          800: '#0E241C',
          900: '#091712',
        },
        ivory: {
          DEFAULT: '#F8F6F1',
          warm: '#F2EDE3',
          card: '#FCFBF8',
        },
        sage: {
          DEFAULT: '#5D7A69',
          light: '#8CA396',
          mist: '#E6ECE8',
        },
        champagne: {
          DEFAULT: '#C8A96A',
          light: '#E3CFA4',
          dark: '#A58547',
        },
        charcoal: {
          DEFAULT: '#1C1F1D',
          muted: '#5A625D',
          soft: '#7E8681',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(21, 51, 40, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.7)',
        'glass-lg': '0 20px 60px rgba(21, 51, 40, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.8)',
        card: '0 4px 20px rgba(21, 51, 40, 0.05)',
        'card-hover': '0 16px 40px rgba(21, 51, 40, 0.10)',
      },
      borderRadius: {
        '2xl': '1.125rem',
        '3xl': '1.5rem',
      },
      backdropBlur: {
        xs: '4px',
      },
    },
  },
  plugins: [],
};
