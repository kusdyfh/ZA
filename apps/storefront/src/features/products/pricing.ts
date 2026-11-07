import type { Product } from './types';

export interface ProductPricing {
  /** What the shopper pays. */
  price: number;
  /** The struck-through price shown beside a real discount, otherwise null. */
  compareAtPrice: number | null;
}

/**
 * A discount only counts when it is a real price below the base price. A
 * discount of 0 (what an emptied admin field used to save) is "no discount",
 * never "free": showing it would price the product at nothing.
 */
export function getProductPricing(
  product: Pick<Product, 'price' | 'discountPrice'>,
): ProductPricing {
  const price = Number(product.price);
  const discount =
    product.discountPrice === null ? NaN : Number(product.discountPrice);
  const hasDiscount =
    Number.isFinite(discount) && discount > 0 && discount < price;
  return hasDiscount
    ? { price: discount, compareAtPrice: price }
    : { price, compareAtPrice: null };
}
