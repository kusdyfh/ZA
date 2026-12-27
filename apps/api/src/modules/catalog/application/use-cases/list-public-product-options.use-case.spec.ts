import { ListPublicProductOptionsUseCase } from './list-public-product-options.use-case';
import { PublicProductOptionsResponseDto } from '../dto/public-product-options-response.dto';
import type { StoreContext } from '../../../../infrastructure/store/store-context.service';
import type { ProductRepository } from '../../domain/repositories/product.repository';
import type { ProductOptions } from '../../domain/repositories/product-options.repository';
import { Product } from '../../domain/entities/product.entity';
import type { ProductProps } from '../../domain/entities/product.entity';
import { Slug } from '../../domain/value-objects/slug.vo';
import { Money } from '../../domain/value-objects/money.vo';
import { SeoMetadata } from '../../domain/value-objects/seo-metadata.vo';
import { PRODUCT_STATUS } from '../../domain/constants/product-status.constants';

function buildProduct(
  id: string,
  overrides: Partial<ProductProps> = {},
): Product {
  return Product.reconstitute({
    id,
    storeId: 'store-1',
    name: id,
    slug: Slug.fromRaw(id),
    sku: id.toUpperCase(),
    shortDescription: null,
    description: null,
    status: PRODUCT_STATUS.ACTIVE,
    price: Money.create(60000, 'IQD'),
    discountPrice: null,
    categoryId: 'cat-1',
    brandId: null,
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: false,
    isGiftBox: false,
    placements: ['TEN_PRODUCTS_SHOWCASE'],
    seo: SeoMetadata.create({}),
    highlights: [],
    richContent: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });
}

function buildOptions(
  productId: string,
  overrides: Partial<ProductOptions> = {},
): ProductOptions {
  return {
    productId,
    variants: [
      {
        id: `${productId}-pink-m`,
        colorId: 'pink',
        sizeId: 'm',
        priceOverride: null,
        inStock: true,
      },
    ],
    colors: [{ id: 'pink', name: 'بيبي بنك', hexCode: '#EECED7' }],
    sizes: [{ id: 'm', label: 'M' }],
    photos: [
      { url: `https://cdn.test/${productId}.png`, colorId: 'pink' },
      { url: `https://cdn.test/${productId}-all.jpg`, colorId: null },
    ],
    colorNotes: [],
    ...overrides,
  };
}

describe('ListPublicProductOptionsUseCase', () => {
  let list: jest.Mock;
  let listByProducts: jest.Mock;
  let useCase: ListPublicProductOptionsUseCase;

  const execute = (limit = 10) =>
    useCase.execute({ placement: 'TEN_PRODUCTS_SHOWCASE', limit });

  beforeEach(() => {
    list = jest.fn();
    listByProducts = jest.fn();
    useCase = new ListPublicProductOptionsUseCase(
      { list } as unknown as ProductRepository,
      { listByProducts },
      {
        getCurrentStoreId: jest.fn().mockResolvedValue('store-1'),
      } as unknown as StoreContext,
    );
  });

  it("lists the section's active products in their order, from one read", async () => {
    list.mockResolvedValue([buildProduct('newest'), buildProduct('older')]);
    listByProducts.mockResolvedValue([
      buildOptions('older'),
      buildOptions('newest'),
    ]);

    const result = await execute();

    expect(list).toHaveBeenCalledWith('store-1', {
      status: PRODUCT_STATUS.ACTIVE,
      placement: 'TEN_PRODUCTS_SHOWCASE',
    });
    expect(listByProducts).toHaveBeenCalledTimes(1);
    expect(listByProducts).toHaveBeenCalledWith('store-1', ['newest', 'older']);
    expect(result.map((item) => item.product.id)).toEqual(['newest', 'older']);
  });

  it("prices each variant as the cart does: its own price, else the product's discount, else its price", async () => {
    const variants = [
      { id: 'own', colorId: null, sizeId: null, priceOverride: 45000 },
      { id: 'plain', colorId: null, sizeId: null, priceOverride: null },
    ].map((variant) => ({
      ...variant,
      inStock: true,
      priceOverride:
        variant.priceOverride === null
          ? null
          : Money.create(variant.priceOverride, 'IQD'),
    }));
    list.mockResolvedValue([
      buildProduct('discounted', { discountPrice: Money.create(50000, 'IQD') }),
      buildProduct('regular'),
    ]);
    listByProducts.mockResolvedValue([
      buildOptions('discounted', { variants }),
      buildOptions('regular', { variants }),
    ]);

    const result = await execute();

    expect(
      result.map((item) =>
        item.variants.map((variant) => variant.price.toNumber()),
      ),
    ).toEqual([
      [45000, 50000],
      [45000, 60000],
    ]);
  });

  it('leaves out a product with nothing to buy and lets the next one take its place', async () => {
    list.mockResolvedValue([
      buildProduct('empty'),
      buildProduct('one'),
      buildProduct('two'),
      buildProduct('three'),
    ]);
    listByProducts.mockResolvedValue([
      buildOptions('empty', { variants: [], colors: [], sizes: [] }),
      buildOptions('one'),
      buildOptions('two'),
      buildOptions('three'),
    ]);

    const result = await execute(2);

    expect(result.map((item) => item.product.id)).toEqual(['one', 'two']);
  });

  it('answers with the shape the storefront reads', async () => {
    list.mockResolvedValue([buildProduct('zayra', { name: 'زايرا / Zayra' })]);
    listByProducts.mockResolvedValue([
      buildOptions('zayra', {
        colors: [
          { id: 'pink', name: 'بيبي بنك', hexCode: '#EECED7' },
          { id: 'maroon', name: 'ماروني', hexCode: '#770808' },
        ],
        colorNotes: [{ colorId: 'maroon', note: 'طلب مسبق' }],
      }),
    ]);

    const [options] = await execute();

    expect(PublicProductOptionsResponseDto.from(options!)).toEqual({
      id: 'zayra',
      name: 'زايرا / Zayra',
      slug: 'zayra',
      currency: 'IQD',
      variants: [
        {
          id: 'zayra-pink-m',
          colorId: 'pink',
          sizeId: 'm',
          price: '60000.00',
          inStock: true,
        },
      ],
      colors: [
        { id: 'pink', name: 'بيبي بنك', hexCode: '#EECED7', note: null },
        { id: 'maroon', name: 'ماروني', hexCode: '#770808', note: 'طلب مسبق' },
      ],
      sizes: [{ id: 'm', label: 'M' }],
      photos: [
        { url: 'https://cdn.test/zayra.png', colorId: 'pink' },
        { url: 'https://cdn.test/zayra-all.jpg', colorId: null },
      ],
    });
  });
});
