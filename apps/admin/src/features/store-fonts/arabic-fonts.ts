import {
  Alexandria,
  Almarai,
  Amiri,
  Aref_Ruqaa,
  Baloo_Bhaijaan_2,
  Beiruti,
  Cairo,
  Caveat,
  Changa,
  El_Messiri,
  Fraunces,
  Fustat,
  IBM_Plex_Sans_Arabic,
  Kufam,
  Lemonada,
  Marhey,
  Markazi_Text,
  Mirza,
  Noto_Kufi_Arabic,
  Noto_Naskh_Arabic,
  Noto_Sans_Arabic,
  Nunito_Sans,
  Playpen_Sans_Arabic,
  Readex_Pro,
  Reem_Kufi,
  Rubik,
  Ruwudu,
  Tajawal,
  Vazirmatn,
  Zain,
} from 'next/font/google';
import type { ArabicFontId, StoreFontRole } from '@za/shared';

/*
 * Every Arabic font on offer (@za/shared's store-fonts.ts), loaded exactly as
 * the storefront loads them (its lib/fonts/arabic-fonts.ts), so the Store
 * fonts page previews what visitors will see, and the greeting card is
 * printed as it is on the store. Only their pages import this file.
 * - preload: false. A font downloads only once a sample in it is on screen.
 * - adjustFontFallback: false. next/font's size-matched fallback would be a
 *   plain local Arial or Times New Roman, which would draw the Latin letters
 *   too.
 * Fonts with fixed weights load the ones ZA uses: 400 for text and the
 * handwriting, 500–600 for buttons and headings (700 where there is no 600).
 */
const elMessiri = El_Messiri({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const markaziText = Markazi_Text({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const amiri = Amiri({
  weight: ['400', '700'],
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const mirza = Mirza({
  weight: ['400', '600'],
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const notoNaskhArabic = Noto_Naskh_Arabic({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const fustat = Fustat({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const reemKufi = Reem_Kufi({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const kufam = Kufam({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const changa = Changa({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const alexandria = Alexandria({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const zain = Zain({
  weight: ['400', '700'],
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const lemonada = Lemonada({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const marhey = Marhey({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const balooBhaijaan2 = Baloo_Bhaijaan_2({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const arefRuqaa = Aref_Ruqaa({
  weight: ['400', '700'],
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const ruwudu = Ruwudu({
  weight: ['400', '600'],
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const rubik = Rubik({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const tajawal = Tajawal({
  weight: ['400', '500', '700'],
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const almarai = Almarai({
  weight: ['400', '700'],
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  weight: ['400', '500', '600'],
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const cairo = Cairo({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const readexPro = Readex_Pro({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const notoSansArabic = Noto_Sans_Arabic({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const notoKufiArabic = Noto_Kufi_Arabic({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const vazirmatn = Vazirmatn({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const beiruti = Beiruti({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const playpenSansArabic = Playpen_Sans_Arabic({
  subsets: ['arabic'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});

/** Each Arabic font's CSS font-family (the self-hosted face next/font named). */
export const ARABIC_FONT_FAMILIES: Readonly<Record<ArabicFontId, string>> = {
  'el-messiri': elMessiri.style.fontFamily,
  'markazi-text': markaziText.style.fontFamily,
  amiri: amiri.style.fontFamily,
  mirza: mirza.style.fontFamily,
  'noto-naskh-arabic': notoNaskhArabic.style.fontFamily,
  fustat: fustat.style.fontFamily,
  'reem-kufi': reemKufi.style.fontFamily,
  kufam: kufam.style.fontFamily,
  changa: changa.style.fontFamily,
  alexandria: alexandria.style.fontFamily,
  zain: zain.style.fontFamily,
  lemonada: lemonada.style.fontFamily,
  marhey: marhey.style.fontFamily,
  'baloo-bhaijaan-2': balooBhaijaan2.style.fontFamily,
  'aref-ruqaa': arefRuqaa.style.fontFamily,
  ruwudu: ruwudu.style.fontFamily,
  rubik: rubik.style.fontFamily,
  tajawal: tajawal.style.fontFamily,
  almarai: almarai.style.fontFamily,
  'ibm-plex-sans-arabic': ibmPlexSansArabic.style.fontFamily,
  cairo: cairo.style.fontFamily,
  'readex-pro': readexPro.style.fontFamily,
  'noto-sans-arabic': notoSansArabic.style.fontFamily,
  'noto-kufi-arabic': notoKufiArabic.style.fontFamily,
  vazirmatn: vazirmatn.style.fontFamily,
  beiruti: beiruti.style.fontFamily,
  'playpen-sans-arabic': playpenSansArabic.style.fontFamily,
};

/*
 * ZA's own fonts, which the Arabic fonts sit beside on the store. Loaded
 * without a size-matched fallback, so a preview can put the Arabic font right
 * after them.
 */
const fraunces = Fraunces({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const nunitoSans = Nunito_Sans({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});
const caveat = Caveat({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
});

/** The English font of each role, as the store uses it. */
export const BRAND_FONT_FAMILIES: Readonly<Record<StoreFontRole, string>> = {
  display: fraunces.style.fontFamily,
  body: nunitoSans.style.fontFamily,
  script: caveat.style.fontFamily,
};

const GENERIC_FAMILIES: Readonly<Record<StoreFontRole, string>> = {
  display: 'serif',
  body: 'sans-serif',
  script: 'cursive',
};

/** The store's font stack for a role with this Arabic font: ZA's font for Latin letters, the Arabic font for Arabic ones. */
export function previewFontFamily(
  role: StoreFontRole,
  font: ArabicFontId,
): string {
  return [
    BRAND_FONT_FAMILIES[role],
    ARABIC_FONT_FAMILIES[font],
    GENERIC_FAMILIES[role],
  ].join(', ');
}
