import type { Money } from '../value-objects/money.vo';

export const PRODUCT_OPTIONS_REPOSITORY = Symbol('PRODUCT_OPTIONS_REPOSITORY');

/** What a shopper chooses from to pick one piece of a product. */
export interface ProductOptions {
  productId: string;
  /** Oldest first, as the product page lists them. */
  variants: Array<{
    id: string;
    colorId: string | null;
    sizeId: string | null;
    priceOverride: Money | null;
    /** Whether one can be bought now: in the default warehouse and not held for another order. */
    inStock: boolean;
  }>;
  /** The colors those variants come in, each once. */
  colors: Array<{ id: string; name: string; hexCode: string }>;
  /** The sizes those variants come in, in the order staff gave them; those they gave none, as the variants come. */
  sizes: Array<{ id: string; label: string }>;
  /** Pictures only (no videos), in the order staff gave them; `colorId` null = shows every color. */
  photos: Array<{ url: string; colorId: string | null }>;
  colorNotes: Array<{ colorId: string; note: string }>;
}

/**
 * Reads the options of many products at once, for a place that lets shoppers
 * pick pieces of several products side by side. The per-aggregate
 * repositories read one product at a time, which would cost ten times the
 * queries on every homepage visit.
 */
export interface ProductOptionsRepository {
  listByProducts(
    storeId: string,
    productIds: string[],
  ): Promise<ProductOptions[]>;
}
