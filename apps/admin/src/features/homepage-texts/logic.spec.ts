import { DEFAULT_HOMEPAGE_TEXTS, type HomepageTexts } from '@za/shared';
import {
  changedHomepageTexts,
  editedCountOf,
  isEditedHomepageText,
  withSectionOriginals,
} from './logic';

const originals = (): HomepageTexts => ({ ...DEFAULT_HOMEPAGE_TEXTS });

describe('homepage texts form logic', () => {
  it('lists only the fields that differ from what was saved', () => {
    const saved = originals();
    const current = { ...saved, 'artWall.title': 'جدار الفن' };

    expect(changedHomepageTexts(saved, saved)).toEqual([]);
    expect(changedHomepageTexts(current, saved)).toEqual(['artWall.title']);
  });

  it('counts a field as edited only when the store will show something else', () => {
    expect(isEditedHomepageText('hero.title', 'ابحثي عن مقاسك')).toBe(true);
    // Same as the original once spacing is tidied, or cleared (shows the original).
    expect(isEditedHomepageText('hero.title', '  Find your   fit. ')).toBe(
      false,
    );
    expect(isEditedHomepageText('hero.title', '   ')).toBe(false);
  });

  it('counts the edited fields of one section', () => {
    const texts = {
      ...originals(),
      'newsletter.title': 'جديدنا أولًا بأول',
      'newsletter.button': 'اشتركي',
      'hero.title': 'أهلًا',
    };

    expect(editedCountOf(texts, 'newsletter')).toBe(2);
    expect(editedCountOf(texts, 'artWall')).toBe(0);
  });

  it('puts back the originals of one section and leaves the others alone', () => {
    const texts = {
      ...originals(),
      'newsletter.title': 'جديدنا أولًا بأول',
      'hero.title': 'أهلًا',
    };

    const restored = withSectionOriginals(texts, 'newsletter');

    expect(restored['newsletter.title']).toBe(
      'Sweet updates, straight to your inbox',
    );
    expect(restored['hero.title']).toBe('أهلًا');
    expect(texts['newsletter.title']).toBe('جديدنا أولًا بأول');
  });
});
