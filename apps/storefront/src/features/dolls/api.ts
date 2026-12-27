import { useQuery } from '@tanstack/react-query';
import {
  normalizeDollSettings,
  type DollProduct,
  type DollSettings,
} from '@za/shared';
import { useCartQuery } from '@/features/cart/api';
import { apiFetch, buildQueryString, LIVE_DATA } from '@/lib/api/client';
import { useCartToken } from '@/lib/cart/use-cart-token';
import { toShownDolls, type ShownDoll } from './dolls';

/** The products staff ticked for the cabinet (product → Homepage placement), newest first. */
const PLACEMENT = 'DOLL_CABINET';
const LIMIT = 20;

/** Read fresh on every server render (`LIVE_DATA`), as are their words and discount below. */
export function dollsQueryOptions() {
  return {
    queryKey: ['dolls'] as const,
    queryFn: async (): Promise<ShownDoll[]> =>
      toShownDolls(
        await apiFetch<DollProduct[]>(
          `/catalog/storefront/product-options${buildQueryString({
            placement: PLACEMENT,
            limit: LIMIT,
          })}`,
          { auth: false, ...LIVE_DATA },
        ),
      ),
  };
}

/** What staff wrote and set on the admin's Dolls page. */
export function dollSettingsQueryOptions() {
  return {
    queryKey: ['doll-settings'] as const,
    queryFn: async (): Promise<DollSettings> => {
      const { settings } = await apiFetch<{ settings: unknown }>(
        '/storefront/dolls/settings',
        { auth: false, ...LIVE_DATA },
      );
      return normalizeDollSettings(settings);
    },
  };
}

/** Null until both have loaded, or while the store has no doll to show: then no part of the store mentions them. */
export function useDolls(): {
  dolls: ShownDoll[];
  settings: DollSettings;
} | null {
  const { data: dolls } = useQuery(dollsQueryOptions());
  const { data: settings } = useQuery(dollSettingsQueryOptions());
  return dolls && dolls.length > 0 && settings ? { dolls, settings } : null;
}

/** Whether a doll put in the cart now would cost less, for a scrub that is there already. */
export function useHasScrubInCart(): boolean {
  const { data: cart } = useCartQuery(useCartToken());
  return (cart?.scrubsWithoutDoll ?? 0) > 0;
}
