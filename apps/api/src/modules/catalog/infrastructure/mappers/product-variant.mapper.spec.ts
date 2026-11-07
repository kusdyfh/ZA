import { Prisma, type ProductVariant as VariantRecord } from '@prisma/client';
import { ProductVariantMapper } from './product-variant.mapper';

function buildRecord(priceOverride: string | null): VariantRecord {
  return {
    id: 'variant-1',
    storeId: 'store-1',
    productId: 'prod-1',
    sku: 'ZAYRA-XS',
    barcode: null,
    colorId: null,
    sizeId: null,
    priceOverride:
      priceOverride === null ? null : new Prisma.Decimal(priceOverride),
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
  };
}

describe('ProductVariantMapper.toDomain', () => {
  it('keeps a real price override', () => {
    expect(
      ProductVariantMapper.toDomain(
        buildRecord('55000.00'),
        'IQD',
      ).priceOverride?.toNumber(),
    ).toBe(55000);
  });

  it('has no override when none is stored', () => {
    expect(
      ProductVariantMapper.toDomain(buildRecord(null), 'IQD').priceOverride,
    ).toBeNull();
  });

  it('treats a stored zero override as no override, so the variant is never priced at nothing', () => {
    expect(
      ProductVariantMapper.toDomain(buildRecord('0.00'), 'IQD').priceOverride,
    ).toBeNull();
  });
});
