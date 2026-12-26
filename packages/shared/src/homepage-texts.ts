/**
 * The words on the storefront's homepage. Staff can change them from the
 * admin's "Homepage texts" page. Each heading, card, button and caption is
 * one field. The code still owns the layout, the pictures, the icons and the
 * links. The book in the middle of the page tells the brand story; its
 * texts have their own page and live in brand-story.ts.
 *
 * The API stores, per store, only the fields that differ from the defaults
 * below. Everything reads them through `normalizeHomepageTexts`, so a field
 * that was never saved, was cleared, or was added later shows its default.
 */

/** How long a text may be: a button or a tag, a heading or a sentence, a paragraph. */
export type HomepageTextKind = 'label' | 'line' | 'paragraph';

export const HOMEPAGE_TEXT_LIMITS: Readonly<Record<HomepageTextKind, number>> =
  Object.freeze({ label: 40, line: 120, paragraph: 400 });

/** The homepage's sections, top to bottom. */
export const HOMEPAGE_TEXT_SECTIONS = [
  'hero',
  'calligraphy',
  'characters',
  'artWall',
  'showcase',
  'dressUp',
  'lifestyle',
  'artwork',
  'instagram',
  'collaborate',
  'trust',
] as const;
export type HomepageTextSection = (typeof HOMEPAGE_TEXT_SECTIONS)[number];

export interface HomepageTextField {
  section: HomepageTextSection;
  kind: HomepageTextKind;
  defaultText: string;
}

const field = (
  section: HomepageTextSection,
  kind: HomepageTextKind,
  defaultText: string,
): HomepageTextField => ({ section, kind, defaultText });

const PHILOSOPHY =
  'Clothes that show up for you the way you show up for everyone else.';

/** Every editable text, in the order it appears on the page. */
export const HOMEPAGE_TEXT_FIELDS = {
  'hero.title': field('hero', 'line', 'Find your fit.'),
  'hero.button': field('hero', 'label', 'Shop now'),

  'calligraphy.eyebrow': field('calligraphy', 'line', 'In her own words'),

  'characters.eyebrow': field('characters', 'line', 'Who are you today?'),
  'characters.title': field('characters', 'line', 'Character Showcase'),
  'characters.button': field('characters', 'label', 'Shop the look'),
  'characters.1.name': field('characters', 'line', 'Medical Student'),
  'characters.1.tagline': field(
    'characters',
    'line',
    'Notes, coffee, and a lucky pen',
  ),
  'characters.2.name': field('characters', 'line', 'Doctor'),
  'characters.2.tagline': field(
    'characters',
    'line',
    'Ready for rounds, ready for anything',
  ),
  'characters.3.name': field('characters', 'line', 'Intern'),
  'characters.3.tagline': field(
    'characters',
    'line',
    'First week jitters, first real scrubs',
  ),
  'characters.4.name': field('characters', 'line', 'Night Shift'),
  'characters.4.tagline': field(
    'characters',
    'line',
    'Soft fabric for the long haul',
  ),
  'characters.5.name': field('characters', 'line', 'University Life'),
  'characters.5.tagline': field(
    'characters',
    'line',
    'Lecture halls to clinical rounds',
  ),
  'characters.6.name': field('characters', 'line', 'Coffee Break'),
  'characters.6.tagline': field(
    'characters',
    'line',
    'Five minutes, extra oat milk',
  ),

  'artWall.eyebrow': field('artWall', 'line', 'Framed for you'),
  'artWall.title': field('artWall', 'line', 'Art / Story Wall'),
  'artWall.featured.eyebrow': field('artWall', 'line', 'Featured Collection'),
  'artWall.featured.title': field(
    'artWall',
    'line',
    "Pieces we can't stop wearing",
  ),
  'artWall.featured.text': field(
    'artWall',
    'paragraph',
    "Soft fabrics, thoughtful pockets, and details that hold up through the longest shifts — this season's edit, chosen for the way real days actually go.",
  ),
  'artWall.quote': field('artWall', 'paragraph', PHILOSOPHY),
  'artWall.quoteBy': field('artWall', 'line', 'The ZA Store Philosophy'),
  'artWall.story.eyebrow': field('artWall', 'line', 'Our Story'),
  'artWall.story.title': field(
    'artWall',
    'line',
    'From late nights to long shifts',
  ),
  'artWall.story.text': field(
    'artWall',
    'paragraph',
    'ZA Store started with a simple idea: the people who take care of everyone else deserve clothes that take care of them.',
  ),
  'artWall.story.sticker': field('artWall', 'label', 'Est. for long shifts'),

  // The box. Its title's language sets the direction and the language of the
  // section's own small words (sizes, total, messages).
  'showcase.eyebrow': field(
    'showcase',
    'line',
    'اختاري القطع وشوفيها داخل الصندوق',
  ),
  'showcase.title': field('showcase', 'line', 'رتّبي صندوقك'),
  'showcase.note': field('showcase', 'label', 'صندوقك'),
  'showcase.close': field('showcase', 'label', 'أقفلي الصندوق'),
  'showcase.ready': field('showcase', 'label', 'صندوقك جاهز'),
  'showcase.checkout': field('showcase', 'label', 'أكملي الطلب'),
  'showcase.viewAll': field('showcase', 'label', 'كل المنتجات'),

  'dressUp.eyebrow': field('dressUp', 'line', 'Try it on'),
  'dressUp.title': field('dressUp', 'line', 'Doll Dress-Up'),
  'dressUp.label': field('dressUp', 'label', "This Season's Edit"),

  'lifestyle.eyebrow': field('lifestyle', 'line', 'A day in the life'),
  'lifestyle.title': field('lifestyle', 'line', 'Medical Lifestyle'),
  'lifestyle.1.title': field('lifestyle', 'line', 'Coffee Break'),
  'lifestyle.1.caption': field(
    'lifestyle',
    'line',
    'Five quiet minutes between rounds',
  ),
  'lifestyle.2.title': field('lifestyle', 'line', 'Night Shift'),
  'lifestyle.2.caption': field(
    'lifestyle',
    'line',
    'Soft, breathable, built to last',
  ),
  'lifestyle.3.title': field('lifestyle', 'line', 'Study Session'),
  'lifestyle.3.caption': field(
    'lifestyle',
    'line',
    'From lecture hall to lab bench',
  ),
  'lifestyle.4.title': field('lifestyle', 'line', 'University Life'),
  'lifestyle.4.caption': field('lifestyle', 'line', 'Where the journey begins'),

  'artwork.eyebrow': field('artwork', 'line', 'A little something extra'),
  'artwork.title': field('artwork', 'line', 'Rotating Artwork'),
  'artwork.1': field('artwork', 'label', 'sparkle & shine'),
  'artwork.2': field('artwork', 'label', 'soft bloom'),
  'artwork.3': field('artwork', 'label', 'made with care'),
  'artwork.4': field('artwork', 'label', 'dreamy & warm'),

  'instagram.title': field('instagram', 'line', 'Follow along'),
  'instagram.button': field('instagram', 'label', 'Follow us on Instagram'),

  'collaborate.eyebrow': field('collaborate', 'line', 'Join the club'),
  'collaborate.title': field(
    'collaborate',
    'line',
    "Have an audience? Let's work together.",
  ),
  'collaborate.text': field(
    'collaborate',
    'paragraph',
    "Public figures, influencers and creators: leave your email and your account, and we'll contact you about advertising with ZA.",
  ),
  'collaborate.email': field('collaborate', 'label', 'Your email'),
  'collaborate.account': field('collaborate', 'label', 'Your account'),
  'collaborate.followers': field('collaborate', 'label', 'Your followers'),
  'collaborate.button': field('collaborate', 'label', 'Count me in'),
  'collaborate.thanks': field(
    'collaborate',
    'line',
    "Thank you! We'll be in touch soon.",
  ),

  'trust.1.title': field('trust', 'line', 'Fast dispatch'),
  'trust.1.text': field(
    'trust',
    'line',
    'Orders processed within 1 business day',
  ),
  'trust.2.title': field('trust', 'line', 'Easy returns'),
  'trust.2.text': field('trust', 'line', '14-day return window'),
  'trust.3.title': field('trust', 'line', 'Secure checkout'),
  'trust.3.text': field('trust', 'line', 'Your details stay private'),
  'trust.4.title': field('trust', 'line', 'Made with care'),
  'trust.4.text': field('trust', 'line', 'Fabrics chosen for long shifts'),
} as const satisfies Record<string, HomepageTextField>;

