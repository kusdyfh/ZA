import type { Locale } from './config';

export type MessageSet<T> = Record<Locale, T>;

/**
 * Pairs a feature's English copy with its Arabic translation. The Arabic
 * set is checked against the English shape, so a missing or misnamed key
 * is a type error rather than a blank label in production. Messages that
 * take values are functions: `itemCount: (count: number) => string`.
 */
export function defineMessages<T>(en: T, ar: NoInfer<T>): MessageSet<T> {
  return { en, ar };
}

export interface ArabicPluralForms {
  /** 0 — falls back to `other` when omitted. */
  zero?: string;
  one: string;
  two: string;
  /** 3–10 */
  few: string;
  /** 11–99 */
  many: string;
  /** 100, 101, … */
  other: string;
}

const arabicPlurals = new Intl.PluralRules('ar');

/**
 * Picks the Arabic form for a count, per Arabic's six plural categories.
 * `{count}` in the chosen form is replaced with the number.
 */
export function arabicPlural(count: number, forms: ArabicPluralForms): string {
  const category = arabicPlurals.select(count);
  const form =
    (category === 'zero' ? forms.zero : forms[category]) ?? forms.other;
  return form.replace('{count}', String(count));
}

/**
 * A lookup of codes to labels (statuses, role keys, governorates). Typed as
 * an open record so a language may label more codes than another — Arabic
 * names every governorate, English shows them as stored.
 */
export function labelMap(
  labels: Record<string, string>,
): Record<string, string> {
  return labels;
}

/** "1 item" / "2 items" for the English copy. */
export function englishPlural(
  count: number,
  one: string,
  other: string,
): string {
  return `${count} ${count === 1 ? one : other}`;
}
