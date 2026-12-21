/**
 * The homepage book: the brand's story, told page by page, in words only.
 * Staff write it on the admin's "Brand story" page. The storefront shows it
 * as a page-turning book with:
 * - a cover;
 * - an inside cover;
 * - the story's pages, as many as staff add;
 * - an optional closing quote;
 * - a last page with a shop button and "read again".
 *
 * Until a store first saves its story, it shows DEFAULT_BRAND_STORY. After
 * that the API keeps the whole story as saved. Everything reads it through
 * `normalizeBrandStory`, so a story saved before a field existed still
 * renders, with that field's default.
 */

/** The most pages a story can have, so the book stays quick to leaf through. */
export const BRAND_STORY_MAX_PAGES = 12;

/** The book's texts that are not on a story page, from the heading above it to its last page. */
export const BRAND_STORY_TEXT_FIELDS = [
  'eyebrow',
  'title',
  'coverTitle',
  'coverSubtitle',
  'coverHint',
  'insideCover',
  'quote',
  'quoteBy',
  'endTitle',
  'shopButton',
  'readAgain',
] as const;
export type BrandStoryTextField = (typeof BRAND_STORY_TEXT_FIELDS)[number];

/** What one story page can hold. */
export const BRAND_STORY_PAGE_FIELDS = ['eyebrow', 'title', 'text'] as const;
export type BrandStoryPageField = (typeof BRAND_STORY_PAGE_FIELDS)[number];

/**
 * How long each text may be. The pages are small (they are printed-size
 * pages, scaled down on phones), so these are what fits a page at a size
 * that still reads on a phone.
 */
export const BRAND_STORY_LIMITS: Readonly<Record<BrandStoryTextField, number>> =
  Object.freeze({
    eyebrow: 60,
    title: 80,
    coverTitle: 40,
    coverSubtitle: 30,
    coverHint: 80,
    insideCover: 60,
    quote: 150,
    quoteBy: 60,
    endTitle: 40,
    shopButton: 30,
    readAgain: 30,
  });

/**
 * A page at its fullest (every text at its limit) still fits at a size that
 * reads on a phone, in the store's widest Arabic fonts.
 */
export const BRAND_STORY_PAGE_LIMITS: Readonly<
  Record<BrandStoryPageField, number>
> = Object.freeze({ eyebrow: 30, title: 40, text: 240 });

/**
 * The texts the book can't do without. Left empty, they show their default.
 * Every other text is optional: left empty, it isn't shown at all.
 */
export const BRAND_STORY_REQUIRED_FIELDS: ReadonlySet<BrandStoryTextField> =
  new Set<BrandStoryTextField>(['coverTitle', 'coverHint', 'readAgain']);

export interface BrandStoryPage {
  /** A small line above the title, such as "Chapter one" or a year. */
  eyebrow: string;
  title: string;
  /** The passage. It may hold line breaks. */
  text: string;
}

export type BrandStory = {
  /** Whether the homepage shows the book at all. */
  enabled: boolean;
  /** The story's pages, in reading order. */
  pages: BrandStoryPage[];
} & Record<BrandStoryTextField, string>;

export const DEFAULT_BRAND_STORY: Readonly<BrandStory> = Object.freeze({
  enabled: true,
  eyebrow: 'Turn the page',
  title: 'Our Story',
  coverTitle: 'Our Story',
  coverSubtitle: 'ZA Store',
  coverHint: 'Tap or swipe the cover to open',
  insideCover: 'for long shifts',
  pages: [
    {
      eyebrow: 'Chapter one',
      title: 'Where it began',
      text: 'ZA Store started with a simple idea: the people who take care of everyone else deserve clothes that take care of them.',
    },
    {
      eyebrow: 'Chapter two',
      title: 'Made for real days',
      text: 'Soft fabric, thoughtful pockets and room to move, for the way real days go.',
    },
    {
      eyebrow: 'Chapter three',
      title: 'Yours, every day',
      text: 'Calm colours and gentle details, so you feel like yourself from the first round to the last.',
    },
  ],
  quote: 'Clothes that show up for you the way you show up for everyone else.',
  quoteBy: 'The ZA Store Philosophy',
  endTitle: 'To be continued…',
  shopButton: 'Shop the collection',
  readAgain: 'Read again',
});

