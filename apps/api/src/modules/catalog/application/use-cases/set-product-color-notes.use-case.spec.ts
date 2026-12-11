import { SetProductColorNotesUseCase } from './set-product-color-notes.use-case';
import type { ProductColorNoteRepository } from '../../domain/repositories/product-color-note.repository';
import type { ProductRepository } from '../../domain/repositories/product.repository';
import type { ColorRepository } from '../../domain/repositories/color.repository';
import type { ProductVariantRepository } from '../../domain/repositories/product-variant.repository';
import type { ProductVariant } from '../../domain/entities/product-variant.entity';
import type { Color } from '../../domain/entities/color.entity';
import type { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { Product } from '../../domain/entities/product.entity';
import { Slug } from '../../domain/value-objects/slug.vo';
import { Money } from '../../domain/value-objects/money.vo';
import { SeoMetadata } from '../../domain/value-objects/seo-metadata.vo';
import { PRODUCT_STATUS } from '../../domain/constants/product-status.constants';
import {
  ColorNoteGivenTwiceError,
  ColorNoteNotOnProductError,
  ColorNotFoundError,
  ProductNotFoundError,
} from '../../domain/errors/catalog.errors';

function buildProduct(): Product {
  return Product.reconstitute({
    id: 'prod-1',
    storeId: 'store-1',
    name: 'Product',
    slug: Slug.fromRaw('product'),
    sku: 'SKU-1',
    shortDescription: null,
    description: null,
    status: PRODUCT_STATUS.DRAFT,
    price: Money.create(100, 'IQD'),
    discountPrice: null,
    categoryId: 'cat-1',
    brandId: null,
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: false,
    isGiftBox: false,
    placements: [],
    seo: SeoMetadata.create({}),
    highlights: [],
    richContent: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

describe('SetProductColorNotesUseCase', () => {
  let colorNotes: jest.Mocked<ProductColorNoteRepository>;
  let products: Pick<jest.Mocked<ProductRepository>, 'findById'>;
  let colors: Pick<jest.Mocked<ColorRepository>, 'findById'>;
  let variants: Pick<jest.Mocked<ProductVariantRepository>, 'listByProduct'>;
  let useCase: SetProductColorNotesUseCase;

  beforeEach(() => {
    colorNotes = { replaceForProduct: jest.fn(), listByProduct: jest.fn() };
    products = { findById: jest.fn().mockResolvedValue(buildProduct()) };
    colors = {
      findById: jest
        .fn()
        .mockImplementation((_storeId: string, id: string) =>
          Promise.resolve(
            id === 'color-unknown' ? null : ({ id } as unknown as Color),
          ),
        ),
    };
    // The product is sold in plum and navy.
    variants = {
      listByProduct: jest
        .fn()
        .mockResolvedValue([
          { colorId: 'color-plum' } as ProductVariant,
          { colorId: 'color-navy' } as ProductVariant,
          { colorId: 'color-navy' } as ProductVariant,
        ]),
    };
    const storeContext = {
      getCurrentStoreId: jest.fn().mockResolvedValue('store-1'),
    } as unknown as StoreContext;
    useCase = new SetProductColorNotesUseCase(
      colorNotes,
      products as unknown as ProductRepository,
      colors as unknown as ColorRepository,
      variants as unknown as ProductVariantRepository,
      storeContext,
    );
  });

  it('throws ProductNotFoundError when the product does not exist', async () => {
    products.findById.mockResolvedValue(null);
    await expect(
      useCase.execute({ productId: 'missing', notes: [] }),
    ).rejects.toThrow(ProductNotFoundError);
    expect(colorNotes.replaceForProduct).not.toHaveBeenCalled();
  });

  it('saves the notes trimmed, leaving out blank ones', async () => {
    await useCase.execute({
      productId: 'prod-1',
      notes: [
        { colorId: 'color-navy', note: '  Ships in 7–10 days  ' },
        { colorId: 'color-plum', note: '   ' },
      ],
    });

    expect(colorNotes.replaceForProduct).toHaveBeenCalledWith('prod-1', [
      { colorId: 'color-navy', note: 'Ships in 7–10 days' },
    ]);
  });

  it('clears every note when given none, without looking up variants', async () => {
    await useCase.execute({ productId: 'prod-1', notes: [] });

    expect(colorNotes.replaceForProduct).toHaveBeenCalledWith('prod-1', []);
    expect(variants.listByProduct).not.toHaveBeenCalled();
  });

  it('rejects two notes for one color before writing anything', async () => {
    await expect(
      useCase.execute({
        productId: 'prod-1',
        notes: [
          { colorId: 'color-navy', note: 'Ships later' },
          { colorId: 'color-navy', note: 'Limited stock' },
        ],
      }),
    ).rejects.toThrow(ColorNoteGivenTwiceError);
    expect(colorNotes.replaceForProduct).not.toHaveBeenCalled();
  });

  it('rejects a note for a color that does not exist in the store', async () => {
    await expect(
      useCase.execute({
        productId: 'prod-1',
        notes: [{ colorId: 'color-unknown', note: 'Ships later' }],
      }),
    ).rejects.toThrow(ColorNotFoundError);
    expect(colorNotes.replaceForProduct).not.toHaveBeenCalled();
  });

  it('rejects a note for a color the product is not sold in', async () => {
    await expect(
      useCase.execute({
        productId: 'prod-1',
        notes: [{ colorId: 'color-wine', note: 'Ships later' }],
      }),
    ).rejects.toThrow(ColorNoteNotOnProductError);
    expect(colorNotes.replaceForProduct).not.toHaveBeenCalled();
  });
});
