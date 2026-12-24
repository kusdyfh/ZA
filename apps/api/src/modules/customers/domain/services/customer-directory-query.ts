/**
 * How the staff's customer list reads its `?search=` and `?sort=`.
 *
 * A search is read the way staff mean it:
 * - a phone number, written any usual way (0770 123 4567, +964 770…,
 *   00964 770…, 770-123-4567), finds the accounts whose number contains
 *   those digits;
 * - anything else finds the accounts whose name or email contains every
 *   word ("sara ali" finds Sara Ali), or whose id is exactly what was typed.
 */
export interface CustomerDirectoryFilter {
  /** The query as typed, trimmed: matched against the id and the email. */
  text: string;
  /** Each must appear in the first name, the last name or the email. */
  words: string[];
  /** Digits that must appear in the phone number (stored as +964…). */
  phoneDigits: string | null;
}

export const CUSTOMER_DIRECTORY_SORT_FIELDS = [
  'createdAt',
  'name',
  'email',
  'orderCount',
] as const;
export type CustomerDirectorySortField =
  (typeof CUSTOMER_DIRECTORY_SORT_FIELDS)[number];

export interface CustomerDirectorySort {
  field: CustomerDirectorySortField;
  direction: 'asc' | 'desc';
}

/** Newest accounts first. */
export const DEFAULT_CUSTOMER_DIRECTORY_SORT: Readonly<CustomerDirectorySort> =
  Object.freeze({ field: 'createdAt', direction: 'desc' });

const MAX_SEARCH_LENGTH = 100;
const MAX_SEARCH_WORDS = 5;
/** Digits, with the spaces, dashes, dots and brackets people write numbers with. */
const PHONE_LIKE = /^\+?[\d\s().-]+$/;

export function readCustomerSearch(
  search: string | undefined,
): CustomerDirectoryFilter | null {
  const text = (search ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, MAX_SEARCH_LENGTH)
    .trim();
  if (!text) return null;

  if (PHONE_LIKE.test(text)) {
    const digits = text.replace(/\D/g, '');
    // 00964… and 0770… are how numbers are written at home for +964….
    const significant = digits.startsWith('00')
      ? digits.slice(2)
      : digits.startsWith('0')
        ? digits.slice(1)
        : digits;
    return { text, words: [], phoneDigits: significant || null };
  }

  return {
    text,
    words: text.split(' ').slice(0, MAX_SEARCH_WORDS),
    phoneDigits: null,
  };
}

function isSortField(value: string): value is CustomerDirectorySortField {
  return (CUSTOMER_DIRECTORY_SORT_FIELDS as readonly string[]).includes(value);
}

/** `field:direction` (only the first, if several are sent); anything else sorts newest first. */
export function readCustomerSort(
  sort: string | undefined,
): CustomerDirectorySort {
  const [field = '', direction = ''] = (sort ?? '')
    .split(',')[0]!
    .split(':')
    .map((part) => part.trim());
  if (!isSortField(field)) return { ...DEFAULT_CUSTOMER_DIRECTORY_SORT };
  return { field, direction: direction === 'desc' ? 'desc' : 'asc' };
}
