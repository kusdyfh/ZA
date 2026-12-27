/**
 * A whole number as staff type it: in either kind of digits, with or without
 * its thousands apart («٥٬٠٠٠», "5,000"). NaN for anything else.
 */
export function parseWholeNumber(text: string): number {
  const digits = text
    .trim()
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 0xf));
  return /^(\d+|\d{1,3}([,٬]\d{3})+)$/.test(digits)
    ? Number(digits.replace(/[,٬]/g, ''))
    : NaN;
}
