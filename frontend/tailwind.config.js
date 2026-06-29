/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        cosecha: {
          50: '#f0f7ee',
          100: '#dcedd3',
          200: '#badda8',
          300: '#8fc474',
          400: '#66a847',
          500: '#4a8b2c',
          600: '#39701f',
          700: '#2e591b',
          800: '#26471a',
          900: '#1f3b18',
        },
        tierra: {
          100: '#f5ede2',
          400: '#c89b6a',
          600: '#a9743b',
        },
        riesgo: {
          alto: '#dc2626',
          medio: '#f59e0b',
          bajo: '#16a34a',
        },
      },
      boxShadow: {
        card: '0 1px 3px rgba(16,24,40,0.06), 0 1px 2px rgba(16,24,40,0.04)',
        cardhover: '0 10px 30px -10px rgba(46,89,27,0.25)',
      },
      backgroundImage: {
        'hero-cosecha': 'linear-gradient(135deg, #2e591b 0%, #4a8b2c 55%, #66a847 100%)',
      },
    },
  },
  plugins: [],
}
