import {
  cleanHomepageText,
  DEFAULT_HOMEPAGE_TEXTS,
  HOMEPAGE_TEXT_KEYS,
  homepageTextKeysOf,
  type HomepageTextKey,
  type HomepageTexts,
  type HomepageTextSection,
} from '@za/shared';

/** The fields whose text differs between the form and what was last saved. */
export function changedHomepageTexts(
  current: Readonly<HomepageTexts>,
  saved: Readonly<HomepageTexts>,
): HomepageTextKey[] {
  return HOMEPAGE_TEXT_KEYS.filter((key) => current[key] !== saved[key]);
}

/**
 * Whether the store will show something other than the field's original
 * text. A cleared field shows the original, and spacing is tidied on save.
 */
export function isEditedHomepageText(
  key: HomepageTextKey,
  value: string,
): boolean {
  const text = cleanHomepageText(value);
  return text !== '' && text !== DEFAULT_HOMEPAGE_TEXTS[key];
}

/** How many of a section's fields show something other than their original text. */
export function editedCountOf(
  texts: Readonly<HomepageTexts>,
  section: HomepageTextSection,
): number {
  return homepageTextKeysOf(section).filter((key) =>
    isEditedHomepageText(key, texts[key]),
  ).length;
}

/** The texts with one section's fields back to their originals. */
export function withSectionOriginals(
  texts: Readonly<HomepageTexts>,
  section: HomepageTextSection,
): HomepageTexts {
  const next = { ...texts };
  for (const key of homepageTextKeysOf(section)) {
    next[key] = DEFAULT_HOMEPAGE_TEXTS[key];
  }
  return next;
}
