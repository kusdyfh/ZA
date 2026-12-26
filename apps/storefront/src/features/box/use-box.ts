import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  useAddCartItemMutation,
  useCartQuery,
  useTakeOneFromCartMutation,
} from '@/features/cart/api';
import { useCartToken } from '@/lib/cart/use-cart-token';
import {
  afterCartChange,
  lastSizeLabel,
  MAX_PIECES,
  nextCartChange,
  pieceOf,
  readSavedBox,
  recolor,
  saveBox,
  suggestionFrom,
  unfold,
  withoutGone,
  withoutPiece,
  withPiece,
  type Contents,
  type PackedPiece,
} from './contents';
import type { BoxProduct, Outfit } from './outfits';

export type BoxProblem = 'chooseSize' | 'notAdded' | 'notRemoved';

/**
 * The box being packed. What is in it is in the cart: a piece goes into the
 * cart as soon as its size is known, changes there when its size or color
 * does, and leaves it with the box. It works the other way too: a piece taken
 * out of the cart, or ordered, leaves the box. The cart can hold more, from
 * the product pages or from a box packed before.
 */
export function useBox(products: readonly BoxProduct[]) {
  const [contents, setContents] = useState(() => suggestionFrom(products));
  const [isClosed, setClosed] = useState(false);
  const [openPieceId, setOpenPieceId] = useState<string | null>(null);
  const [problem, setProblem] = useState<BoxProblem | null>(null);

  const cartToken = useCartToken();
  const cart = useCartQuery(cartToken);
  const { mutateAsync: addToCart } = useAddCartItemMutation(cartToken);
  const { mutateAsync: takeFromCart } = useTakeOneFromCartMutation(cartToken);

  const { pieces } = contents;
  const packed = useMemo(() => unfold(pieces, products), [pieces, products]);
  const isInStep = nextCartChange(contents) === null;

  // The cart answers later, so its changes and hers both start from the newest contents.
  const latest = useRef(contents);
  const update = useCallback((change: (now: Contents) => Contents) => {
    latest.current = change(latest.current);
    setContents(latest.current);
  }, []);

  const isChanging = useRef(false);

  /** Changes the cart one step at a time, always towards the box as it is by then. */
  async function bringCartInStep() {
    isChanging.current = true;
    let change = nextCartChange(latest.current);
    try {
      while (change) {
        const step = change;
        await (step.kind === 'add'
          ? addToCart({ variantId: step.variantId, quantity: 1 })
          : takeFromCart({ variantId: step.variantId, keep: step.keep }));
        const now = Date.now();
        update((current) => afterCartChange(current, step, now));
        change = nextCartChange(latest.current);
      }
    } catch {
      setProblem(change?.kind === 'remove' ? 'notRemoved' : 'notAdded');
      setClosed(false);
    } finally {
      isChanging.current = false;
    }
  }

  const hasFailed = problem === 'notAdded' || problem === 'notRemoved';
  // After every render: it only starts when there is something to do and nothing under way.
  useEffect(() => {
    if (isInStep || hasFailed || !cartToken || isChanging.current) return;
    void bringCartInStep();
  });

  // The page is the same for everyone; a box left on this visit comes back after it loads.
  useEffect(() => {
    const saved = readSavedBox();
    if (!saved || unfold(saved.pieces, products).length === 0) return;
    update(() => ({ pieces: saved.pieces, leaving: [] }));
    setClosed(saved.isClosed);
  }, [products, update]);

  useEffect(() => {
    saveBox({ pieces, isClosed });
  }, [pieces, isClosed]);

  // Only a cart read after the last piece went into it can tell what has left it.
  const lastAddedAt = Math.max(
    0,
    ...pieces.map((piece) => piece.inCart?.since ?? 0),
  );
  useEffect(() => {
    if (!cart.data || !isInStep || cart.dataUpdatedAt <= lastAddedAt) return;
    const left = withoutGone(
      pieces,
      new Map(cart.data.items.map((item) => [item.variantId, item.quantity])),
    );
    if (left.length === pieces.length) return;
    update(() =>
      left.length > 0
        ? { pieces: left, leaving: [] }
        : suggestionFrom(products),
    );
    if (left.length === 0) setClosed(false);
  }, [
    cart.data,
    cart.dataUpdatedAt,
    isInStep,
    lastAddedAt,
    pieces,
    products,
    update,
  ]);

  /** Every change of hers clears what was wrong, and the cart follows. */
  function pack(change: (now: Contents) => Contents) {
    setProblem(null);
    update(change);
  }

  /**
   * A hanger was tapped: its outfit goes into the box, or back on the hanger.
   * False when the box has no room for it.
   */
  function pick(outfit: Outfit): boolean {
    const already = packed.find((item) => item.outfit.id === outfit.id);
    setClosed(false);
    if (already) {
      // Nobody can see into a closed box; first it opens on that piece.
      if (isClosed) setOpenPieceId(already.piece.id);
      else pack((now) => withoutPiece(now, already.piece.id));
      return true;
    }
    const hers = (now: Contents) =>
      unfold(now.pieces, products)
        .map((item) => item.piece)
        .filter((piece) => !piece.isSuggestion);
    if (hers(latest.current).length >= MAX_PIECES) return false;
    const added = pieceOf(outfit, lastSizeLabel(packed));
    setOpenPieceId(added.id);
    pack((now) => ({ ...now, pieces: [...hers(now), added] }));
    return true;
  }

  function chooseColor({ piece, size }: PackedPiece, outfit: Outfit) {
    const label = size?.label ?? lastSizeLabel(packed);
    setOpenPieceId(piece.id);
    pack((now) =>
      withPiece(now, piece.id, (current) => recolor(current, outfit, label)),
    );
  }

  function chooseSize({ piece }: PackedPiece, variantId: string) {
    setOpenPieceId(piece.id);
    pack((now) =>
      withPiece(now, piece.id, (current) => ({ ...current, variantId })),
    );
  }

  /** A box is closed on pieces whose size is known; until then it asks for it. */
  function close() {
    if (packed.length === 0) return;
    const unsized = packed.find((item) => item.size === null);
    if (unsized) {
      setOpenPieceId(unsized.piece.id);
      setProblem('chooseSize');
      return;
    }
    setClosed(true);
    // Closed on a suggestion that needed no choosing, it is hers.
    pack((now) => ({
      ...now,
      pieces: now.pieces.map((piece) => ({ ...piece, isSuggestion: false })),
    }));
  }

  return {
    packed,
    isClosed,
    /** The cart holds what the box holds. */
    isInStep,
    problem,
    /** The cart couldn't be changed; `retry` starts it again. */
    hasFailed,
    /** The piece whose colors and sizes the note shows: the last one, until she opens another. */
    openPieceId:
      packed.find((item) => item.piece.id === openPieceId)?.piece.id ??
      packed[packed.length - 1]?.piece.id ??
      null,
    showPiece: setOpenPieceId,
    pick,
    chooseColor,
    chooseSize,
    takeOut: ({ piece }: PackedPiece) =>
      pack((now) => withoutPiece(now, piece.id)),
    retry: () => setProblem(null),
    close,
    reopen: () => setClosed(false),
    /** An empty box. The cart keeps what is in it. */
    startOver: () => {
      pack(() => ({ pieces: [], leaving: [] }));
      setClosed(false);
    },
  };
}

export type Box = ReturnType<typeof useBox>;
