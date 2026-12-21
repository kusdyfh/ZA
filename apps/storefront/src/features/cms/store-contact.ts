import { normalizeStoreContact, type StoreContact } from '@za/shared';
import { apiFetch } from '@/lib/api/client';

/** How long a page may keep using the contacts it last read. */
const REFRESH_SECONDS = 60;
/** How long a page waits for the API before it goes without them. */
const TIMEOUT_MS = 3000;

/** No email, phone, WhatsApp, address or social link: nothing to show. */
export const NO_STORE_CONTACT: Readonly<StoreContact> = Object.freeze({
  email: '',
  phone: '',
  whatsapp: '',
  address: '',
  socials: [],
});

/**
 * How customers reach the store, set on the admin's Contact & social page.
 * The root layout reads them for every page, on the server, kept for a
 * minute like the store's fonts (so the static pages stay static). If the
 * API is slow or down the page goes without them: nothing is shown rather
 * than details the store may have changed.
 */
export async function getStoreContact(): Promise<StoreContact> {
  try {
    const result = await apiFetch<{ contact: unknown }>(
      '/storefront/cms/store-contact',
      {
        auth: false,
        cache: 'force-cache',
        next: { revalidate: REFRESH_SECONDS },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    return normalizeStoreContact(result.contact);
  } catch {
    return { ...NO_STORE_CONTACT, socials: [] };
  }
}