/** A one-line text as it is shown and stored: single spaces, nothing at either end. */
export function cleanStoryLine(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

/**
 * A page's passage as it is shown and stored: like a one-line text, except
 * that line breaks stay (at most one empty line between paragraphs).
 */
export function cleanStoryText(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[^\S\n]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function entriesOf(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};
}

function cleanPage(raw: unknown): BrandStoryPage {
  const source = entriesOf(raw);
  return {
    eyebrow: cleanStoryLine(source.eyebrow),
    title: cleanStoryLine(source.title),
    text: cleanStoryText(source.text),
  };
}

/** A page with neither a title nor a passage has nothing to show. */
export function isEmptyBrandStoryPage(page: BrandStoryPage): boolean {
  return page.title === '' && page.text === '';
}

/**
 * A stored (or incoming) story as a complete one. A text that is missing or
 * not text takes its default; a required text left empty takes its default;
 * an optional one left empty stays empty (and isn't shown). Empty pages are
 * dropped, and anything over its limit is cut to it.
 */
export function normalizeBrandStory(raw: unknown): BrandStory {
  const source = entriesOf(raw);
  const story: BrandStory = {
    ...DEFAULT_BRAND_STORY,
    pages: DEFAULT_BRAND_STORY.pages.map((page) => ({ ...page })),
  };
  if (typeof source.enabled === 'boolean') story.enabled = source.enabled;
  for (const field of BRAND_STORY_TEXT_FIELDS) {
    if (typeof source[field] !== 'string') continue;
    const text = cleanStoryLine(source[field]).slice(
      0,
      BRAND_STORY_LIMITS[field],
    );
    if (text !== '' || !BRAND_STORY_REQUIRED_FIELDS.has(field)) {
      story[field] = text;
    }
  }
  if (Array.isArray(source.pages)) {
    story.pages = source.pages
      .map(cleanPage)
      .filter((page) => !isEmptyBrandStoryPage(page))
      .slice(0, BRAND_STORY_MAX_PAGES)
      .map((page) => ({
        eyebrow: page.eyebrow.slice(0, BRAND_STORY_PAGE_LIMITS.eyebrow),
        title: page.title.slice(0, BRAND_STORY_PAGE_LIMITS.title),
        text: page.text.slice(0, BRAND_STORY_PAGE_LIMITS.text),
      }));
  }
  return story;
}

/** Something about a story that stops it from being saved. */
export type BrandStoryProblem =
  /** `field` is a text's name, or `pages.<index>.<field>` for a page's. */
  | { field: string; problem: 'tooLong'; limit: number }
  | { field: 'pages'; problem: 'noPages' }
  | { field: 'pages'; problem: 'tooManyPages'; limit: number }
  /** `field` is `pages.<index>`: the page has neither a title nor a passage. */
  | { field: string; problem: 'emptyPage' };

/**
 * Everything wrong with a story about to be saved, each naming its field.
 * Texts are measured once cleaned, as they would be stored.
 */
export function brandStoryProblems(raw: unknown): BrandStoryProblem[] {
  const source = entriesOf(raw);
  const problems: BrandStoryProblem[] = [];
  for (const field of BRAND_STORY_TEXT_FIELDS) {
    const limit = BRAND_STORY_LIMITS[field];
    if (cleanStoryLine(source[field]).length > limit) {
      problems.push({ field, problem: 'tooLong', limit });
    }
  }
  const pages = Array.isArray(source.pages) ? source.pages : [];
  if (pages.length === 0) {
    problems.push({ field: 'pages', problem: 'noPages' });
  } else if (pages.length > BRAND_STORY_MAX_PAGES) {
    problems.push({
      field: 'pages',
      problem: 'tooManyPages',
      limit: BRAND_STORY_MAX_PAGES,
    });
  }
  pages.slice(0, BRAND_STORY_MAX_PAGES).forEach((raw, index) => {
    const page = cleanPage(raw);
    if (isEmptyBrandStoryPage(page)) {
      problems.push({ field: `pages.${index}`, problem: 'emptyPage' });
    }
    for (const field of BRAND_STORY_PAGE_FIELDS) {
      const limit = BRAND_STORY_PAGE_LIMITS[field];
      if (page[field].length > limit) {
        problems.push({
          field: `pages.${index}.${field}`,
          problem: 'tooLong',
          limit,
        });
      }
    }
  });
  return problems;
}

/** One page between the inside cover and the last page. */
export type BrandStoryBookPage =
  /** `number` counts the story's pages from 1. */
  | { kind: 'story'; page: BrandStoryPage; number: number }
  /** A decorative page that evens out the sheets. */
  | { kind: 'flourish' }
  | { kind: 'quote' };

/**
 * The pages between the inside cover and the last page, in reading order.
 * A sheet has two sides, so there is always an even number of them: when one
 * is left over, a decorative page fills it, just before the quote (or last,
 * when there is no quote), so the quote always faces the last page.
 */
export function brandStoryBookPages(story: BrandStory): BrandStoryBookPage[] {
  const pages: BrandStoryBookPage[] = story.pages.map((page, index) => ({
    kind: 'story',
    page,
    number: index + 1,
  }));
  const hasQuote = story.quote !== '';
  if ((pages.length + (hasQuote ? 1 : 0)) % 2 === 1) {
    pages.push({ kind: 'flourish' });
  }
  if (hasQuote) pages.push({ kind: 'quote' });
  return pages;
}
