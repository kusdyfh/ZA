import { z } from 'zod';

/**
 * An optional money field (a discount price, a variant price override).
 *
 * `z.coerce.number()` turns an emptied number input ("") into 0, and 0 is a
 * real price: a "discount" of 0 made a product free on the storefront. Here an
 * empty or blank input means "no value" (undefined, which the API reads as
 * "none"), and anything entered must be greater than zero.
 */
export const optionalAmount = z.preprocess(
  (value) => {
    if (value === null || value === undefined) return undefined;
    if (typeof value === 'string' && value.trim() === '') return undefined;
    if (typeof value === 'number' && Number.isNaN(value)) return undefined;
    return value;
  },
  z.coerce
    .number({ invalid_type_error: 'Enter a number' })
    .positive('Must be greater than zero, or leave it empty for none')
    .optional(),
);

/** The form value for a price the API returns as a decimal string ("0.00" is not a value). */
export function amountToFormValue(amount: string | number | null | undefined): number | undefined {
  if (amount === null || amount === undefined) return undefined;
  const value = Number(amount);
  return Number.isFinite(value) && value > 0 ? value : undefined;
}
