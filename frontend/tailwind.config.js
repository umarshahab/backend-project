/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#F0F6FC',
          100: '#E1EDF8',
          200: '#C7DCF2',
          300: '#94BEE7',
          400: '#5497D7',
          500: '#2160A6', // Primary brand color from spec
          600: '#1B4F8B',
          700: '#163F70',
          800: '#112F55',
          900: '#0C203B',
          DEFAULT: '#2160A6',
          hover: '#1A4F8B',
          light: '#EBF3FC',
        },
        surface: {
          bg: '#EFF4F9',      // Main content background
          card: '#FFFFFF',    // Card background
          sub: '#F8FAFC',     // Subtle background
          border: '#E5E7EB',  // Subtle border
          hover: '#F1F5F9',
        },
        body: {
          dark: '#1F2937',    // Heading / strong text
          muted: '#6B7280',   // Subtitle / muted text
          light: '#9CA3AF',
        },
        success: {
          DEFAULT: '#10B981',
          bg: '#ECFDF5',
          border: '#A7F3D0',
          text: '#065F46',
        },
        warning: {
          DEFAULT: '#F59E0B',
          bg: '#FFFBEB',
          border: '#FDE68A',
          text: '#92400E',
        },
        danger: {
          DEFAULT: '#EF4444',
          bg: '#FEF2F2',
          border: '#FECACA',
          text: '#991B1B',
        },
        info: {
          DEFAULT: '#3B82F6',
          bg: '#EFF6FF',
          border: '#BFDBFE',
          text: '#1E40AF',
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '0.875rem' }],
        '3xs': ['0.625rem', { lineHeight: '0.75rem' }],
      },
      borderRadius: {
        'card': '12px',
      },
      boxShadow: {
        'soft': '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px 0 rgba(0, 0, 0, 0.03)',
        'card': '0 2px 4px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02)',
        'card-hover': '0 8px 16px -4px rgba(0, 0, 0, 0.08), 0 4px 6px -2px rgba(0, 0, 0, 0.04)',
      }
    },
  },
  plugins: [],
}
