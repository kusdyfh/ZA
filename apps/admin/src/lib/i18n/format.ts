import type { Locale } from './config';

/**
 * Iraqi Arabic (so months read as كانون الثاني, شباط, …) with Western
 * digits, which staff read alongside order numbers, SKUs and phone
 * numbers that are always written in them.
 */
const INTL_LOCALE: Record<Locale, string> = {
  ar: 'ar-IQ-u-nu-latn',
  en: 'en-GB',
};

export interface Formatters {
  /** "8 كانون الأول 2026" / "8 Dec 2026" */
  date: (value: string | Date) => string;
  /** "8 كانون الأول 2026، 3:45 م" / "8 Dec 2026, 15:45" */
  dateTime: (value: string | Date) => string;
  /** Grouped digits: "25,000". */
  number: (value: number | string) => string;
  /** "25,000 د.ع." / "IQD 25000" */
  money: (amount: number | string, currency: string) => string;
}

export function createFormatters(locale: Locale): Formatters {
  const intlLocale = INTL_LOCALE[locale];
  const dateFormat = new Intl.DateTimeFormat(intlLocale, {
    day: 'numeric',
    month: locale === 'ar' ? 'long' : 'short',
    year: 'numeric',
  });
  const dateTimeFormat = new Intl.DateTimeFormat(intlLocale, {
    day: 'numeric',
    month: locale === 'ar' ? 'long' : 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
  const numberFormat = new Intl.NumberFormat(intlLocale);
  const toDate = (value: string | Date) =>
    typeof value === 'string' ? new Date(value) : value;

  return {
    date: (value) => dateFormat.format(toDate(value)),
    dateTime: (value) => dateTimeFormat.format(toDate(value)),
    number: (value) => numberFormat.format(Number(value)),
    money: (amount, currency) => {
      // English keeps the dashboard's long-standing "IQD 25000" look.
      if (locale === 'en') return `${currency} ${amount}`;
      const value = Number(amount);
      if (Number.isNaN(value)) return `${amount} ${currency}`;
      return new Intl.NumberFormat(intlLocale, {
        style: 'currency',
        currency,
        maximumFractionDigits: currency === 'IQD' ? 0 : 2,
      }).format(value);
    },
  };
}
