import type { ProductVariant as ProductVariantRecord } from '@prisma/client';
import { ProductVariant } from '../../domain/entities/product-variant.entity';
import { Money } from '../../domain/value-objects/money.vo';

export class ProductVariantMapper {
  /**
   * `currencyCode` isn't stored on the variant itself — a price override
   * is always in the owning product's currency, so the repository joins
   * to fetch it rather than duplicating the column.
   */
  static toDomain(
    this: void,
    record: ProductVariantRecord,
    currencyCode: string,
  ): ProductVariant {
    return ProductVariant.reconstitute({
      id: record.id,
      storeId: record.storeId,
      productId: record.productId,
      sku: record.sku,
      barcode: record.barcode,
      colorId: record.colorId,
      sizeId: record.sizeId,
      priceOverride: ProductVariantMapper.toPriceOverride(
        record.priceOverride,
        currencyCode,
      ),
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }

  /** A stored 0 is not an override (older rows may hold one): it would price the variant at nothing. */
  static toPriceOverride(
    this: void,
    priceOverride: ProductVariantRecord['priceOverride'],
    currencyCode: string,
  ): Money | null {
    return priceOverride?.gt(0)
      ? Money.create(priceOverride.toString(), currencyCode)
      : null;
  }
}
