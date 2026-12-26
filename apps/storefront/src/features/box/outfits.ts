import { joinPhotoNames, photoNameOf } from './outfit-photos';

/** A product in the box section, as the API gives it (public-product-options-response.dto.ts). */
export interface ProductOptions {
  id: string;
  name: string;
  slug: string;
  currency: string;
  variants: {
    id: string;
    colorId: string | null;
    sizeId: string | null;
    price: string;
  }[];
  colors: { id: string; name: string; hexCode: string; note: string | null }[];
  sizes: { id: string; label: string }[];
  /** `colorId: null` shows every color. */
  photos: { url: string; colorId: string | null }[];
}

export interface OutfitSize {
  variantId: string;
  /** Null when the product comes in one size. */
  label: string | null;
  price: number;
}

/** A product in one of its colors: what hangs on the rail, and what goes into the box. */
export interface Outfit {
  id: string;
  /** Null when the product has no colors to choose from. */
  color: { name: string; hex: string; note: string | null } | null;
  /** Its photos, as an address segment (outfit-photos.ts). */
  photos: string;
  /** Smallest first. */
  sizes: OutfitSize[];
}

export interface BoxProduct {
  name: string;
  slug: string;
  currency: string;
  /** In the order staff put the photos: the first one stands for the product. */
  outfits: Outfit[];
}

/** An outfit with the product it belongs to. */
export interface RailOutfit {
  product: BoxProduct;
  outfit: Outfit;
}

/** Only what the section needs, so the page stays light; products it can't show are left out. */
export function toBoxProducts(
  products: readonly ProductOptions[],
): BoxProduct[] {
  return products
    .map((product) => ({
      name: product.name,
      slug: product.slug,
      currency: product.currency,
      outfits: outfitsOf(product),
    }))
    .filter((product) => product.outfits.length > 0);
}

function outfitsOf(product: ProductOptions): Outfit[] {
  const sizeOrder = new Map(
    product.sizes.map((size, index) => [size.id, { index, label: size.label }]),
  );
  const colorIds = [
    ...new Set(product.variants.map((variant) => variant.colorId)),
  ];
  const outfits = colorIds.flatMap((colorId): Outfit[] => {
    // A color's own photos first; those of every color stand in when it has none.
    const photos = product.photos.filter((photo) => photo.colorId === colorId);
    const names = [
      ...photos,
      ...product.photos.filter((photo) => photo.colorId === null),
    ]
      .map((photo) => photoNameOf(photo.url))
      .filter((name): name is string => name !== null);
    if (names.length === 0) return [];

    const sizes = new Map<string | null, OutfitSize>();
    for (const variant of product.variants) {
      if (variant.colorId !== colorId || sizes.has(variant.sizeId)) continue;
      sizes.set(variant.sizeId, {
        variantId: variant.id,
        label: sizeOrder.get(variant.sizeId ?? '')?.label ?? null,
        price: Number(variant.price),
      });
    }
    const color = product.colors.find((item) => item.id === colorId);
    return [
      {
        id: `${product.id}/${colorId ?? ''}`,
        color: color
          ? { name: color.name, hex: color.hexCode, note: color.note }
          : null,
        photos: joinPhotoNames([...new Set(names)]),
        sizes: [...sizes]
          .sort(
            ([a], [b]) =>
              (sizeOrder.get(a ?? '')?.index ?? -1) -
              (sizeOrder.get(b ?? '')?.index ?? -1),
          )
          .map(([, size]) => size),
      },
    ];
  });

  const firstPhoto = (outfit: Outfit) => {
    const at = product.photos.findIndex(
      (photo) => `${product.id}/${photo.colorId ?? ''}` === outfit.id,
    );
    return at < 0 ? product.photos.length : at;
  };
  return outfits.sort((a, b) => firstPhoto(a) - firstPhoto(b));
}

/** As many as fit side by side on a wide screen. */
export const MAX_ON_RAIL = 14;

/**
 * The outfits on the rail: every product gets a hanger before any gets a
 * second one, in a color the rail doesn't have yet when it comes in one. Then
 * they hang by color, like a tidy wardrobe. The colors left out are still
 * offered once their product is in the box.
 */
export function arrangeRail(products: readonly BoxProduct[]): RailOutfit[] {
  const chosen: RailOutfit[] = [];
  const isNew = ({ color }: Outfit) =>
    chosen.every((item) => item.outfit.color?.name !== color?.name);
  let waiting = products.map((product) => ({
    product,
    outfits: product.outfits,
  }));
  while (waiting.length > 0 && chosen.length < MAX_ON_RAIL) {
    waiting = waiting.flatMap(({ product, outfits }) => {
      const outfit = outfits.find(isNew) ?? outfits[0];
      if (!outfit) return [];
      chosen.push({ product, outfit });
      return [{ product, outfits: outfits.filter((item) => item !== outfit) }];
    });
  }
  return chosen
    .slice(0, MAX_ON_RAIL)
    .map((item) => ({ item, place: placeByColor(item.outfit.color?.hex) }))
    .sort((a, b) => a.place - b.place)
    .map(({ item }) => item);
}

/** Pinks, reds, browns, yellows, greens, blues, purples, then white to black; light before dark in each. */
export function placeByColor(hex: string | undefined): number {
  const [, digits] = /^#?([0-9a-f]{6})$/i.exec(hex ?? '') ?? [];
  if (!digits) return Infinity;
  const channel = (at: number) => parseInt(digits.slice(at, at + 2), 16);
  const [r, g, b] = [channel(0), channel(2), channel(4)];
  const highest = Math.max(r, g, b);
  const spread = highest - Math.min(r, g, b);
  const darkness = 1 - (r + g + b) / 765;
  if (spread < 26) return 100 + darkness;
  const hue =
    highest === r
      ? ((g - b) / spread + 6) % 6
      : highest === g
        ? (b - r) / spread + 2
        : (r - g) / spread + 4;
  // Sixths of the color wheel, starting just before magenta (290°).
  const fromPink = (hue * 60 + 70) % 360;
  return Math.floor(fromPink / 30) + darkness;
}

const ARABIC = /\p{Script=Arabic}/u;

export function isArabicText(text: string): boolean {
  return ARABIC.test(text);
}

/** Staff write names in both languages («زايرا / Zayra»); the part in the section's own language. */
export function nameIn(name: string, isArabic: boolean): string {
  const parts = name.split('/').map((part) => part.trim());
  return (
    parts.find((part) => part !== '' && isArabicText(part) === isArabic) ??
    name.trim()
  );
}
