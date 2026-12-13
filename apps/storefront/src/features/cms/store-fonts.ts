import {
  DEFAULT_STORE_FONTS,
  normalizeStoreFonts,
  type StoreFonts,
} from '@za/shared';
import { apiFetch } from '@/lib/api/client';

/** How long a page may keep using the fonts it last read. */
const REFRESH_SECONDS = 60;
/** How long a page waits for the API before it settles for the defaults. */
const TIMEOUT_MS = 3000;

/**
 * The store's Arabic fonts, chosen on the admin's Store fonts page. The root
 * layout reads them for every page, on the server. They are kept for a
 * minute rather than read on every request, so the static pages (About, FAQ…)
 * stay static: a saved choice reaches the store within a minute or two. If
 * the API is slow or down, pages use the default fonts instead of waiting.
 */
export async function getStoreFonts(): Promise<StoreFonts> {
  try {
    const result = await apiFetch<{ fonts: unknown }>(
      '/storefront/cms/store-fonts',
      {
        auth: false,
        cache: 'force-cache',
        next: { revalidate: REFRESH_SECONDS },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    return normalizeStoreFonts(result.fonts);
  } catch {
    return { ...DEFAULT_STORE_FONTS };
  }
}
