import type { JsonLdData } from '@/lib/seo';

const LINE_SEPARATOR = String.fromCharCode(0x2028);
const PARAGRAPH_SEPARATOR = String.fromCharCode(0x2029);
const UNSAFE_IN_SCRIPT = new RegExp(
  `[<>&${LINE_SEPARATOR}${PARAGRAPH_SEPARATOR}]`,
  'g',
);

/** The JSON/JavaScript escape for one character, e.g. "<" → backslash-u003c. */
function unicodeEscape(character: string): string {
  return `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`;
}

/**
 * JSON for inside a <script> tag: `<`, `>` and `&` become unicode escapes
 * (still the same JSON), so a product name or FAQ answer containing
 * "</script><script>…" can't close the tag and run as code. The line and
 * paragraph separators are escaped too, for older JavaScript parsers.
 */
export function serializeJsonLd(data: JsonLdData): string {
  return JSON.stringify(data).replace(UNSAFE_IN_SCRIPT, unicodeEscape);
}

/** Renders a `schema.org` JSON-LD block (ADR 0022 §7) — Product/BreadcrumbList/FAQPage, wherever the data is actually available. */
export function JsonLd({ data }: { data: JsonLdData }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
