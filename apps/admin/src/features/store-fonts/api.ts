import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { normalizeStoreFonts, type StoreFonts } from '@za/shared';
import { apiFetch } from '@/lib/api/client';

export interface StoreFontsResponse {
  /** The Arabic font of every role, the recommended one wherever nothing was saved. */
  fonts: StoreFonts;
  /** Null while the recommended fonts are in use (never saved). */
  updatedAt: string | null;
}

const KEY = ['store-fonts'];

/** Fills in any role the API didn't send (an API older than this dashboard). */
function complete(response: {
  fonts: unknown;
  updatedAt: string | null;
}): StoreFontsResponse {
  return {
    fonts: normalizeStoreFonts(response.fonts),
    updatedAt: response.updatedAt,
  };
}

export function useStoreFontsQuery() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () =>
      complete(await apiFetch<StoreFontsResponse>('/cms/store-fonts')),
  });
}

export function useUpdateStoreFontsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (fonts: StoreFonts) =>
      complete(
        await apiFetch<StoreFontsResponse>('/cms/store-fonts', {
          method: 'PUT',
          body: { fonts },
        }),
      ),
    onSuccess: (saved) => queryClient.setQueryData(KEY, saved),
  });
}
