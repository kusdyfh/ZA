import { comboKey, parseOverride, parseStock, type DraftMedia, type DraftVariant } from './model';

export type VariantField = 'sku' | 'barcode' | 'priceOverride' | 'stock' | 'combination';
export type MediaField = 'url' | 'altText' | 'colorId' | 'isCover';

export type RowErrors<F extends string> = Record<string, Partial<Record<F, string>>>;

export interface StepCheck<F extends string> {
  rowErrors: RowErrors<F>;
  /** Problems that are not about a single row. */
  formErrors: string[];
  /** Worth knowing, but not a reason to stop. */
  warnings: string[];
  isValid: boolean;
}

function finish<F extends string>(rowErrors: RowErrors<F>, formErrors: string[], warnings: string[]): StepCheck<F> {
  const isValid =
    formErrors.length === 0 && Object.values(rowErrors).every((errors) => Object.keys(errors).length === 0);
  return { rowErrors, formErrors, warnings, isValid };
}

function addError<F extends string>(errors: RowErrors<F>, key: string, field: F, message: string) {
  const row = (errors[key] ??= {});
  row[field] ??= message;
}

/**
 * Everything the server would reject about a variant set, found before
 * sending it — plus the stock rules: a SKU on every row and no repeats
 * (letter case ignored), barcodes not repeated, no two rows with the same
 * color and size, a price override that is a real price, and a stock count
 * that is a whole number no lower than what carts already hold.
 */
export function checkVariants(
  rows: DraftVariant[],
  { trackStock = true }: { trackStock?: boolean } = {},
): StepCheck<VariantField> {
  const errors: RowErrors<VariantField> = {};
  const formErrors: string[] = [];
  const warnings: string[] = [];

  if (rows.length === 0) {
    formErrors.push('Add at least one variant — every product is sold as a color and/or size, or as one item.');
  }

  const firstBySku = new Map<string, number>();
  const firstByBarcode = new Map<string, number>();
  const firstByCombo = new Map<string, number>();

  rows.forEach((row, index) => {
    const sku = row.sku.trim().toLowerCase();
    if (!sku) {
      addError(errors, row.key, 'sku', 'SKU is required');
    } else if (firstBySku.has(sku)) {
      addError(errors, row.key, 'sku', `Same SKU as row ${firstBySku.get(sku)! + 1}`);
    } else {
      firstBySku.set(sku, index);
    }

    const barcode = row.barcode.trim().toLowerCase();
    if (barcode) {
      if (firstByBarcode.has(barcode)) {
        addError(errors, row.key, 'barcode', `Same barcode as row ${firstByBarcode.get(barcode)! + 1}`);
      } else {
        firstByBarcode.set(barcode, index);
      }
    }

    const combo = comboKey(row.colorId, row.sizeId);
    if (firstByCombo.has(combo)) {
      addError(errors, row.key, 'combination', `Same color and size as row ${firstByCombo.get(combo)! + 1}`);
    } else {
      firstByCombo.set(combo, index);
    }

    if (Number.isNaN(parseOverride(row.priceOverride))) {
      addError(errors, row.key, 'priceOverride', 'Must be greater than zero, or empty');
    }

    const stock = parseStock(row.stock);
    if (trackStock && (row.stock.trim() !== '' || row.savedStock === null)) {
      if (stock === null) {
        addError(errors, row.key, 'stock', 'A whole number, 0 or more');
      } else if (stock < row.reserved) {
        addError(errors, row.key, 'stock', `${row.reserved} are in carts — at least ${row.reserved}`);
      }
    }
  });

  if (trackStock && rows.length > 0 && rows.every((row) => (parseStock(row.stock) ?? row.savedStock ?? 0) === 0)) {
    warnings.push('No variant has stock yet — the product will show as sold out.');
  }

  return finish(errors, formErrors, warnings);
}

/**
 * The media rules the server enforces (an address for every item, alt text
 * on every image, at most one cover and it must be an image, a color only if
 * the product has it), plus a heads-up for colors with no photo of their own.
 */
export function checkMedia(
  entries: DraftMedia[],
  productColorIds: Set<string>,
  colorName: (id: string) => string,
): StepCheck<MediaField> {
  const errors: RowErrors<MediaField> = {};
  const formErrors: string[] = [];
  const warnings: string[] = [];

  for (const entry of entries) {
    if (!entry.url.trim()) {
      addError(errors, entry.key, 'url', 'Add the image or video address');
    }
    if (entry.type === 'IMAGE' && !entry.altText.trim()) {
      addError(errors, entry.key, 'altText', 'Describe the image (shown to screen readers and search engines)');
    }
    if (entry.colorId && !productColorIds.has(entry.colorId)) {
      addError(errors, entry.key, 'colorId', 'This product has no variant in this color any more');
    }
    if (entry.isCover && entry.type !== 'IMAGE') {
      addError(errors, entry.key, 'isCover', 'The cover must be an image');
    }
  }

  const covers = entries.filter((entry) => entry.isCover).length;
  if (covers > 1) {
    formErrors.push('Choose one cover image.');
  }
  if (entries.length > 0 && covers === 0) {
    warnings.push('No cover image yet — it is needed before the product can be published.');
  }

  const usesColorPhotos = entries.some((entry) => entry.colorId);
  if (usesColorPhotos) {
    const covered = new Set(entries.map((entry) => entry.colorId));
    const bare = [...productColorIds].filter((id) => !covered.has(id));
    if (bare.length > 0) {
      warnings.push(
        `No photo of its own yet: ${bare.map(colorName).join(', ')}. Shoppers picking it will see the shared photos.`,
      );
    }
  }

  return finish(errors, formErrors, warnings);
}

export interface ReadinessItem {
  key: string;
  label: string;
  ok: boolean;
  /** Blocking items must pass before publishing; the rest are advice. */
  blocking: boolean;
}

export interface ReadinessInput {
  details: { name: string; sku: string; categoryId: string; price: number };
  variants: DraftVariant[];
  media: DraftMedia[];
  variantCheck: StepCheck<VariantField>;
  mediaCheck: StepCheck<MediaField>;
}

/** The publish checklist shown on the Review step (mirrors the server's Active-status gate, plus advice). */
export function readiness({ details, variants, media, variantCheck, mediaCheck }: ReadinessInput): ReadinessItem[] {
  return [
    {
      key: 'details',
      label: 'Name, SKU and category',
      ok: Boolean(details.name.trim() && details.sku.trim() && details.categoryId),
      blocking: true,
    },
    { key: 'price', label: 'A price above zero', ok: details.price > 0, blocking: false },
    { key: 'variants', label: 'At least one variant, with no errors', ok: variants.length > 0 && variantCheck.isValid, blocking: true },
    {
      key: 'cover',
      label: 'A cover image',
      ok: media.some((entry) => entry.isCover && entry.type === 'IMAGE'),
      blocking: true,
    },
    { key: 'media', label: 'Every image described, no media errors', ok: mediaCheck.isValid, blocking: true },
    {
      key: 'stock',
      label: 'Stock for at least one variant',
      ok: variants.some((row) => (parseStock(row.stock) ?? row.savedStock ?? 0) > 0),
      blocking: false,
    },
    {
      key: 'gallery',
      label: 'At least three photos',
      ok: media.filter((entry) => entry.type === 'IMAGE').length >= 3,
      blocking: false,
    },
  ];
}
