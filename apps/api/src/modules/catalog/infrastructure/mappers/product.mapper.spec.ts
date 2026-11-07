import { Prisma, type Product as ProductRecord } from '@prisma/client';
import { ProductMapper } from './product.mapper';

function buildRecord(discountPrice: string | null): ProductRecord {
  return {
    id: 'prod-1',
    storeId: 'store-1',
    name: 'Zayra Scrub',
    slug: 'zayra-scrub',
    sku: 'ZAYRA',
    shortDescription: null,
    description: null,
    status: 'ACTIVE',
    price: new Prisma.Decimal('60000'),
    discountPrice:
      discountPrice === null ? null : new Prisma.Decimal(discountPrice),
    currencyCode: 'IQD',
    categoryId: 'cat-1',
    brandId: null,
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: false,
    isGiftBox: false,
    metaTitle: null,
    metaDescription: null,
    ogImageUrl: null,
    highlights: [],
    richContent: null,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
  } as unknown as ProductRecord;
}

describe('ProductMapper.toDomain', () => {
  it('keeps a real discount price', () => {
    const product = ProductMapper.toDomain(buildRecord('45000.00'));
    expect(product.discountPrice?.toNumber()).toBe(45000);
  });

  it('has no discount when none is stored', () => {
    expect(ProductMapper.toDomain(buildRecord(null)).discountPrice).toBeNull();
  });

  it('treats a stored zero discount as no discount, so the product is never priced at nothing', () => {
    expect(
      ProductMapper.toDomain(buildRecord('0.00')).discountPrice,
    ).toBeNull();
  });
});
