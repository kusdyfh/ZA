import { Caveat, Fraunces, Nunito_Sans } from 'next/font/google';

/*
 * ZA's own fonts, for Latin letters. `font-stacks.ts` puts the store's
 * chosen Arabic fonts beside them.
 */

/** ADR 0029 §3 — the display serif, for headings. */
export const fraunces = Fraunces({
  subsets: ['latin'],
  display: 'swap',
});

/** ADR 0029 §3 — Nunito Sans replaces Inter as the storefront body/UI font: a warm humanist sans, explicitly chosen over Inter's "every SaaS product" default. */
export const nunitoSans = Nunito_Sans({
  subsets: ['latin'],
  display: 'swap',
  // next/font's built-in fallback-metrics table (used to auto-tune a
  // matching system-font fallback to avoid layout shift) doesn't carry an
  // entry for this family in the Next.js version this app pins — without
  // this flag the production build fails outright (`Failed to find font
  // override values for font 'Nunito Sans'`).
  adjustFontFallback: false,
});

/** ADR 0029 §3 (carried over from ADR 0028 §3) — hand-written accent font for signage-style labels, sticker text, and pull-quotes only. Never body copy. */
export const caveat = Caveat({
  subsets: ['latin'],
  display: 'swap',
});
