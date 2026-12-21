import { DEFAULT_HOMEPAGE_TEXTS } from '@za/shared';
import type { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { HomepageTextTooLongError } from '../../domain/errors/cms.errors';
import type { HomepageTextsRepository } from '../../domain/repositories/homepage-texts.repository';
import { GetHomepageTextsUseCase } from './get-homepage-texts.use-case';
import { UpdateHomepageTextsUseCase } from './update-homepage-texts.use-case';

describe('homepage texts use cases', () => {
  let repository: jest.Mocked<HomepageTextsRepository>;
  let storeContext: StoreContext;
  const savedAt = new Date('2026-12-13T10:00:00Z');

  beforeEach(() => {
    repository = { find: jest.fn(), save: jest.fn() };
    storeContext = {
      getCurrentStoreId: jest.fn().mockResolvedValue('store-1'),
    } as unknown as StoreContext;
    repository.save.mockImplementation((_storeId, texts) =>
      Promise.resolve({ texts, updatedAt: savedAt }),
    );
  });

  const update = (texts: Record<string, unknown>) =>
    new UpdateHomepageTextsUseCase(repository, storeContext).execute(texts);

  it('returns every default, with no save date, before anything is saved', async () => {
    repository.find.mockResolvedValue(null);

    const result = await new GetHomepageTextsUseCase(
      repository,
      storeContext,
    ).execute();

    expect(repository.find).toHaveBeenCalledWith('store-1');
    expect(result).toEqual({ texts: DEFAULT_HOMEPAGE_TEXTS, updatedAt: null });
  });

  it("shows the store's saved texts over the defaults, and ignores anything it can't use", async () => {
    repository.find.mockResolvedValue({
      texts: {
        'showcase.title': 'مختاراتنا',
        'artWall.quote': '   ',
        'hero.button': 42,
        'retired.field': 'old',
        // The book's texts moved to the brand story.
        'lookbook.title': 'The ZA Edit',
      },
      updatedAt: savedAt,
    });

    const result = await new GetHomepageTextsUseCase(
      repository,
      storeContext,
    ).execute();

    expect(result.texts['showcase.title']).toBe('مختاراتنا');
    expect(result.texts['artWall.quote']).toBe(
      DEFAULT_HOMEPAGE_TEXTS['artWall.quote'],
    );
    expect(result.texts['hero.button']).toBe('Shop now');
    expect(result.texts).not.toHaveProperty('retired.field');
    expect(result.texts).not.toHaveProperty('lookbook.title');
    expect(result.updatedAt).toBe(savedAt);
  });

  it('stores only the texts that differ from their default, cleaned to one line', async () => {
    const result = await update({
      ...DEFAULT_HOMEPAGE_TEXTS,
      'artWall.title': '  جدار   الفن \n',
      'hero.title': 'Find your fit.',
    });

    expect(repository.save).toHaveBeenCalledWith('store-1', {
      'artWall.title': 'جدار الفن',
    });
    expect(result.texts['artWall.title']).toBe('جدار الفن');
    expect(result.texts['hero.title']).toBe('Find your fit.');
    expect(result.updatedAt).toBe(savedAt);
  });

  it('puts back the default for a cleared text and drops unknown fields', async () => {
    await update({
      'artWall.quote': '',
      'trust.1.title': 'توصيل سريع',
      'not.a.field': 'ignored',
    });

    expect(repository.save).toHaveBeenCalledWith('store-1', {
      'trust.1.title': 'توصيل سريع',
    });
  });

  it('refuses a text longer than its field allows, and saves nothing', async () => {
    const attempt = update({
      'hero.button': 'x'.repeat(41),
      'hero.title': 'ok',
    });

    await expect(attempt).rejects.toBeInstanceOf(HomepageTextTooLongError);
    await expect(attempt).rejects.toMatchObject({
      code: 'HOMEPAGE_TEXT_TOO_LONG',
      details: [
        {
          field: 'texts.hero.button',
          message: 'Must be at most 40 characters.',
        },
      ],
    });
    expect(repository.save).not.toHaveBeenCalled();
  });
});
