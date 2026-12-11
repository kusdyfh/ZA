import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';

/** A product's note for one of its colors, shown to shoppers on the product page when they pick it. */
export interface ProductColorNote {
  colorId: string;
  note: string;
}

/** The server's limit, mirrored in the input. */
export const COLOR_NOTE_MAX_LENGTH = 200;

const QUERY_KEY = 'product-color-notes';

export function useProductColorNotesQuery(productId: string) {
  return useQuery({
    queryKey: [QUERY_KEY, productId],
    queryFn: () =>
      apiFetch<ProductColorNote[]>(
        `/catalog/products/${productId}/color-notes`,
      ),
    enabled: Boolean(productId),
  });
}

/** Replaces all of the product's color notes; colors left out have none. */
export function useSetProductColorNotesMutation(productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (notes: ProductColorNote[]) =>
      apiFetch<{ replaced: true }>(
        `/catalog/products/${productId}/color-notes`,
        { method: 'PUT', body: { notes } },
      ),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY, productId] }),
  });
}
