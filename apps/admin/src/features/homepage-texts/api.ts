import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { normalizeHomepageTexts, type HomepageTexts } from '@za/shared';
import { apiFetch } from '@/lib/api/client';

export interface HomepageTextsResponse {
  /** Every field, with its original text wherever nothing was saved. */
  texts: HomepageTexts;
  /** Null while the original texts are in use (never saved). */
  updatedAt: string | null;
}

const KEY = ['homepage-texts'];

/** Fills in any field the API didn't send (an API older than this dashboard). */
function complete(response: {
  texts: unknown;
  updatedAt: string | null;
}): HomepageTextsResponse {
  return {
    texts: normalizeHomepageTexts(response.texts),
    updatedAt: response.updatedAt,
  };
}

export function useHomepageTextsQuery() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () =>
      complete(await apiFetch<HomepageTextsResponse>('/cms/homepage-texts')),
  });
}

export function useUpdateHomepageTextsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (texts: HomepageTexts) =>
      complete(
        await apiFetch<HomepageTextsResponse>('/cms/homepage-texts', {
          method: 'PUT',
          body: { texts },
        }),
      ),
    onSuccess: (saved) => queryClient.setQueryData(KEY, saved),
  });
}
