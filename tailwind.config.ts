import type { Config } from 'tailwindcss';

/**
 * AmanaPay design tokens, mapped from VISUAL_IDENTITY.md §3 (colours), §5 (type), §6 (shape and
 * spacing) and §10 (CSS tokens). This file is the only place hex values may appear: components use
 * the token names below. The default Tailwind palette is replaced, not extended, so off-brand
 * colours cannot creep in.
 */
const colors = {
  transparent: 'transparent',
  current: 'currentColor',

  // Brand
  amana: {
    DEFAULT: '#083521', // Amana green: hero, header on dark pages, logo background
    700: '#14432D', // hover on dark surfaces, secondary dark panels
  },
  action: '#1B5E3F', // primary buttons and links on light backgrounds, focus ring
  tint: '#E8F1EB', // highlight panels, selected rows, info cards
  gold: {
    DEFAULT: '#E4B84F', // accent on dark backgrounds only, never text on light
    text: '#8A6514', // gold-coloured text on light backgrounds
  },
  offwhite: '#F2F5EC', // text and wordmark on dark green

  // Neutrals
  ivory: '#F7F8F3',
  white: '#FFFFFF',
  line: '#DDE3DC',
  slate: '#5A6B61',
  ink: '#0F1F17',

  // Security status (reserved for real events, always with icon + word)
  verified: { DEFAULT: '#15803D', bg: '#E7F5EC' },
  caution: { DEFAULT: '#B45309', bg: '#FDF1E3' },
  fraud: { DEFAULT: '#C8102E', bg: '#FDECEE', border: '#F3B7C0' },
  info: { DEFAULT: '#1D4ED8', bg: '#E8EEFC' },
} as const;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors,
    fontFamily: {
      sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
      arabic: ['"IBM Plex Sans Arabic"', '"IBM Plex Sans"', 'sans-serif'],
      // Plex Mono has no Arabic glyphs: "د.ج" falls back to Plex Sans Arabic, which joins the
      // letters properly (without it the browser picks per-glyph fallbacks: "ج . د").
      mono: ['"IBM Plex Mono"', '"IBM Plex Sans Arabic"', 'ui-monospace', 'monospace'],
    },
    fontSize: {
      // Type scale (desktop): Display 48 · H1 36 · H2 28 · H3 22 · Body 16 · Small 14 · Caption 12
      display: ['48px', { lineHeight: '1.25' }],
      h1: ['36px', { lineHeight: '1.25' }],
      h2: ['28px', { lineHeight: '1.25' }],
      h3: ['22px', { lineHeight: '1.25' }],
      // Body sizes go through CSS variables so Arabic can be one step larger (src/styles/index.css).
      body: ['var(--text-body)', { lineHeight: '1.6' }], // 16px (17px in Arabic)
      small: ['var(--text-small)', { lineHeight: '1.6' }], // 14px (15px in Arabic)
      caption: ['var(--text-caption)', { lineHeight: '1.5' }], // 12px (13px in Arabic)
      // Landing page only (marketing scale, larger than the app's). Proposed addition to
      // VISUAL_IDENTITY §5: Hero 56 · Section 40 · Lead 18.
      hero: ['56px', { lineHeight: '1.1' }],
      section: ['40px', { lineHeight: '1.15' }],
      lead: ['var(--text-lead)', { lineHeight: '1.6' }], // 18px (19px in Arabic)
    },
    fontWeight: {
      normal: '400',
      medium: '500',
      semibold: '600',
    },
    borderRadius: {
      none: '0',
      DEFAULT: '8px', // buttons, inputs
      sm: '8px',
      card: '12px',
      arch: '999px 999px 12px 12px', // signature arch shape
      panel: '24px', // landing page section panels only (proposed addition to VISUAL_IDENTITY §6)
      full: '9999px',
    },
    extend: {
      // 8 px grid (8, 16, 24, 32, 48, 64, 96). Tailwind's numeric scale stays available for
      // small icon gaps; layout uses these names.
      spacing: {
        xs: '8px',
        sm: '16px',
        md: '24px',
        lg: '32px',
        xl: '48px',
        '2xl': '64px',
        '3xl': '96px',
        '4xl': '128px',
        touch: '44px', // minimum touch target
      },
      maxWidth: {
        content: '1200px',
        form: '480px',
      },
      minHeight: { touch: '44px' },
      minWidth: { touch: '44px' },
      boxShadow: {
        // Flat surfaces; soft shadow only for floating elements (menus, modals).
        float: '0 8px 24px rgba(15, 31, 23, 0.12)',
      },
      ringWidth: { focus: '2px' },
      // One easing curve for all motion (ease-out, no overshoot).
      transitionTimingFunction: { soft: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    },
  },
  plugins: [],
} satisfies Config;
