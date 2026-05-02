import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-bricolage)', 'system-ui', 'sans-serif'],
        body: ['var(--font-onest)', 'system-ui', 'sans-serif'],
      },
      colors: {
        base: {
          50: 'oklch(0.98 0.005 60)',
          100: 'oklch(0.93 0.008 60)',
          200: 'oklch(0.82 0.012 60)',
          300: 'oklch(0.70 0.018 60)',
          400: 'oklch(0.58 0.015 60)',
          500: 'oklch(0.45 0.012 60)',
          600: 'oklch(0.35 0.015 60)',
          700: 'oklch(0.25 0.015 60)',
          800: 'oklch(0.20 0.015 60)',
          900: 'oklch(0.15 0.01 60)',
          950: 'oklch(0.10 0.008 60)',
        },
        accent: {
          DEFAULT: 'oklch(0.70 0.16 45)',
          hover: 'oklch(0.78 0.18 45)',
          muted: 'oklch(0.50 0.10 45)',
          glow: 'oklch(0.82 0.20 45)',
        },
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
        '128': '32rem',
      },
    },
  },
  plugins: [],
}
export default config