import type { BoxProduct, Outfit, OutfitSize, RailOutfit } from './outfits';

/** One outfit in the box. The same one can be in it twice. */
export interface Piece {
  id: string;
  outfitId: string;
  /** Null until its size is chosen; from then on it belongs in the cart. */
  variantId: string | null;
  /** Put there by the page, to show how it works; the first outfit picked takes its place. */
  isSuggestion: boolean;
  /** What the cart holds for it, and since when (ms); null while it is only in the box. */
  inCart: { variantId: string; since: number } | null;
}

export interface Contents {
  pieces: readonly Piece[];
  /** Variants the cart still holds for pieces that have left the box, or changed. */
  leaving: readonly string[];
}

/** A piece with everything the section shows about it. */
export interface PackedPiece extends RailOutfit {
  piece: Piece;
  size: OutfitSize | null;
}

/** How many outfits the real box holds. Each number of them needs its places in places.ts. */
export const MAX_PIECES = 10;

let lastId = 0;

/** Ids only have to differ within the page; the time keeps them apart from saved ones. */
function newId(): string {
  return `${Date.now().toString(36)}-${++lastId}`;
}

export function pieceOf(outfit: Outfit, sizeLabel: string | null): Piece {
  return {
    id: newId(),
    outfitId: outfit.id,
    variantId: variantFor(outfit, sizeLabel),
    isSuggestion: false,
    inCart: null,
  };
}

/** The newest product, in the color of its first photo, waiting for a size. */
export function suggestionFrom(products: readonly BoxProduct[]): Contents {
  const outfit = products[0]?.outfits[0];
  return {
    pieces: outfit
      ? [{ ...pieceOf(outfit, null), id: 'suggestion', isSuggestion: true }]
      : [],
    leaving: [],
  };
}

/** One size needs no choosing; otherwise the size she wears, when the outfit comes in it. */
function variantFor(outfit: Outfit, sizeLabel: string | null): string | null {
  const [only] = outfit.sizes;
  if (outfit.sizes.length === 1 && only?.label === null) return only.variantId;
  return (
    outfit.sizes.find((size) => size.label !== null && size.label === sizeLabel)
      ?.variantId ?? null
  );
}

/** The pieces with their products, in the box's order. Those no longer sold are left out. */
export function unfold(
  pieces: readonly Piece[],
  products: readonly BoxProduct[],
): PackedPiece[] {
  return pieces.flatMap((piece) => {
    for (const product of products) {
      const outfit = product.outfits.find((item) => item.id === piece.outfitId);
      if (!outfit) continue;
      const size =
        outfit.sizes.find((item) => item.variantId === piece.variantId) ?? null;
      return [{ piece, product, outfit, size }];
    }
    return [];
  });
}

/** The size she chose last, for the next outfit. */
export function lastSizeLabel(packed: readonly PackedPiece[]): string | null {
  const labels = packed.map((item) => item.size?.label).filter(Boolean);
  return labels[labels.length - 1] ?? null;
}

/** What a piece costs, or the least it can cost while its size is open. */
export function priceOf({ size, outfit }: PackedPiece): {
  amount: number;
  isLeast: boolean;
} {
  if (size) return { amount: size.price, isLeast: false };
  const prices = outfit.sizes.map((item) => item.price);
  const amount = Math.min(...prices);
  return { amount, isLeast: Math.max(...prices) > amount };
}

/** Another color of the same product in a piece's place, in the same size when it comes in it. */
export function recolor(
  piece: Piece,
  outfit: Outfit,
  sizeLabel: string | null,
): Piece {
  return {
    ...piece,
    outfitId: outfit.id,
    variantId: variantFor(outfit, sizeLabel),
  };
}

/** The contents with one piece changed. Touching a suggestion makes it hers. */
export function withPiece(
  { pieces, leaving }: Contents,
  id: string,
  change: (piece: Piece) => Piece,
): Contents {
  const piece = pieces.find((other) => other.id === id);
  if (!piece) return { pieces, leaving };
  const next = { ...change(piece), isSuggestion: false };
  const put = (changed: Piece) =>
    pieces.map((other) => (other === piece ? changed : other));
  // Back to no size: what the cart holds for it is no longer what is in the box.
  return next.variantId === null && next.inCart
    ? {
        pieces: put({ ...next, inCart: null }),
        leaving: [...leaving, next.inCart.variantId],
      }
    : { pieces: put(next), leaving };
}

