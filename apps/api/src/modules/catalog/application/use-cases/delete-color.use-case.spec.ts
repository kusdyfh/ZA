import { DeleteColorUseCase } from './delete-color.use-case';
import type { ColorRepository } from '../../domain/repositories/color.repository';
import type { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { Color } from '../../domain/entities/color.entity';
import {
  ColorInUseError,
  ColorNotFoundError,
} from '../../domain/errors/catalog.errors';

const STORE_ID = 'store-1';

function plum(): Color {
  return Color.reconstitute({
    id: 'color-plum',
    storeId: STORE_ID,
    name: 'Plum',
    hexCode: '#7B4D6D',
    createdAt: new Date('2026-12-01'),
    updatedAt: new Date('2026-12-01'),
  });
}

describe('DeleteColorUseCase', () => {
  let colors: Pick<
    jest.Mocked<ColorRepository>,
    'findById' | 'countProductsUsing' | 'delete'
  >;
  let useCase: DeleteColorUseCase;

  beforeEach(() => {
    colors = {
      findById: jest.fn().mockResolvedValue(plum()),
      countProductsUsing: jest.fn().mockResolvedValue(0),
      delete: jest.fn(),
    };
    const storeContext = {
      getCurrentStoreId: jest.fn().mockResolvedValue(STORE_ID),
    } as unknown as StoreContext;
    useCase = new DeleteColorUseCase(
      colors as unknown as ColorRepository,
      storeContext,
    );
  });

  it('deletes a color no product uses (say, one added by mistake)', async () => {
    await useCase.execute({ colorId: 'color-plum' });

    expect(colors.countProductsUsing).toHaveBeenCalledWith(
      STORE_ID,
      'color-plum',
    );
    expect(colors.delete).toHaveBeenCalledWith(STORE_ID, 'color-plum');
  });

  it('refuses a color saved products still use, so their variants keep their color', async () => {
    colors.countProductsUsing.mockResolvedValue(2);

    await expect(useCase.execute({ colorId: 'color-plum' })).rejects.toThrow(
      ColorInUseError,
    );
    await expect(
      useCase.execute({ colorId: 'color-plum' }),
    ).rejects.toMatchObject({ code: 'COLOR_IN_USE' });
    expect(colors.delete).not.toHaveBeenCalled();
  });

  it('reports an unknown color as not found', async () => {
    colors.findById.mockResolvedValue(null);

    await expect(useCase.execute({ colorId: 'nope' })).rejects.toThrow(
      ColorNotFoundError,
    );
    expect(colors.delete).not.toHaveBeenCalled();
  });
});
