export interface CartLineItem {
  variantId: string;
  productName: string;
  sku: string;
  /**
   * What tells two lines of one product apart; null when the variant has
   * none. Missing while the API is older than the site: they are deployed one
   * after the other.
   */
  colorName?: string | null;
  colorHex?: string | null;
  sizeLabel?: string | null;
  unitPrice: number;
  quantity: number;
  /** Before any discount. */
  lineTotal: number;
  /** What comes off the line, such as for a doll bought with a scrub. Absent from an API older than that. */
  discount?: number;
}

/** The priced, named shape only `GET /checkout/cart` returns (ADR 0022 §4). */
export interface CartView {
  guestToken: string;
  currencyCode: string;
  items: CartLineItem[];
  subtotal: number;
  /** All of the lines' discounts together. Absent, like `total`, from an API older than the discounts. */
  discountTotal?: number;
  total?: number;
  /** As many more dolls would cost less, for the scrubs already in the cart. */
  scrubsWithoutDoll?: number;
}

/** What the items cost, before delivery. */
export function cartTotal(cart: Pick<CartView, 'subtotal' | 'total'>): number {
  return cart.total ?? cart.subtotal;
}
