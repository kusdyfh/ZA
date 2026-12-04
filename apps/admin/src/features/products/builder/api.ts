import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';
import type { ProductVariant } from '../variants-api';
import type { toVariantSyncPayload } from './model';

export interface StockLevel {
  variantId: string;
  quantity: number;
  available: number;
  lowStockThreshold: number | null;
  isLowStock: boolean;
}

const VARIANTS_KEY = 'product-variants';
const STOCK_LEVELS_KEY = 'stock-levels';

/** Replaces the product's whole variant set in one all-or-nothing call; problems come back per row in `error.details`. */
export function useSyncVariantsMutation(productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variants: ReturnType<typeof toVariantSyncPayload>) =>
      apiFetch<ProductVariant[]>(`/catalog/product-variants/by-product/${productId}`, {
        method: 'PUT',
        body: { variants },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [VARIANTS_KEY, productId] }),
  });
}

/** Default-warehouse stock for every given variant, in one request. */
export function useStockLevelsQuery(variantIds: string[]) {
  const ids = [...variantIds].sort();
  return useQuery({
    queryKey: [STOCK_LEVELS_KEY, ids],
    queryFn: () =>
      apiFetch<StockLevel[]>('/inventory/stock/levels/query', {
        method: 'POST',
        body: { variantIds: ids },
      }),
    enabled: ids.length > 0,
  });
}

/** Sets on-hand counts; the server records the receipts / stocktake corrections. */
export function useSetStockLevelsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (items: Array<{ variantId: string; quantity: number }>) =>
      apiFetch<StockLevel[]>('/inventory/stock/levels', { method: 'PUT', body: { items } }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: [STOCK_LEVELS_KEY] }),
        queryClient.invalidateQueries({ queryKey: ['stock'] }),
      ]),
  });
}
