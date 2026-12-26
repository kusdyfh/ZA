import { useQuery } from '@tanstack/react-query';
import { apiFetch, buildQueryString, LIVE_DATA } from '@/lib/api/client';
import { toBoxProducts, type BoxProduct, type ProductOptions } from './outfits';

/** The products staff ticked for this section (product → Homepage placement), newest first. */
const PLACEMENT = 'TEN_PRODUCTS_SHOWCASE';
const LIMIT = 10;

/**
 * Read fresh on every server render (`LIVE_DATA`): a product added in the
 * admin hangs on the rail on the next page load. While the page is open its
 * outfits stay as they are, under the visitor's hands.
 */
export function boxProductsQueryOptions() {
  return {
    queryKey: ['box-products'] as const,
    queryFn: async (): Promise<BoxProduct[]> =>
      toBoxProducts(
        await apiFetch<ProductOptions[]>(
          `/catalog/storefront/product-options${buildQueryString({
            placement: PLACEMENT,
            limit: LIMIT,
          })}`,
          { auth: false, ...LIVE_DATA },
        ),
      ),
    staleTime: Infinity,
  };
}

export function useBoxProducts(): BoxProduct[] {
  return useQuery(boxProductsQueryOptions()).data ?? [];
}
