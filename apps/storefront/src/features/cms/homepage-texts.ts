import { useQuery } from '@tanstack/react-query';
import {
  DEFAULT_HOMEPAGE_TEXTS,
  normalizeHomepageTexts,
  type HomepageTexts,
} from '@za/shared';
import { apiFetch, LIVE_DATA } from '@/lib/api/client';

/**
 * The homepage's section texts, edited from the admin's Homepage texts page.
 * Read fresh on every server render (`LIVE_DATA`), so a saved change shows
 * on the next page load; normalized here too, so a field this storefront
 * knows but the API doesn't yet still has its default.
 */
export function homepageTextsQueryOptions() {
  return {
    queryKey: ['homepage-texts'] as const,
    queryFn: async (): Promise<HomepageTexts> => {
      const result = await apiFetch<{ texts: unknown }>(
        '/storefront/cms/homepage-texts',
        { auth: false, ...LIVE_DATA },
      );
      return normalizeHomepageTexts(result.texts);
    },
  };
}

/** The homepage's texts: the defaults until they load, or if they can't. */
export function useHomepageTexts(): Readonly<HomepageTexts> {
  const { data } = useQuery(homepageTextsQueryOptions());
  return data ?? DEFAULT_HOMEPAGE_TEXTS;
}
