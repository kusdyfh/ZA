import {
  Alexandria,
  Almarai,
  Amiri,
  Aref_Ruqaa,
  Baloo_Bhaijaan_2,
  Beiruti,
  Cairo,
  Changa,
  El_Messiri,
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
  Playpen_Sans_Arabic,
  Readex_Pro,
  Reem_Kufi,
  Rubik,
  Ruwudu,
  Tajawal,
  Vazirmatn,
  Zain,
} from 'next/font/google';
import type { ArabicFontId } from '@za/shared';

/*
 * Every Arabic font the admin offers (@za/shared's store-fonts.ts; the admin
 * loads the same list in its own arabic-fonts.ts). Each is loaded the same
 * way, because next/font only takes literal options:
 * - preload: false. A page downloads a font only when it shows Arabic in it,
 *   and only the fonts in use, so the whole list costs a visitor nothing but
 *   a few lines of CSS.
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
