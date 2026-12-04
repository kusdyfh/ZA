import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';
import { useCustomerAuth } from '@/lib/auth/auth-context';
import type {
  CheckoutSettings,
  Order,
  PhoneVerificationConfirmResult,
  PhoneVerificationRequestResult,
  PlaceOrderInput,
} from './types';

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
  });
}

/** What the checkout needs to ask for (e.g. whether the WhatsApp code step is on). */
export function useCheckoutSettingsQuery() {
  return useQuery({
    queryKey: ['checkout-settings'],
    queryFn: () => apiFetch<CheckoutSettings>('/checkout/settings', { auth: false }),
    staleTime: 5 * 60_000,
  });
}

/** Sends (or resends) the WhatsApp verification code — phone is required and verified before `usePlaceOrderMutation` will succeed. */
export function useRequestPhoneVerificationMutation() {
  return useMutation({
    mutationFn: (phone: string) =>
      apiFetch<PhoneVerificationRequestResult>(
        '/checkout/phone-verification/request',
        {
          method: 'POST',
          auth: false,
          body: { phone },
        },
      ),
  });
}

export function useConfirmPhoneVerificationMutation() {
  return useMutation({
    mutationFn: (values: { phone: string; code: string }) =>
      apiFetch<PhoneVerificationConfirmResult>(
        '/checkout/phone-verification/confirm',
        {
          method: 'POST',
          auth: false,
          body: values,
        },
      ),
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

export function useCustomerOrdersQuery() {
  const { isAuthenticated } = useCustomerAuth();
  return useQuery({
    queryKey: [ORDERS_KEY],
    queryFn: () => apiFetch<Order[]>('/customers/me/orders'),
    enabled: isAuthenticated,
  });
}

/**
 * No single-order-by-id endpoint for customers exists — only the full
 * list (`GET /customers/me/orders`, ADR 0018 §5). Order Tracking's
 * detail view finds the order in that same list rather than fabricating
 * a lookup the API doesn't offer.
 */
export function useCustomerOrderQuery(orderId: string) {
  const ordersQuery = useCustomerOrdersQuery();
  return {
    ...ordersQuery,
    data: ordersQuery.data?.find((order) => order.id === orderId),
  };
}
