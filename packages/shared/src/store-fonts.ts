/**
 * The Arabic fonts of the storefront. ZA's own fonts (Fraunces for headings,
 * Nunito Sans for text, Caveat for the handwritten touches) have no Arabic
 * letters. So each of those three roles has an Arabic partner, and staff pick
 * it on the admin's "Store fonts" page. The English fonts stay fixed: they are
 * the brand.
 *
 * Every font here is a Google Font with Arabic letters, chosen to sit beside
 * ZA's soft serif, warm sans and handwriting. Both Next apps load them with
 * next/font, each from its own `arabic-fonts.ts`; keep those two in step with
 * this list. A visitor's browser downloads only the fonts in use, and only on
 * pages that show Arabic.
 *
 * The API stores, per store, only the roles that differ from the defaults.
 * Everything reads them through `normalizeStoreFonts`, so a role that was
 * never saved, or whose font was later taken off the list, uses its default.
 */

/** Headings, all other text (paragraphs, buttons, prices), and the handwritten touches. */
export const STORE_FONT_ROLES = ['display', 'body', 'script'] as const;
export type StoreFontRole = (typeof STORE_FONT_ROLES)[number];

/** Every Arabic font on offer: its id and its Google Fonts family name. */
export const ARABIC_FONTS = {
  'el-messiri': 'El Messiri',
  'markazi-text': 'Markazi Text',
  amiri: 'Amiri',
  mirza: 'Mirza',
  'noto-naskh-arabic': 'Noto Naskh Arabic',
  fustat: 'Fustat',
  'reem-kufi': 'Reem Kufi',
  kufam: 'Kufam',
  changa: 'Changa',
  alexandria: 'Alexandria',
  zain: 'Zain',
  lemonada: 'Lemonada',
  marhey: 'Marhey',
  'baloo-bhaijaan-2': 'Baloo Bhaijaan 2',
  'aref-ruqaa': 'Aref Ruqaa',
  ruwudu: 'Ruwudu',
  rubik: 'Rubik',
  tajawal: 'Tajawal',
  almarai: 'Almarai',
  'ibm-plex-sans-arabic': 'IBM Plex Sans Arabic',
  cairo: 'Cairo',
  'readex-pro': 'Readex Pro',
  'noto-sans-arabic': 'Noto Sans Arabic',
  'noto-kufi-arabic': 'Noto Kufi Arabic',
  vazirmatn: 'Vazirmatn',
  beiruti: 'Beiruti',
  'playpen-sans-arabic': 'Playpen Sans Arabic',
} as const;

export type ArabicFontId = keyof typeof ARABIC_FONTS;

export const ARABIC_FONT_IDS = Object.freeze(
  Object.keys(ARABIC_FONTS) as ArabicFontId[],
);

/**
 * The fonts offered for each role, in the order the admin lists them: the
 * default first, then the closest matches, then the more playful ones.
 */
export const ARABIC_FONT_CHOICES = {
  // Beside Fraunces: calligraphic and elegant first, then geometric, then round.
  display: [
    'el-messiri',
    'markazi-text',
    'amiri',
    'mirza',
    'noto-naskh-arabic',
    'fustat',
    'reem-kufi',
    'kufam',
    'changa',
    'alexandria',
    'zain',
    'lemonada',
    'marhey',
    'baloo-bhaijaan-2',
    'aref-ruqaa',
    'ruwudu',
  ],
  // Beside Nunito Sans: easy to read at small sizes, on a phone.
  body: [
    'rubik',
    'tajawal',
    'almarai',
    'ibm-plex-sans-arabic',
    'cairo',
    'readex-pro',
    'alexandria',
    'zain',
    'noto-sans-arabic',
    'noto-kufi-arabic',
    'vazirmatn',
    'beiruti',
    'fustat',
    'baloo-bhaijaan-2',
    'markazi-text',
    'noto-naskh-arabic',
  ],
  // Beside Caveat: Arabic that reads as written by hand.
  script: [
    'aref-ruqaa',
    'ruwudu',
    'playpen-sans-arabic',
    'amiri',
    'marhey',
    'lemonada',
  ],
} as const satisfies Record<StoreFontRole, readonly ArabicFontId[]>;

/** One Arabic font per role. */
export type StoreFonts = Record<StoreFontRole, ArabicFontId>;

/** The fonts in use until staff choose others: the first choice of each role. */
export const DEFAULT_STORE_FONTS: Readonly<StoreFonts> = Object.freeze({
  display: 'el-messiri',
  body: 'rubik',
  script: 'aref-ruqaa',
});

/** Whether a value is a font offered for that role. */
export function isArabicFontFor(
  role: StoreFontRole,
  value: unknown,
): value is ArabicFontId {
  return (ARABIC_FONT_CHOICES[role] as readonly unknown[]).includes(value);
}

/**
 * A stored (or incoming) choice as a complete one. A role that is missing,
 * or names a font not offered for it, uses its default; anything else is
 * dropped.
 */
export function normalizeStoreFonts(raw: unknown): StoreFonts {
  const source =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const fonts = { ...DEFAULT_STORE_FONTS };
  for (const role of STORE_FONT_ROLES) {
    const value = source[role];
    if (isArabicFontFor(role, value)) fonts[role] = value;
  }
  return fonts;
}

/** What is worth storing: only the roles whose font differs from the default. */
export function storeFontOverrides(fonts: StoreFonts): Partial<StoreFonts> {
  return Object.fromEntries(
    STORE_FONT_ROLES.filter(
      (role) => fonts[role] !== DEFAULT_STORE_FONTS[role],
    ).map((role) => [role, fonts[role]]),
  );
}
