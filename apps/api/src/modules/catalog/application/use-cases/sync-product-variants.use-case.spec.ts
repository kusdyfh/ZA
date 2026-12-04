import { SyncProductVariantsUseCase } from './sync-product-variants.use-case';
import type { ProductRepository } from '../../domain/repositories/product.repository';
import type { ProductVariantRepository } from '../../domain/repositories/product-variant.repository';
import type { ProductVariantSetRepository } from '../../domain/repositories/product-variant-set.repository';
import type { ColorRepository } from '../../domain/repositories/color.repository';
import type { SizeRepository } from '../../domain/repositories/size.repository';
import type { StoreContext } from '../../../../infrastructure/store/store-context.service';
import { Product, type ProductProps } from '../../domain/entities/product.entity';
import { ProductVariant, type ProductVariantProps } from '../../domain/entities/product-variant.entity';
import type { Color } from '../../domain/entities/color.entity';
import type { Size } from '../../domain/entities/size.entity';
import { Slug } from '../../domain/value-objects/slug.vo';
import { Money } from '../../domain/value-objects/money.vo';
import { SeoMetadata } from '../../domain/value-objects/seo-metadata.vo';
import { PRODUCT_STATUS } from '../../domain/constants/product-status.constants';
import {
  LastVariantOfActiveProductError,
  ProductNotFoundError,
  VariantSetInvalidError,
} from '../../domain/errors/catalog.errors';

function buildProduct(overrides: Partial<ProductProps> = {}): Product {
  return Product.reconstitute({
    id: 'prod-1',
    storeId: 'store-1',
    name: 'Zayra Scrub',
    slug: Slug.fromRaw('zayra-scrub'),
    sku: 'ZAYRA',
    shortDescription: null,
    description: null,
    status: PRODUCT_STATUS.DRAFT,
    price: Money.create(50000, 'IQD'),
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
    ...overrides,
  });
}

function buildVariant(overrides: Partial<ProductVariantProps> = {}): ProductVariant {
  return ProductVariant.reconstitute({
    id: 'v-1',
    storeId: 'store-1',
    productId: 'prod-1',
    sku: 'ZAYRA-PINK-S',
    barcode: null,
    colorId: 'pink',
    sizeId: 's',
    priceOverride: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });
}

/** The problems a rejected call reported, as `field: message`. */
async function issuesOf(promise: Promise<unknown>): Promise<string[]> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof VariantSetInvalidError) {
      return (error.details ?? []).map((detail) => `${detail.field}: ${detail.message}`);
    }
    throw error;
  }
  throw new Error('expected the call to be rejected');
}

