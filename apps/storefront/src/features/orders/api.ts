import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';
import { useCustomerAuth } from '@/lib/auth/auth-context';
import type { Order, PlaceOrderInput } from './types';

const ORDERS_KEY = 'orders';
const CONFIRMATION_KEY = 'order-confirmation';

/**
 * Places the order from the signed-in customer's own cart — orders always
 * belong to an account (there is no guest checkout). The order is cached
 * under a dedicated key so the confirmation page can show it straight
 * away, and the cart, saved addresses and account are refreshed: the
 * delivery address (and, if chosen, the phone) was saved to the account.
 */
export function usePlaceOrderMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: PlaceOrderInput) =>
      apiFetch<Order>('/customers/me/orders', { method: 'POST', body: values }),
    onSuccess: (order) => {
      queryClient.setQueryData([CONFIRMATION_KEY, order.id], order);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ['cart'] }),
        queryClient.invalidateQueries({ queryKey: ['addresses'] }),
        queryClient.invalidateQueries({ queryKey: [ORDERS_KEY] }),
      ]);
    },
    // A refused order often means the cart changed underneath the page (an
    // item removed, or its product's colors and sizes rebuilt in the admin):
    // reload it so checkout shows the cart as it really is.
    onError: () => queryClient.invalidateQueries({ queryKey: ['cart'] }),
  });
}

/** Reads the order this session just placed, from cache only — never refetched (see usePlaceOrderMutation). */
export function useOrderConfirmationQuery(orderId: string) {
  return useQuery<Order | undefined>({
    queryKey: [CONFIRMATION_KEY, orderId],
    queryFn: () => Promise.resolve(undefined),
    enabled: false,
    initialData: undefined,
  });
}

/** How often an open orders page re-checks for a status the store changed. */
export const ORDER_STATUS_REFRESH_MS = 60_000;

interface CustomerOrdersQueryOptions {
  /**
   * Keep the orders current while the page is open: re-check every
   * minute (paused while the tab is hidden) and on returning to the tab,
   * so a status changed in the admin shows up without a reload.
   */
  live?: boolean;
}

export function useCustomerOrdersQuery({
  live = false,
}: CustomerOrdersQueryOptions = {}) {
  const { isAuthenticated } = useCustomerAuth();
  return useQuery({
    queryKey: [ORDERS_KEY],
    queryFn: () => apiFetch<Order[]>('/customers/me/orders'),
    enabled: isAuthenticated,
    ...(live && {
      refetchInterval: ORDER_STATUS_REFRESH_MS,
      refetchOnWindowFocus: true,
    }),
  });
}

/**
 * No single-order-by-id endpoint for customers exists — only the full
 * list (`GET /customers/me/orders`, ADR 0018 §5). Order Tracking's
 * detail view finds the order in that same list rather than fabricating
 * a lookup the API doesn't offer.
 */
export function useCustomerOrderQuery(
  orderId: string,
  options?: CustomerOrdersQueryOptions,
) {
  const ordersQuery = useCustomerOrdersQuery(options);
  return {
    ...ordersQuery,
    data: ordersQuery.data?.find((order) => order.id === orderId),
  };
}
