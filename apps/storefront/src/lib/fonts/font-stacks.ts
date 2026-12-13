import type { CSSProperties } from 'react';
import type { StoreFonts } from '@za/shared';
import { ARABIC_FONT_FAMILIES } from './arabic-fonts';
import { caveat, fraunces, nunitoSans } from './brand-fonts';

interface LoadedFont {
  style: { fontFamily: string };
}

/**
 * A font stack that draws Latin letters in ZA's own font and Arabic letters
 * in the chosen Arabic font. The Arabic font goes right after the brand font,
 * ahead of next/font's size-matched fallback: that fallback is a local Times
 * New Roman or Arial, which has Arabic letters of its own and would otherwise
 * draw them.
 */
export function withArabic(latin: LoadedFont, arabicFamily: string): string {
  const [brand, ...fallbacks] = latin.style.fontFamily
    .split(',')
    .map((family) => family.trim());
  return [brand, arabicFamily, ...fallbacks].join(', ');
}

/**
 * The font variables behind Tailwind's `font-display`, `font-sans` and
 * `font-script` (set on <html>), for the store's chosen Arabic fonts.
 */
export function fontStackVariables(fonts: StoreFonts): CSSProperties {
  return {
    '--font-display': withArabic(fraunces, ARABIC_FONT_FAMILIES[fonts.display]),
    '--font-sans': withArabic(nunitoSans, ARABIC_FONT_FAMILIES[fonts.body]),
    '--font-script': withArabic(caveat, ARABIC_FONT_FAMILIES[fonts.script]),
  } as CSSProperties;
}