export type HomepageTextKey = keyof typeof HOMEPAGE_TEXT_FIELDS;

/** One text per field. */
export type HomepageTexts = Record<HomepageTextKey, string>;

/** Every field's key, in page order. */
export const HOMEPAGE_TEXT_KEYS = Object.freeze(
  Object.keys(HOMEPAGE_TEXT_FIELDS) as HomepageTextKey[],
);

export const DEFAULT_HOMEPAGE_TEXTS: Readonly<HomepageTexts> = Object.freeze(
  Object.fromEntries(
    HOMEPAGE_TEXT_KEYS.map((key) => [
      key,
      HOMEPAGE_TEXT_FIELDS[key].defaultText,
    ]),
  ) as HomepageTexts,
);

/** The fields of one section, in page order. */
export function homepageTextKeysOf(
  section: HomepageTextSection,
): HomepageTextKey[] {
  return HOMEPAGE_TEXT_KEYS.filter(
    (key) => HOMEPAGE_TEXT_FIELDS[key].section === section,
  );
}

/** The longest text a field takes. */
export function homepageTextLimit(key: HomepageTextKey): number {
  return HOMEPAGE_TEXT_LIMITS[HOMEPAGE_TEXT_FIELDS[key].kind];
}

/** The text as it is shown and stored: one line, no spaces at either end. */
export function cleanHomepageText(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function entriesOf(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};
}

/**
 * A stored (or incoming) document as a complete set of texts. A field that
 * is missing, empty, not text, or longer than allowed shows its default;
 * unknown fields are dropped.
 */
export function normalizeHomepageTexts(raw: unknown): HomepageTexts {
  const source = entriesOf(raw);
  const texts = { ...DEFAULT_HOMEPAGE_TEXTS };
  for (const key of HOMEPAGE_TEXT_KEYS) {
    const text = cleanHomepageText(source[key]);
    if (text && text.length <= homepageTextLimit(key)) texts[key] = text;
  }
  return texts;
}

/** The fields whose text, once cleaned, is longer than allowed. */
export function overlongHomepageTexts(raw: unknown): HomepageTextKey[] {
  const source = entriesOf(raw);
  return HOMEPAGE_TEXT_KEYS.filter(
    (key) => cleanHomepageText(source[key]).length > homepageTextLimit(key),
  );
}

/** What is worth storing: only the fields that differ from their default text. */
export function homepageTextOverrides(
  texts: HomepageTexts,
): Partial<HomepageTexts> {
  return Object.fromEntries(
    HOMEPAGE_TEXT_KEYS.filter(
      (key) => texts[key] !== DEFAULT_HOMEPAGE_TEXTS[key],
    ).map((key) => [key, texts[key]]),
  );
}
