import { useQuery } from '@tanstack/react-query';
import { normalizeBrandStory, type BrandStory } from '@za/shared';
import { apiFetch, LIVE_DATA } from '@/lib/api/client';

/**
 * The brand story the homepage book tells, written on the admin's Brand
 * story page. Read fresh on every server render (`LIVE_DATA`), like the
 * homepage texts, so a saved change shows on the next page load.
 */
export function brandStoryQueryOptions() {
  return {
    queryKey: ['brand-story'] as const,
    queryFn: async (): Promise<BrandStory> => {
      const result = await apiFetch<{ story: unknown }>(
        '/storefront/cms/brand-story',
        { auth: false, ...LIVE_DATA },
      );
      return normalizeBrandStory(result.story);
    },
  };
}

/**
 * The store's story once it has loaded. Until then (or if it can't load)
 * there is none: the homepage leaves the book out rather than show a story
 * the store may have rewritten or switched off.
 */
export function useBrandStory(): Readonly<BrandStory> | undefined {
  return useQuery(brandStoryQueryOptions()).data;
}
