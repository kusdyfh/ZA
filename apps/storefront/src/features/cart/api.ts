import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch, buildQueryString } from '@/lib/api/client';
import type { CartView } from './types';

const CART_KEY = 'cart';

function fetchCart(cartToken: string): Promise<CartView> {
  return apiFetch<CartView>(
    `/checkout/cart${buildQueryString({ guestToken: cartToken })}`,
    { auth: false },
  );
}

export function useCartQuery(cartToken: string) {
  return useQuery({
    queryKey: [CART_KEY, cartToken],
    queryFn: () => fetchCart(cartToken),
    enabled: Boolean(cartToken),
  });
}

/**
 * Every mutation below returns the thin `CartResponseDto` (no price, no
 * name — ADR 0022 §4), so none of them are used for display: each
 * `onSuccess` just invalidates the priced `GET /checkout/cart` query,
 * which the UI actually renders from.
 */
export function useAddCartItemMutation(cartToken: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: { variantId: string; quantity: number }) =>
      apiFetch('/checkout/cart/items', {
        method: 'POST',
        auth: false,
        body: { guestToken: cartToken, ...values },
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [CART_KEY, cartToken] }),
  });
}

export function useUpdateCartItemMutation(cartToken: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: { variantId: string; quantity: number }) =>
      apiFetch('/checkout/cart/items', {
        method: 'PATCH',
        auth: false,
        body: { guestToken: cartToken, ...values },
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [CART_KEY, cartToken] }),
  });
}

export function useRemoveCartItemMutation(cartToken: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: { variantId: string }) =>
      apiFetch('/checkout/cart/items', {
        method: 'DELETE',
        auth: false,
        body: { guestToken: cartToken, ...values },
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [CART_KEY, cartToken] }),
  });
}

/**
 * Takes one of a variant out of the cart, whatever number of it the cart
 * holds, but never below `keep`. The cart is read first, so a number changed
 * on another tab or in the cart drawer isn't overwritten.
 */
export function useTakeOneFromCartMutation(cartToken: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      variantId,
      keep,
    }: {
      variantId: string;
      keep: number;
    }) => {
      const cart = await fetchCart(cartToken);
      const quantity =
        cart.items.find((item) => item.variantId === variantId)?.quantity ?? 0;
      if (quantity <= keep) return;
      await apiFetch('/checkout/cart/items', {
        auth: false,
        ...(quantity > 1
          ? {
              method: 'PATCH',
              body: {
                guestToken: cartToken,
                variantId,
                quantity: quantity - 1,
              },
            }
          : { method: 'DELETE', body: { guestToken: cartToken, variantId } }),
      });
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [CART_KEY, cartToken] }),
  });
}
