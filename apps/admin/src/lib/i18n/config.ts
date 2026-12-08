/** The admin speaks Arabic by default; staff can switch to English. */
export const LOCALES = ['ar', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'ar';

/**
 * Where each person's choice is kept. A cookie (not localStorage) so the
 * server renders the right language and direction on the very first
 * paint, with no flash of the other one.
 */
export const LOCALE_COOKIE = 'za-admin-locale';

export function isLocale(value: unknown): value is Locale {
  return (
    typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
  );
}

export function directionOf(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}
