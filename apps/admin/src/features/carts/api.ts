import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  apiFetch,
  apiFetchPaginated,
  buildQueryString,
} from '@/lib/api/client';
import type { ListParams } from '@/lib/api/list-params';
import type { CustomerListItem } from '@/features/customers/types';

/** Accounts, whom staff can reach, or visitors nobody can name. */
export type CartOwner = 'customers' | 'guests';

export interface CustomerCartItem {
  variantId: string;
  productId: string;
  productName: string;
  colorName: string | null;
  colorHex: string | null;
  sizeLabel: string | null;
  photoUrl: string | null;
  quantity: number;
  unitPrice: number;
}

/** A cart that holds something: put in, not ordered. */
export interface CustomerCart {
  id: string;
  /** Null for a visitor without an account. */
  customer: Pick<
    CustomerListItem,
    'id' | 'firstName' | 'lastName' | 'email' | 'phone' | 'marketingOptIn'
  > | null;
  items: CustomerCartItem[];
  discountTotal: number;
  /** What it costs now, before delivery. */
  total: number;
  currencyCode: string;
  lastActivityAt: string;
}

/** The latest touched first. Read again on coming back to the page: carts change all day. */
export function useCustomerCartsQuery(
  params: ListParams & { owner: CartOwner },
) {
  return useQuery({
    queryKey: ['customer-carts', 'list', params],
    queryFn: () =>
      apiFetchPaginated<CustomerCart>(
        `/customer-carts${buildQueryString(params)}`,
      ),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: true,
  });
}

export function useCustomerCartCountsQuery() {
  return useQuery({
    queryKey: ['customer-carts', 'counts'],
    queryFn: () =>
      apiFetch<Record<CartOwner, number>>('/customer-carts/counts'),
    refetchOnWindowFocus: true,
  });
}
