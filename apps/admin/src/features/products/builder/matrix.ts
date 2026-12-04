import { comboKey, newKey, type DraftVariant } from './model';

export interface NamedOption {
  id: string;
  name: string;
}

/**
 * A short, readable SKU part from a color or size name: "Dusty Rose" → "DUSTYR",
 * "XL" → "XL". Names with no Latin letters or digits (Arabic color names) use
 * the fallback instead.
 */
export function skuPart(name: string, fallback: string): string {
  const part = name
    .normalize('NFKD')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, 6);
  return part || fallback;
}

/** `ZAYRA-PINK-M`, made unique against `taken` with -2, -3... when needed. */
export function suggestSku(parts: string[], taken: Set<string>): string {
  const base = parts.filter(Boolean).join('-');
  let candidate = base;
  for (let n = 2; taken.has(candidate.toLowerCase()); n += 1) {
    candidate = `${base}-${n}`;
  }
  return candidate;
}

export interface MatrixInput {
  productSku: string;
  /** In display order; empty means "no color" (one column of variants without a color). */
  colors: NamedOption[];
  sizes: NamedOption[];
  current: DraftVariant[];
  /** Combinations the admin removed on purpose; not re-created. */
  excluded: Set<string>;
}

export interface MatrixResult {
  rows: DraftVariant[];
  /** Rows that no longer fit the chosen colors and sizes. */
  dropped: DraftVariant[];
}

/**
 * Lays out one variant per chosen color × size, keeping every row that
 * already exists for a combination (its id, SKU, price and stock) and
 * creating the missing ones with a suggested SKU. Rows for a color or size
 * that is no longer chosen are returned as `dropped` so the builder can say
 * what will be removed.
 */
export function buildMatrix({ productSku, colors, sizes, current, excluded }: MatrixInput): MatrixResult {
  const colorAxis: Array<NamedOption | null> = colors.length > 0 ? colors : [null];
  const sizeAxis: Array<NamedOption | null> = sizes.length > 0 ? sizes : [null];
  const byCombo = new Map(current.map((row) => [comboKey(row.colorId, row.sizeId), row]));
  const taken = new Set(current.map((row) => row.sku.trim().toLowerCase()).filter(Boolean));
  const rows: DraftVariant[] = [];
  const wanted = new Set<string>();

  colorAxis.forEach((color, colorIndex) => {
    sizeAxis.forEach((size, sizeIndex) => {
      const key = comboKey(color?.id ?? null, size?.id ?? null);
      if (excluded.has(key)) return;
      wanted.add(key);
      const existing = byCombo.get(key);
      if (existing) {
        rows.push(existing);
        return;
      }
      const sku = suggestSku(
        [
          productSku.trim().toUpperCase(),
          color ? skuPart(color.name, `C${colorIndex + 1}`) : '',
          size ? skuPart(size.name, `S${sizeIndex + 1}`) : '',
        ],
        taken,
      );
      taken.add(sku.toLowerCase());
      rows.push({
        key: newKey('variant'),
        colorId: color?.id ?? null,
        sizeId: size?.id ?? null,
        sku,
        barcode: '',
        priceOverride: '',
        stock: '0',
        savedStock: null,
        reserved: 0,
      });
    });
  });

  const dropped = current.filter((row) => !wanted.has(comboKey(row.colorId, row.sizeId)));
  return { rows, dropped };
}

/** The colors and sizes the current rows use, in the order of the full option lists. */
export function axesOf(rows: DraftVariant[], colors: NamedOption[], sizes: NamedOption[]) {
  const colorIds = new Set(rows.map((row) => row.colorId).filter((id): id is string => id !== null));
  const sizeIds = new Set(rows.map((row) => row.sizeId).filter((id): id is string => id !== null));
  return {
    colors: colors.filter((color) => colorIds.has(color.id)),
    sizes: sizes.filter((size) => sizeIds.has(size.id)),
  };
}
