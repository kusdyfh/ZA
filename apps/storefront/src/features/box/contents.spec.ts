import {
  afterCartChange,
  lastSizeLabel,
  nextCartChange,
  pieceOf,
  priceOf,
  readSavedBox,
  recolor,
  saveBox,
  suggestionFrom,
  unfold,
  withoutGone,
  withoutPiece,
  withPiece,
  type Contents,
} from './contents';
import type { BoxProduct, Outfit } from './outfits';

const outfit = (id: string, prices: Record<string, number>): Outfit => ({
  id,
  color: { name: id, hex: '#cc3366', note: null },
  photos: 'photo',
  sizes: Object.entries(prices).map(([label, price]) => ({
    variantId: `${id}-${label}`,
    label,
    price,
  })),
});
const pink = outfit('pink', { M: 60_000, XL: 65_000 });
const navy = outfit('navy', { M: 60_000, L: 60_000 });
const onlyOne: Outfit = {
  ...pink,
  id: 'one',
  sizes: [{ variantId: 'one', label: null, price: 15_000 }],
};
const PRODUCTS: BoxProduct[] = [
  { name: 'Zayra', slug: 'zayra', currency: 'IQD', outfits: [pink, navy] },
  { name: 'Cap', slug: 'cap', currency: 'IQD', outfits: [onlyOne] },
];

const EMPTY: Contents = { pieces: [], leaving: [] };

/** Follows the cart until it holds what the box holds; says what it was asked. */
function settle(start: Contents): { asked: string[]; contents: Contents } {
  let contents = start;
  const asked: string[] = [];
  for (
    let change = nextCartChange(contents);
    change;
    change = nextCartChange(contents)
  ) {
    asked.push(
      change.kind === 'add'
        ? `+${change.variantId}`
        : `-${change.variantId} keep ${change.keep}`,
    );
    contents = afterCartChange(contents, change, 1);
  }
  return { asked, contents };
}

/** A box whose pieces are all in the cart. */
function packed(...pieces: ReturnType<typeof pieceOf>[]): Contents {
  return settle({ pieces, leaving: [] }).contents;
}

describe('what is in the box goes into the cart', () => {
  it('asks for nothing while the outfit is only a suggestion', () => {
    const contents = suggestionFrom([PRODUCTS[1]!]);
    // It comes in one size, so nothing is left to choose; it still isn't hers.
    expect(contents.pieces[0]?.variantId).toBe('one');
    expect(nextCartChange(contents)).toBeNull();
    expect(suggestionFrom([])).toEqual(EMPTY);
  });

  it('puts a suggestion in once she touches it', () => {
    const contents = withPiece(
      suggestionFrom(PRODUCTS),
      'suggestion',
      (piece) => ({ ...piece, variantId: 'pink-M' }),
    );
    expect(contents.pieces[0]?.isSuggestion).toBe(false);
    expect(settle(contents).asked).toEqual(['+pink-M']);
  });

  it('waits for a size', () => {
    const piece = pieceOf(pink, null);
    expect(nextCartChange({ pieces: [piece], leaving: [] })).toBeNull();
  });

  it('puts the new size in before the old one goes', () => {
    const before = packed(pieceOf(pink, 'M'));
    const { asked, contents } = settle(
      withPiece(before, before.pieces[0]!.id, (piece) => ({
        ...piece,
        variantId: 'pink-XL',
      })),
    );
    expect(asked).toEqual(['+pink-XL', '-pink-M keep 0']);
    expect(contents.pieces[0]?.inCart?.variantId).toBe('pink-XL');
  });

  it('takes out one of two alike, and leaves the other', () => {
    const before = packed(pieceOf(pink, 'M'), pieceOf(pink, 'M'));
    expect(settle(withoutPiece(before, before.pieces[0]!.id)).asked).toEqual([
      '-pink-M keep 1',
    ]);
  });

  it('takes a piece out again when it left the box on its way into the cart', () => {
    const box: Contents = { pieces: [pieceOf(pink, 'M')], leaving: [] };
    const change = nextCartChange(box)!;
    const meanwhile = withoutPiece(box, box.pieces[0]!.id);
    expect(settle(afterCartChange(meanwhile, change, 1)).asked).toEqual([
      '-pink-M keep 0',
    ]);
  });

  it('follows a size changed while the first one was on its way', () => {
    const box: Contents = { pieces: [pieceOf(pink, 'M')], leaving: [] };
    const change = nextCartChange(box)!;
    const meanwhile = withPiece(box, box.pieces[0]!.id, (piece) => ({
      ...piece,
      variantId: 'pink-XL',
    }));
    expect(settle(afterCartChange(meanwhile, change, 1)).asked).toEqual([
      '+pink-XL',
      '-pink-M keep 0',
    ]);
  });

  it('takes it out when its new color doesn’t come in her size', () => {
    const before = packed(pieceOf(pink, 'XL'));
    const after = withPiece(before, before.pieces[0]!.id, (piece) =>
      recolor(piece, navy, 'XL'),
    );
    expect(after.pieces[0]).toMatchObject({
      outfitId: 'navy',
      variantId: null,
      inCart: null,
    });
    expect(settle(after).asked).toEqual(['-pink-XL keep 0']);
  });
});