export function withoutPiece(
  { pieces, leaving }: Contents,
  id: string,
): Contents {
  const inCart = pieces.find((piece) => piece.id === id)?.inCart;
  return {
    pieces: pieces.filter((piece) => piece.id !== id),
    leaving: inCart ? [...leaving, inCart.variantId] : leaving,
  };
}

/** One step towards a cart that holds what the box holds. */
export type CartChange =
  | { kind: 'add'; variantId: string; pieceId: string }
  /** `keep`: how many of it other pieces in the box still count on. */
  | { kind: 'remove'; variantId: string; keep: number };

/** What the cart has to take in or give up next, or null when it agrees with the box. */
export function nextCartChange({
  pieces,
  leaving,
}: Contents): CartChange | null {
  for (const { id, variantId, inCart, isSuggestion } of pieces) {
    if (variantId && !isSuggestion && inCart?.variantId !== variantId) {
      return { kind: 'add', variantId, pieceId: id };
    }
  }
  // After the additions: a piece in another size never leaves the cart without one.
  const [variantId] = leaving;
  return variantId
    ? {
        kind: 'remove',
        variantId,
        keep: pieces.filter((piece) => piece.inCart?.variantId === variantId)
          .length,
      }
    : null;
}

/** The contents once the cart has made a change. The box may have changed in the meantime. */
export function afterCartChange(
  { pieces, leaving }: Contents,
  change: CartChange,
  since: number,
): Contents {
  const { variantId } = change;
  if (change.kind === 'remove') {
    const done = leaving.indexOf(variantId);
    return { pieces, leaving: leaving.filter((_, index) => index !== done) };
  }
  const piece = pieces.find((other) => other.id === change.pieceId);
  // Taken out of the box while it was on its way into the cart.
  if (!piece) return { pieces, leaving: [...leaving, variantId] };
  return {
    pieces: pieces.map((other) =>
      other === piece ? { ...piece, inCart: { variantId, since } } : other,
    ),
    leaving: piece.inCart ? [...leaving, piece.inCart.variantId] : leaving,
  };
}

/**
 * Without the pieces that have since left the cart: taken out in the cart
 * itself, or ordered. `quantities` is what the cart holds of each variant.
 */
export function withoutGone(
  pieces: readonly Piece[],
  quantities: ReadonlyMap<string, number>,
): Piece[] {
  const left = new Map(quantities);
  return pieces.filter(({ inCart }) => {
    if (!inCart) return true;
    const count = left.get(inCart.variantId) ?? 0;
    left.set(inCart.variantId, count - 1);
    return count > 0;
  });
}

const STORAGE_KEY = 'za-box';

export interface SavedBox {
  pieces: readonly Piece[];
  isClosed: boolean;
}

/**
 * The box as she left it on this visit, or null when she hasn't packed one.
 * Pieces with a size are taken to be in the cart; the cart, once read, has
 * the last word (`withoutGone`), so none is ever put in it twice.
 */
export function readSavedBox(): SavedBox | null {
  try {
    const saved = JSON.parse(
      window.sessionStorage.getItem(STORAGE_KEY) ?? 'null',
    ) as Partial<SavedBox> | null;
    if (!Array.isArray(saved?.pieces)) return null;
    const pieces = (saved.pieces as Partial<Piece>[]).flatMap(
      ({ id, outfitId, variantId }): Piece[] =>
        typeof id === 'string' && typeof outfitId === 'string'
          ? [
              {
                id,
                outfitId,
                variantId: variantId ?? null,
                isSuggestion: false,
                inCart: variantId ? { variantId, since: 0 } : null,
              },
            ]
          : [],
    );
    return pieces.length > 0
      ? { pieces, isClosed: saved.isClosed === true }
      : null;
  } catch {
    return null;
  }
}

export function saveBox({ pieces, isClosed }: SavedBox): void {
  try {
    // A suggestion isn't hers yet.
    const hers = pieces.filter((piece) => !piece.isSuggestion);
    if (hers.length === 0) window.sessionStorage.removeItem(STORAGE_KEY);
    else {
      window.sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ pieces: hers, isClosed }),
      );
    }
  } catch {
    // Private browsing can refuse storage; the box then lasts as long as the page.
  }
}
