import { DeleteSizeUseCase } from './delete-size.use-case';
import type { SizeRepository } from '../../domain/repositories/size.repository';
import type { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { Size } from '../../domain/entities/size.entity';
import {
  SizeInUseError,
  SizeNotFoundError,
} from '../../domain/errors/catalog.errors';

const STORE_ID = 'store-1';

function medium(): Size {
  return Size.reconstitute({
    id: 'size-m',
    storeId: STORE_ID,
    label: 'M',
    sortOrder: 2,
    createdAt: new Date('2026-12-01'),
    updatedAt: new Date('2026-12-01'),
  });
}

describe('DeleteSizeUseCase', () => {
  let sizes: Pick<
    jest.Mocked<SizeRepository>,
    'findById' | 'countProductsUsing' | 'delete'
  >;
  let useCase: DeleteSizeUseCase;

  beforeEach(() => {
    sizes = {
      findById: jest.fn().mockResolvedValue(medium()),
      countProductsUsing: jest.fn().mockResolvedValue(0),
      delete: jest.fn(),
    };
    const storeContext = {
      getCurrentStoreId: jest.fn().mockResolvedValue(STORE_ID),
    } as unknown as StoreContext;
    useCase = new DeleteSizeUseCase(
      sizes as unknown as SizeRepository,
      storeContext,
    );
  });

  it('deletes a size no product uses', async () => {
    await useCase.execute({ sizeId: 'size-m' });

    expect(sizes.delete).toHaveBeenCalledWith(STORE_ID, 'size-m');
  });

  it('refuses a size saved products still use', async () => {
    sizes.countProductsUsing.mockResolvedValue(1);

    await expect(useCase.execute({ sizeId: 'size-m' })).rejects.toThrow(
      SizeInUseError,
    );
    expect(sizes.delete).not.toHaveBeenCalled();
  });

  it('reports an unknown size as not found', async () => {
    sizes.findById.mockResolvedValue(null);

    await expect(useCase.execute({ sizeId: 'nope' })).rejects.toThrow(
      SizeNotFoundError,
    );
  });
});
