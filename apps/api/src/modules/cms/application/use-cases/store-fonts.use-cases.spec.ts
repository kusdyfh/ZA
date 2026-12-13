import { DEFAULT_STORE_FONTS } from '@za/shared';
import type { StoreContext } from '../../../../infrastructure/store/store-context.service';
import type { StoreFontsRepository } from '../../domain/repositories/store-fonts.repository';
import { GetStoreFontsUseCase } from './get-store-fonts.use-case';
import { UpdateStoreFontsUseCase } from './update-store-fonts.use-case';

describe('store fonts use cases', () => {
  let repository: jest.Mocked<StoreFontsRepository>;
  let storeContext: StoreContext;
  const savedAt = new Date('2026-12-13T12:00:00Z');

  beforeEach(() => {
    repository = { find: jest.fn(), save: jest.fn() };
    storeContext = {
      getCurrentStoreId: jest.fn().mockResolvedValue('store-1'),
    } as unknown as StoreContext;
    repository.save.mockImplementation((_storeId, fonts) =>
      Promise.resolve({ fonts, updatedAt: savedAt }),
    );
  });

  const get = () =>
    new GetStoreFontsUseCase(repository, storeContext).execute();

  it('uses the default fonts, with no save date, before anything is saved', async () => {
    repository.find.mockResolvedValue(null);

    await expect(get()).resolves.toEqual({
      fonts: DEFAULT_STORE_FONTS,
      updatedAt: null,
    });
    expect(repository.find).toHaveBeenCalledWith('store-1');
  });

  it("shows the store's saved fonts and falls back on anything it can't use", async () => {
    repository.find.mockResolvedValue({
      fonts: {
        display: 'amiri',
        // Offered for headings, but not for text.
        body: 'reem-kufi',
        script: 'not-a-font',
        theme: 'dark',
      },
      updatedAt: savedAt,
    });

    await expect(get()).resolves.toEqual({
      fonts: {
        display: 'amiri',
        body: DEFAULT_STORE_FONTS.body,
        script: DEFAULT_STORE_FONTS.script,
      },
      updatedAt: savedAt,
    });
  });

  it('stores only the roles that differ from their default', async () => {
    const result = await new UpdateStoreFontsUseCase(
      repository,
      storeContext,
    ).execute({
      display: DEFAULT_STORE_FONTS.display,
      body: 'tajawal',
      script: 'playpen-sans-arabic',
    });

    expect(repository.save).toHaveBeenCalledWith('store-1', {
      body: 'tajawal',
      script: 'playpen-sans-arabic',
    });
    expect(result).toEqual({
      fonts: {
        display: DEFAULT_STORE_FONTS.display,
        body: 'tajawal',
        script: 'playpen-sans-arabic',
      },
      updatedAt: savedAt,
    });
  });

  it('stores an empty document when every role goes back to its default', async () => {
    await new UpdateStoreFontsUseCase(repository, storeContext).execute({
      ...DEFAULT_STORE_FONTS,
    });

    expect(repository.save).toHaveBeenCalledWith('store-1', {});
  });
});
