/**
 * Phase 2 design system, encoded as Tailwind tokens.
 * Colours are warm and low-contrast on purpose: the page should feel like paper,
 * not like a dashboard. Dark ink is never pure black.
 *
 * Every colour is a CSS variable, not a literal. That is what lets the whole app
 * re-skin itself from `data-theme` on <html> without a single `dark:` class —
 * the values live in src/index.css and switch between light / dark / night.
 */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: 'rgb(var(--cream) / <alpha-value>)',
        paper: 'rgb(var(--paper) / <alpha-value>)',
        // Cards, inputs, dialogs: the "raised above the paper" colour.
        surface: 'rgb(var(--surface) / <alpha-value>)',
        // Dialogs and menus: kept distinct from the page background on every theme.
        panel: 'rgb(var(--panel) / <alpha-value>)',
        // Solid actions carry their own foreground, because white-on-rose-500 is
        // not readable on the light themes and is unreadable on the dark ones.
        brand: {
          DEFAULT: 'rgb(var(--brand) / <alpha-value>)',
          hover: 'rgb(var(--brand-hover) / <alpha-value>)',
        },
        'on-brand': 'rgb(var(--on-brand) / <alpha-value>)',
        ink: {
          DEFAULT: 'rgb(var(--ink) / <alpha-value>)',
          soft: 'rgb(var(--ink-soft) / <alpha-value>)',
          faint: 'rgb(var(--ink-faint) / <alpha-value>)',
        },
        rose: {
          50: 'rgb(var(--rose-50) / <alpha-value>)',
          100: 'rgb(var(--rose-100) / <alpha-value>)',
          200: 'rgb(var(--rose-200) / <alpha-value>)',
          300: 'rgb(var(--rose-300) / <alpha-value>)',
          400: 'rgb(var(--rose-400) / <alpha-value>)',
          500: 'rgb(var(--rose-500) / <alpha-value>)',
          600: 'rgb(var(--rose-600) / <alpha-value>)',
          700: 'rgb(var(--rose-700) / <alpha-value>)',
        },
        blush: 'rgb(var(--blush) / <alpha-value>)',
        lavender: 'rgb(var(--lavender) / <alpha-value>)',
        peach: 'rgb(var(--peach) / <alpha-value>)',
        sage: 'rgb(var(--sage) / <alpha-value>)',
        // Always dark, in every theme: the wash behind modals and the lightbox.
        scrim: 'rgb(var(--scrim) / <alpha-value>)',
        // Secondary accents that still need to pass contrast on dark panels.
        tone: {
          indigo: 'rgb(var(--tone-indigo) / <alpha-value>)',
          amber: 'rgb(var(--tone-amber) / <alpha-value>)',
          emerald: 'rgb(var(--tone-emerald) / <alpha-value>)',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        body: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        hand: ['Caveat', 'cursive'],
      },
      boxShadow: {
        card: '0 2px 10px -4px rgb(var(--shadow) / 0.12)',
        lift: '0 10px 30px -12px rgb(var(--shadow) / 0.28)',
        polaroid: '0 6px 18px -8px rgb(var(--shadow) / 0.35)',
      },
      borderRadius: {
        card: '18px',
      },
      letterSpacing: {
        widest2: '0.22em',
      },
      keyframes: {
        floatSoft: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        floatSoft: 'floatSoft 6s ease-in-out infinite',
        fadeUp: 'fadeUp 0.45s ease-out both',
      },
      transitionTimingFunction: {
        soft: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
      },
    },
  },
  plugins: [],
}