describe('SyncProductVariantsUseCase', () => {
  let products: Pick<jest.Mocked<ProductRepository>, 'findById'>;
  let variants: Pick<jest.Mocked<ProductVariantRepository>, 'listByProduct'>;
  let variantSets: jest.Mocked<ProductVariantSetRepository>;
  let colors: Pick<jest.Mocked<ColorRepository>, 'findById'>;
  let sizes: Pick<jest.Mocked<SizeRepository>, 'findById'>;
  let useCase: SyncProductVariantsUseCase;

  beforeEach(() => {
    products = { findById: jest.fn().mockResolvedValue(buildProduct()) };
    variants = { listByProduct: jest.fn().mockResolvedValue([]) };
    variantSets = {
      listBySkusOrBarcodes: jest.fn().mockResolvedValue([]),
      replaceForProduct: jest.fn().mockResolvedValue([]),
    };
    const known = new Set(['pink', 'navy', 's', 'm']);
    colors = { findById: jest.fn((_store: string, id: string) => Promise.resolve(known.has(id) ? ({ id } as Color) : null)) };
    sizes = { findById: jest.fn((_store: string, id: string) => Promise.resolve(known.has(id) ? ({ id } as Size) : null)) };
    useCase = new SyncProductVariantsUseCase(
      products as unknown as ProductRepository,
      variants as unknown as ProductVariantRepository,
      variantSets,
      colors as unknown as ColorRepository,
      sizes as unknown as SizeRepository,
      { getCurrentStoreId: jest.fn().mockResolvedValue('store-1') } as unknown as StoreContext,
    );
  });

  it('throws ProductNotFoundError for an unknown product', async () => {
    products.findById.mockResolvedValue(null);
    await expect(useCase.execute({ productId: 'missing', variants: [] })).rejects.toThrow(ProductNotFoundError);
  });

  it('creates new rows, updates kept ones and removes the rest, in one change', async () => {
    variants.listByProduct.mockResolvedValue([
      buildVariant({ id: 'keep', sku: 'ZAYRA-PINK-S' }),
      buildVariant({ id: 'drop', sku: 'ZAYRA-NAVY-S', colorId: 'navy' }),
    ]);

    await useCase.execute({
      productId: 'prod-1',
      variants: [
        { id: 'keep', sku: ' ZAYRA-PINK-S ', colorId: 'pink', sizeId: 's', priceOverride: 45000 },
        { sku: 'ZAYRA-PINK-M', colorId: 'pink', sizeId: 'm', barcode: '' },
      ],
    });

    const change = variantSets.replaceForProduct.mock.calls[0]![2];
    expect(change.deleteIds).toEqual(['drop']);
    expect(change.updates).toHaveLength(1);
    expect(change.updates[0]).toMatchObject({ id: 'keep', sku: 'ZAYRA-PINK-S', colorId: 'pink', sizeId: 's' });
    expect(change.updates[0]!.priceOverride?.toNumber()).toBe(45000);
    expect(change.creates).toEqual([
      expect.objectContaining({ sku: 'ZAYRA-PINK-M', barcode: null, colorId: 'pink', sizeId: 'm', priceOverride: null }),
    ]);
  });

  it('reports every problem at once, each with its row, and writes nothing', async () => {
    const issues = await issuesOf(
      useCase.execute({
        productId: 'prod-1',
        variants: [
          { sku: '', colorId: 'pink', sizeId: 's' },
          { sku: 'A', colorId: 'pink', sizeId: 's' },
          { sku: 'a', colorId: 'navy', sizeId: 's', priceOverride: 0 },
          { sku: 'B', colorId: 'ghost', sizeId: 'xl' },
        ],
      }),
    );

    expect(issues).toEqual(
      expect.arrayContaining([
        'variants[0].sku: Row 1: a SKU is required.',
        'variants[1].sizeId: Row 2: another row has the same color and size.',
        'variants[2].sku: Row 3: the SKU "a" is used by another row.',
        'variants[2].priceOverride: Row 3: a price override must be greater than zero, or left empty.',
        'variants[3].colorId: Row 4: this color no longer exists.',
        'variants[3].sizeId: Row 4: this size no longer exists.',
      ]),
    );
    expect(variantSets.replaceForProduct).not.toHaveBeenCalled();
  });

  it('rejects a repeated barcode within the set', async () => {
    const issues = await issuesOf(
      useCase.execute({
        productId: 'prod-1',
        variants: [
          { sku: 'A', colorId: 'pink', sizeId: 's', barcode: '123' },
          { sku: 'B', colorId: 'pink', sizeId: 'm', barcode: '123' },
        ],
      }),
    );
    expect(issues).toEqual(['variants[1].barcode: Row 2: the barcode "123" is used by another row.']);
  });

  it("rejects a SKU or barcode another product's variant already has", async () => {
    variantSets.listBySkusOrBarcodes.mockResolvedValue([
      buildVariant({ id: 'other', productId: 'prod-2', sku: 'TAKEN', barcode: '999' }),
    ]);
    const issues = await issuesOf(
      useCase.execute({
        productId: 'prod-1',
        variants: [{ sku: 'TAKEN', colorId: 'pink', sizeId: 's', barcode: '999' }],
      }),
    );
    expect(issues).toEqual([
      'variants[0].sku: Row 1: the SKU "TAKEN" is already used by another product.',
      'variants[0].barcode: Row 1: the barcode "999" is already used by another product.',
    ]);
  });

  it("lets a kept variant take a SKU that is free within this product (a swap, or a removed row's)", async () => {
    variants.listByProduct.mockResolvedValue([
      buildVariant({ id: 'v-1', sku: 'X' }),
      buildVariant({ id: 'v-2', sku: 'Y', sizeId: 'm' }),
    ]);
    variantSets.listBySkusOrBarcodes.mockResolvedValue([
      buildVariant({ id: 'v-1', sku: 'X' }),
      buildVariant({ id: 'v-2', sku: 'Y', sizeId: 'm' }),
    ]);

    await useCase.execute({
      productId: 'prod-1',
      variants: [
        { id: 'v-1', sku: 'Y', colorId: 'pink', sizeId: 's' },
        { id: 'v-2', sku: 'X', colorId: 'pink', sizeId: 'm' },
      ],
    });

    expect(variantSets.replaceForProduct).toHaveBeenCalled();
  });

  it("rejects an id that is not one of this product's variants, or that appears twice", async () => {
    variants.listByProduct.mockResolvedValue([buildVariant({ id: 'v-1' })]);
    const issues = await issuesOf(
      useCase.execute({
        productId: 'prod-1',
        variants: [
          { id: 'foreign', sku: 'A', colorId: 'pink', sizeId: 's' },
          { id: 'v-1', sku: 'B', colorId: 'pink', sizeId: 'm' },
          { id: 'v-1', sku: 'C', colorId: 'navy', sizeId: 'm' },
        ],
      }),
    );
    expect(issues).toEqual([
      'variants[0].id: Row 1: this variant does not belong to this product.',
      'variants[2].id: Row 3: the same variant appears twice.',
    ]);
  });

  it('treats a product sold without color or size as one valid row', async () => {
    await useCase.execute({ productId: 'prod-1', variants: [{ sku: 'ONE-SIZE' }] });
    expect(variantSets.replaceForProduct.mock.calls[0]![2].creates).toEqual([
      expect.objectContaining({ sku: 'ONE-SIZE', colorId: null, sizeId: null }),
    ]);
  });

  it('will not leave an Active product without variants', async () => {
    products.findById.mockResolvedValue(buildProduct({ status: PRODUCT_STATUS.ACTIVE }));
    await expect(useCase.execute({ productId: 'prod-1', variants: [] })).rejects.toThrow(
      LastVariantOfActiveProductError,
    );
  });

  it('allows a Draft product to have no variants', async () => {
    await useCase.execute({ productId: 'prod-1', variants: [] });
    expect(variantSets.replaceForProduct).toHaveBeenCalledWith(
      'store-1',
      'prod-1',
      { deleteIds: [], updates: [], creates: [] },
    );
  });
});
