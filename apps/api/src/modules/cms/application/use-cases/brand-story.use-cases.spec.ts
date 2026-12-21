import { DEFAULT_BRAND_STORY, type BrandStory } from '@za/shared';
import type { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { BrandStoryInvalidError } from '../../domain/errors/cms.errors';
import type { BrandStoryRepository } from '../../domain/repositories/brand-story.repository';
import { GetBrandStoryUseCase } from './get-brand-story.use-case';
import { UpdateBrandStoryUseCase } from './update-brand-story.use-case';

describe('brand story use cases', () => {
  let repository: jest.Mocked<BrandStoryRepository>;
  let storeContext: StoreContext;
  const savedAt = new Date('2026-12-19T09:00:00Z');

  beforeEach(() => {
    repository = { find: jest.fn(), save: jest.fn() };
    storeContext = {
      getCurrentStoreId: jest.fn().mockResolvedValue('store-1'),
    } as unknown as StoreContext;
    repository.save.mockImplementation((_storeId, story) =>
      Promise.resolve({ story, updatedAt: savedAt }),
    );
  });

  const get = () =>
    new GetBrandStoryUseCase(repository, storeContext).execute();
  const update = (story: Record<string, unknown>) =>
    new UpdateBrandStoryUseCase(repository, storeContext).execute(story);

  const story = (
    changes: Partial<BrandStory> = {},
  ): Record<string, unknown> => ({
    ...DEFAULT_BRAND_STORY,
    ...changes,
  });

  it('tells the default story, with no save date, before one is saved', async () => {
    repository.find.mockResolvedValue(null);

    await expect(get()).resolves.toEqual({
      story: DEFAULT_BRAND_STORY,
      updatedAt: null,
    });
    expect(repository.find).toHaveBeenCalledWith('store-1');
  });

  it("tells the store's saved story, filling in a text saved before it existed", async () => {
    const { quoteBy: _left, ...older } = story({
      title: 'قصتنا',
      pages: [{ eyebrow: '', title: 'البداية', text: 'من هنا بدأنا.' }],
    });
    repository.find.mockResolvedValue({ story: older, updatedAt: savedAt });

    const result = await get();

    expect(result.story.title).toBe('قصتنا');
    expect(result.story.pages).toEqual([
      { eyebrow: '', title: 'البداية', text: 'من هنا بدأنا.' },
    ]);
    expect(result.story.quoteBy).toBe(DEFAULT_BRAND_STORY.quoteBy);
    expect(result.updatedAt).toBe(savedAt);
  });

  it('saves the whole story, tidied: empty optional texts stay empty, required ones take their default', async () => {
    const result = await update(
      story({
        enabled: false,
        title: '  قصة   ZA \n',
        quote: '',
        coverTitle: '   ',
        pages: [
          {
            eyebrow: 'الفصل الأول',
            title: 'البداية',
            text: ' سطر أول\r\nسطر ثانٍ ',
          },
          { eyebrow: '', title: '', text: 'نص فقط' },
        ],
      }),
    );

    const saved = repository.save.mock.calls[0]![1];
    expect(repository.save).toHaveBeenCalledWith('store-1', expect.any(Object));
    expect(saved.enabled).toBe(false);
    expect(saved.title).toBe('قصة ZA');
    expect(saved.quote).toBe('');
    expect(saved.coverTitle).toBe(DEFAULT_BRAND_STORY.coverTitle);
    expect(saved.pages).toEqual([
      { eyebrow: 'الفصل الأول', title: 'البداية', text: 'سطر أول\nسطر ثانٍ' },
      { eyebrow: '', title: '', text: 'نص فقط' },
    ]);
    expect(result).toEqual({ story: saved, updatedAt: savedAt });
  });

  it('turns away a story with an empty page or an overlong text, naming each, and saves nothing', async () => {
    const attempt = update(
      story({
        coverTitle: 'x'.repeat(41),
        pages: [
          { eyebrow: '', title: '', text: '' },
          { eyebrow: '', title: 'ok', text: 'y'.repeat(241) },
        ],
      }),
    );

    await expect(attempt).rejects.toBeInstanceOf(BrandStoryInvalidError);
    await expect(attempt).rejects.toMatchObject({
      code: 'BRAND_STORY_INVALID',
      details: [
        {
          field: 'story.coverTitle',
          message: 'Must be at most 40 characters.',
        },
        { field: 'story.pages.0', message: 'A page needs a title or a text.' },
        {
          field: 'story.pages.1.text',
          message: 'Must be at most 240 characters.',
        },
      ],
    });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('turns away a story without pages, or with more than twelve', async () => {
    await expect(update(story({ pages: [] }))).rejects.toMatchObject({
      details: [
        { field: 'story.pages', message: 'The story needs at least one page.' },
      ],
    });
    const page = { eyebrow: '', title: 'Page', text: '' };
    await expect(
      update(story({ pages: Array.from({ length: 13 }, () => page) })),
    ).rejects.toMatchObject({
      details: [
        {
          field: 'story.pages',
          message: 'The story can have at most 12 pages.',
        },
      ],
    });
    expect(repository.save).not.toHaveBeenCalled();
  });
});
