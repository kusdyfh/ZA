import type { ProductPlacementValue } from '../../../catalog/domain/constants/product-placement.constants';
import type { CustomerDirectoryFilter } from '../services/customer-directory-query';

export const CUSTOMER_CART_REPOSITORY = Symbol('CUSTOMER_CART_REPOSITORY');

/** Whose carts: people signed in to an account, or visitors nobody can name. */
export const CART_OWNERS = ['customers', 'guests'] as const;
export type CartOwner = (typeof CART_OWNERS)[number];

export interface CartCustomer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  marketingOptIn: boolean;
}

export interface CustomerCartItem {
  variantId: string;
  productId: string;
  productName: string;
  placements: ProductPlacementValue[];
  colorName: string | null;
  colorHex: string | null;
  sizeLabel: string | null;
  photoUrl: string | null;
  quantity: number;
  /** What one costs now, before any discount for buying a doll with a scrub. */
  unitPrice: number;
  currencyCode: string;
}

/** A cart with something in it. Its token is a key to it, so it never leaves here. */
export interface CustomerCart {
  id: string;
  /** Null for a visitor without an account. */
  customer: CartCustomer | null;
  /** In the order they were put in. */
  items: CustomerCartItem[];
  /** When something in it was last put in or its number changed. */
  lastActivityAt: Date;
}

export interface CustomerCartQuery {
  storeId: string;
  owner: CartOwner;
  /** Matches the account, so it finds nothing among visitors. Null lists all. */
  filter: CustomerDirectoryFilter | null;
  skip: number;
  take: number;
}

export type CustomerCartCounts = Record<CartOwner, number>;

/** The store's carts that hold something, for staff; the latest touched come first. */
export interface CustomerCartRepository {
  list(query: CustomerCartQuery): Promise<{
    carts: CustomerCart[];
    total: number;
  }>;
  counts(storeId: string): Promise<CustomerCartCounts>;
}