describe('what has left the cart leaves the box', () => {
  it('keeps as many as the cart still holds', () => {
    const { pieces } = packed(
      pieceOf(pink, 'M'),
      pieceOf(pink, 'M'),
      pieceOf(navy, 'L'),
    );
    const left = withoutGone(pieces, new Map([['pink-M', 1]]));
    expect(left).toEqual([pieces[0]]);
    expect(
      withoutGone(
        pieces,
        new Map([
          ['pink-M', 5],
          ['navy-L', 1],
        ]),
      ),
    ).toEqual(pieces);
  });

  it('doesn’t miss a piece that was never in it', () => {
    const waiting = pieceOf(pink, null);
    expect(withoutGone([waiting], new Map())).toEqual([waiting]);
  });
});

describe('what the box shows', () => {
  it('offers the size she wears for the next outfit, when it comes in it', () => {
    const items = unfold([pieceOf(pink, null), pieceOf(navy, 'L')], PRODUCTS);
    expect(lastSizeLabel(items)).toBe('L');
    expect(pieceOf(pink, 'L').variantId).toBeNull();
    expect(pieceOf(pink, 'M').variantId).toBe('pink-M');
    expect(pieceOf(onlyOne, 'L').variantId).toBe('one');
  });

  it('gives the least a piece can cost until its size is known', () => {
    const [open, chosen, even] = unfold(
      [pieceOf(pink, null), pieceOf(pink, 'XL'), pieceOf(navy, null)],
      PRODUCTS,
    );
    expect(priceOf(open!)).toEqual({ amount: 60_000, isLeast: true });
    expect(priceOf(chosen!)).toEqual({ amount: 65_000, isLeast: false });
    expect(priceOf(even!)).toEqual({ amount: 60_000, isLeast: false });
  });

  it('leaves out what is no longer sold', () => {
    const gone = { ...pieceOf(pink, 'M'), outfitId: 'gone' };
    expect(unfold([gone], PRODUCTS)).toEqual([]);
  });
});

describe('the box as she left it', () => {
  beforeEach(() => window.sessionStorage.clear());

  it('comes back with its pieces taken to be in the cart, so none is put in twice', () => {
    const { pieces } = packed(pieceOf(pink, 'M'), pieceOf(navy, null));
    saveBox({ pieces, isClosed: true });

    const saved = readSavedBox();
    expect(saved?.isClosed).toBe(true);
    expect(saved?.pieces.map((piece) => piece.outfitId)).toEqual([
      'pink',
      'navy',
    ]);
    expect(nextCartChange({ pieces: saved!.pieces, leaving: [] })).toBeNull();
    // Gone from the cart in the meantime, it leaves the box; the other waits for its size.
    expect(withoutGone(saved!.pieces, new Map())).toHaveLength(1);
  });

  it('forgets a suggestion, and an empty box', () => {
    saveBox({ pieces: [pieceOf(pink, 'M')], isClosed: false });
    saveBox({ pieces: suggestionFrom(PRODUCTS).pieces, isClosed: false });
    expect(readSavedBox()).toBeNull();
    expect(window.sessionStorage).toHaveLength(0);
  });

  it.each(['{', '[]', '{"pieces":3}', '{"pieces":[{"id":1},null]}'])(
    'starts afresh from %s',
    (stored) => {
      window.sessionStorage.setItem('za-box', stored);
      expect(readSavedBox()).toBeNull();
    },
  );
});
