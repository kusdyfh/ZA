import type { ProductVariant } from '../entities/product-variant.entity';
import type { Money } from '../value-objects/money.vo';

export const PRODUCT_VARIANT_SET_REPOSITORY = Symbol('PRODUCT_VARIANT_SET_REPOSITORY');

export interface VariantSetRow {
  sku: string;
  barcode: string | null;
  colorId: string | null;
  sizeId: string | null;
  priceOverride: Money | null;
}

/** What replacing a product's variant set changes: kept rows are updated in place, so their stock and history stay attached. */
export interface VariantSetChange {
  deleteIds: string[];
  updates: Array<VariantSetRow & { id: string }>;
  creates: VariantSetRow[];
}

/**
 * Whole-set operations on a product's variants, for the admin product
 * builder (SyncProductVariantsUseCase). Kept apart from
 * ProductVariantRepository so the single-variant use-cases and their
 * test doubles are unaffected.
 */
export interface ProductVariantSetRepository {
  /** Variants anywhere in the store holding any of these SKUs or barcodes. */
  listBySkusOrBarcodes(storeId: string, skus: string[], barcodes: string[]): Promise<ProductVariant[]>;
  /** Applies the whole change in one transaction and returns the product's resulting variants. */
  replaceForProduct(storeId: string, productId: string, change: VariantSetChange): Promise<ProductVariant[]>;
}
