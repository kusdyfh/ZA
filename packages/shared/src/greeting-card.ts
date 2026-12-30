/**
 * The greeting card that ships in every box, free of charge. It says what the
 * store wrote on it (homepage-texts.ts, section `greetingCard`), unless the
 * customer writes something of her own: her words then take the place of the
 * store's message, and are kept with her order.
 */

/** How much she can write: what is still easy to read on the printed card. */
export const GREETING_CARD_MESSAGE_LIMIT = 120;
/** The most lines her words may be broken into. */
export const GREETING_CARD_MESSAGE_LINES = 6;

/** Control characters, except the line break, and the marks that turn the direction of the text around them. */
const UNPRINTABLE = /(?!\n)\p{Cc}|[\u202A-\u202E\u2066-\u2069]/gu;

/**
 * What she wrote, as it is shown, stored and printed: her line breaks are
 * kept, stray spaces and empty lines are not. Empty means that the card keeps
 * the store's words.
 */
export function cleanGreetingCardMessage(value: unknown): string {
  if (typeof value !== 'string') return '';
  const lines = value
    .replace(/\r\n?|[\u2028\u2029]/g, '\n')
    .replace(/\t/g, ' ')
    .replace(UNPRINTABLE, '')
    .slice(0, GREETING_CARD_MESSAGE_LIMIT)
    // Not half an emoji.
    .replace(/[\uD800-\uDBFF]$/, '')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line !== '');
  return [
    ...lines.slice(0, GREETING_CARD_MESSAGE_LINES - 1),
    // Whatever is left goes on the last line.
    lines.slice(GREETING_CARD_MESSAGE_LINES - 1).join(' '),
  ]
    .filter((line) => line !== '')
    .join('\n');
}
