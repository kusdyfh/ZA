import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { normalizeBrandStory, type BrandStory } from '@za/shared';
import { apiFetch } from '@/lib/api/client';

export interface BrandStoryResponse {
  /** The whole story: the example story until one is saved. */
  story: BrandStory;
  /** Null while the example story is in use (never saved). */
  updatedAt: string | null;
}

const KEY = ['brand-story'];

/** Fills in anything the API didn't send (an API older than this dashboard). */
function complete(response: {
  story: unknown;
  updatedAt: string | null;
}): BrandStoryResponse {
  return {
    story: normalizeBrandStory(response.story),
    updatedAt: response.updatedAt,
  };
}

export function useBrandStoryQuery() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () =>
      complete(await apiFetch<BrandStoryResponse>('/cms/brand-story')),
  });
}

export function useUpdateBrandStoryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (story: BrandStory) =>
      complete(
        await apiFetch<BrandStoryResponse>('/cms/brand-story', {
          method: 'PUT',
          body: { story },
        }),
      ),
    onSuccess: (saved) => queryClient.setQueryData(KEY, saved),
  });
}
