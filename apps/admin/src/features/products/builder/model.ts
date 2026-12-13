import {
  clampPhotoFraming,
  defaultPhotoAlt,
  DEFAULT_PHOTO_FRAMING,
  isGeneratedName,
  normalizePhotoFraming,
} from '@za/shared';
import type { ProductColorNote } from '../color-notes-api';
import type { ProductMediaEntry } from '../media-api';
import type { ProductVariant } from '../variants-api';

/**
 * The product builder's working copy of the product's variants and media.
 * Inputs are kept as the text the admin typed (prices, stock) so a half-typed
 * value is never silently turned into something else; they are parsed and
 * checked by ./validation before anything is sent.
 */
export interface DraftVariant {
  /** Stable local key for React and for error messages. */
  key: string;
  /** Set once the variant exists on the server. */
  id?: string;
  colorId: string | null;
  sizeId: string | null;
  sku: string;
  barcode: string;
  /** "" means "use the product price". */
  priceOverride: string;
  /** On-hand count wanted in the default warehouse. */
  stock: string;
  /** On-hand count the server last reported; null for a variant not saved yet. */
  savedStock: number | null;
  /** Held in customers' carts; stock can't be set below this. */
  reserved: number;
}

export interface DraftMedia extends ProductMediaEntry {
  key: string;
  altText: string;
}

let nextKey = 0;
export function newKey(prefix: string): string {
  nextKey += 1;
  return `${prefix}-${nextKey}`;
}

/** The same color+size pairing, as one comparable string. */
export function comboKey(
  colorId: string | null,
  sizeId: string | null,
): string {
  return `${colorId ?? '-'}|${sizeId ?? '-'}`;
}

export function variantToDraft(
  variant: ProductVariant,
  stock?: { quantity: number; reserved: number },
): DraftVariant {
  return {
    key: variant.id,
    id: variant.id,
    colorId: variant.colorId,
    sizeId: variant.sizeId,
    sku: variant.sku,
    barcode: variant.barcode ?? '',
    priceOverride:
      variant.priceOverride && Number(variant.priceOverride) > 0
        ? String(Number(variant.priceOverride))
        : '',
    stock: stock ? String(stock.quantity) : '',
    savedStock: stock ? stock.quantity : null,
    reserved: stock?.reserved ?? 0,
  };
}

/** A whole number of 0 or more, or null when the text isn't one. */
export function parseStock(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  return Number(trimmed);
}

/**
 * A price override: undefined when left empty (use the product price), the
 * number when it is a real price, NaN when it isn't (0, negative, text).
 */
export function parseOverride(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (trimmed === '') return undefined;
  const value = Number(trimmed);
  return Number.isFinite(value) && value > 0 ? value : NaN;
}

/** The body for PUT /catalog/product-variants/by-product/:productId. */
export function toVariantSyncPayload(rows: DraftVariant[]) {
  return rows.map((row) => {
    const override = parseOverride(row.priceOverride);
    return {
      ...(row.id ? { id: row.id } : {}),
      sku: row.sku.trim(),
      barcode: row.barcode.trim() || null,
      colorId: row.colorId,
      sizeId: row.sizeId,
      priceOverride:
        override === undefined || Number.isNaN(override) ? null : override,
    };
  });
}

/** Rows whose stock count differs from what the server has, ready for PUT /inventory/stock/levels. */
export function stockChanges(
  rows: DraftVariant[],
): Array<{ variantId: string; quantity: number }> {
  return rows.flatMap((row) => {
    const wanted = parseStock(row.stock);
    if (!row.id || wanted === null || wanted === (row.savedStock ?? 0))
      return [];
    return [{ variantId: row.id, quantity: wanted }];
  });
}

/**
 * The body for PUT /catalog/products/:id/color-notes: one note per color
 * still on the product, trimmed, blanks left out (clearing a note removes
 * it). Sorted, so the same notes always compare equal.
 */
export function toColorNotesPayload(
  notes: Record<string, string>,
  colorIds: Iterable<string>,
): ProductColorNote[] {
  return [...new Set(colorIds)].sort().flatMap((colorId) => {
    const note = notes[colorId]?.trim() ?? '';
    return note ? [{ colorId, note }] : [];
  });
}

/**
 * Whether a photo's description was filled in by the builder rather than
 * typed: blank, a generated file name, or "<product>" / "<product> – <color>"
 * for one of the product's colors. Choosing the photo's color rewrites such a
 * description; one the admin typed is kept.
 */
export function isAutoPhotoAlt(
  altText: string,
  productName: string,
  colorNames: readonly string[],
): boolean {
  const alt = altText.trim();
  if (!alt || isGeneratedName(alt)) return true;
  return [null, ...colorNames].some(
    (colorName) => alt === defaultPhotoAlt(productName, colorName),
  );
}

/**
 * A saved photo's description as the builder shows it: one that is only a
 * generated file name ("64078d9c 9d24 …") becomes "<product> – <color>", what
 * the storefront shows for it anyway. It is stored the next time the photos
 * are saved.
 */
export function loadedPhotoAlt(
  altText: string | null,
  productName: string,
  colorName?: string | null,
): string {
  const alt = altText?.trim() ?? '';
  return alt && isGeneratedName(alt)
    ? defaultPhotoAlt(productName, colorName)
    : (altText ?? '');
}

export function mediaToDraft(
  entry: Omit<ProductMediaEntry, 'framing'> & {
    framing?: ProductMediaEntry['framing'];
  },
): DraftMedia {
  return {
    ...entry,
    key: newKey('media'),
    altText: entry.altText ?? '',
    framing: normalizePhotoFraming(entry.framing),
  };
}

/** The body for PUT /catalog/products/:id/media. A video is never framed. */
export function toMediaPayload(entries: DraftMedia[]): ProductMediaEntry[] {
  return entries.map(({ key: _key, ...entry }) => ({
    ...entry,
    url: entry.url.trim(),
    altText: entry.altText.trim(),
    framing:
      entry.type === 'IMAGE'
        ? clampPhotoFraming(entry.framing)
        : { ...DEFAULT_PHOTO_FRAMING },
  }));
}
