/** @type {import('tailwindcss').Config} */
// Modern Flat Admin Dashboard - Sidebar tối, nội dung sáng
// Font: Be Vietnam Pro (vietnamese subset)
module.exports = {
  content: ["./index.html", "./js/**/*.js"],
  theme: {
    screens: {
      xs: '480px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
    },
    extend: {
      colors: {
        // Sidebar colors
        sidebar: {
          bg: '#1D2B36',
          active: '#131D25',
          text: '#C7D0D8',
          'text-muted': '#8B9AA5',
        },
        // Main content colors
        main: {
          bg: '#F4F5FA',
          card: '#FFFFFF',
          navbar: '#FFFFFF',
        },
        // Text colors
        text: {
          primary: '#2C3E50',
          secondary: '#6C757D',
        },
        // Brand / Accent colors
        teal: {
          50: '#E0F7F7',
          100: '#B2EFEF',
          200: '#80E6E6',
          300: '#4DDDDD',
          400: '#1ACCCC',
          500: '#00B5B8',  // Primary brand
          600: '#009194',
          700: '#006D70',
          800: '#004A4C',
          900: '#002628',
        },
        pink: {
          50: '#FDF0F6',
          100: '#FBC7E2',
          200: '#F79DC5',
          300: '#F273A8',
          400: '#EE498B',
          500: '#E83E8C',  // KPI accent 1
          600: '#BA3170',
          700: '#8C2554',
          800: '#5D1838',
          900: '#2F0C1C',
        },
        orange: {
          50: '#FFF3F0',
          100: '#FFE0DB',
          200: '#FFC1B7',
          300: '#FF9A8A',
          400: '#FF735D',
          500: '#FF5722',  // KPI accent 2, warning
          600: '#CC451B',
          700: '#993414',
          800: '#66220D',
          900: '#331106',
        },
        cyan: {
          50: '#E0FCFF',
          100: '#B2FAFF',
          200: '#80F5FF',
          300: '#4DEFEF',
          400: '#1AE9E9',
          500: '#00BCD4',  // KPI accent 3, info
          600: '#0096AA',
          700: '#007080',
          800: '#004A56',
          900: '#00242B',
        },
        'blue-card': {
          50: '#E8F8FC',
          100: '#D1F1FA',
          200: '#A3E3F5',
          300: '#75D5F0',
          400: '#57C7EB',
          500: '#3BAFDA',  // Highlight card
          600: '#2F8FC1',
          700: '#236F91',
          800: '#184F61',
          900: '#0C2F30',
        },
        // Status colors (using existing names for compatibility)
        sky: {
          50: '#E0F7F7',
          100: '#B2EFEF',
          200: '#80E6E6',
          300: '#4DDDDD',
          400: '#1ACCCC',
          500: '#00B5B8',
          600: '#009194',
          700: '#006D70',
          800: '#004A4C',
          900: '#002628',
        },
        slate: {
          50: '#F4F5FA',
          100: '#E8EBF0',
          200: '#D1D5DB',
          300: '#A8AEBD',
          400: '#80879B',
          500: '#6C757D',
          600: '#5A6273',
          700: '#484F5E',
          800: '#363B4A',
          900: '#2C3E50',
        },
        emerald: {
          50: '#E0F7F0',
          100: '#B2EFD5',
          200: '#80E6BB',
          300: '#4DDDA1',
          400: '#1ACD87',
          500: '#00B570',
          600: '#00915A',
          700: '#006D44',
          800: '#004A2E',
          900: '#002617',
        },
        amber: {
          50: '#FFF8E1',
          100: '#FFECB3',
          200: '#FFE082',
          300: '#FFD54F',
          400: '#FFCA28',
          500: '#FFB300',
          600: '#FFA000',
          700: '#FF8F00',
          800: '#FF6F00',
          900: '#E65100',
        },
        rose: {
          50: '#FDF0F6',
          100: '#FBC7E2',
          200: '#F79DC5',
          300: '#F273A8',
          400: '#EE498B',
          500: '#E83E8C',
          600: '#BA3170',
          700: '#8C2554',
          800: '#5D1838',
          900: '#2F0C1C',
        },
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Be Vietnam Pro"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'xs': ['0.75rem', { lineHeight: '1.5' }],
        'sm': ['0.875rem', { lineHeight: '1.5' }],
        'base': ['1rem', { lineHeight: '1.5' }],
        'lg': ['1.125rem', { lineHeight: '1.5' }],
        'xl': ['1.25rem', { lineHeight: '1.5' }],
        '2xl': ['1.5rem', { lineHeight: '1.4' }],
        '3xl': ['1.875rem', { lineHeight: '1.3' }],
        '4xl': ['2.25rem', { lineHeight: '1.2' }],
      },
      boxShadow: {
        'card': '0 2px 6px rgba(0, 0, 0, 0.05)',
        'card-hover': '0 4px 12px rgba(0, 0, 0, 0.08)',
        'navbar': '0 1px 3px rgba(0, 0, 0, 0.05)',
      },
      borderRadius: {
        'card': '4px',
        'badge': '4px',
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
      },
    },
  },
  plugins: [],
  safelist: [
    'h-[42px]',
    'rounded-[8px]',
    'px-[18px]',
    'whitespace-nowrap',
  ],
};