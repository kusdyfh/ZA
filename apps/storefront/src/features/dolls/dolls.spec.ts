import { DEFAULT_DOLL_SETTINGS, type DollProduct } from '@za/shared';
import {
  matchDoll,
  priceOf,
  tagOf,
  toShelves,
  toShownDolls,
  type ShownDoll,
} from './dolls';

function doll(
  id: string,
  hex: string | null,
  change: Partial<ShownDoll> = {},
): ShownDoll {
  return {
    id,
    name: 'دمية ZA / ZA Doll',
    slug: 'za-doll',
    color: hex ? { id: `color-${id}`, name: `${id} / ${id}`, hex } : null,
    price: 25_000,
    currency: 'IQD',
    inStock: true,
    photos: 'photo.png',
    ...change,
  };
}

describe('toShownDolls', () => {
  it('leaves out a doll without a photo of the store’s own', () => {
    const photo = (n: number) => `0000000${n}-0000-4000-8000-000000000000.png`;
    const product: DollProduct = {
      id: 'doll',
      name: 'ZA Doll',
      slug: 'za-doll',
      currency: 'IQD',
      variants: ['pink', 'navy', 'teal'].map((colorId) => ({
        id: `doll-${colorId}`,
        colorId,
        price: '25000.00',
        inStock: true,
      })),
      colors: ['pink', 'navy', 'teal'].map((id) => ({
        id,
        name: id,
        hexCode: '#123456',
      })),
      photos: [
        { url: `https://api/uploads/products/${photo(1)}`, colorId: 'pink' },
        { url: `https://api/uploads/products/${photo(2)}`, colorId: 'pink' },
        { url: 'https://example.com/navy.png', colorId: 'navy' },
      ],
    };
    expect(
      toShownDolls([product]).map(({ id, photos }) => [id, photos]),
    ).toEqual([['doll-pink', `${photo(1)}~${photo(2)}`]]);
  });
});

describe('tagOf', () => {
  it.each([
    [
      'the name staff gave her',
      { pink: 'لولو' },
      doll('pink', '#eeced7'),
      'لولو',
    ],
    [
      'her color, in the language of the heading',
      {},
      doll('x', '#eeced7', {
        color: { id: 'c', name: 'وردي / Pink', hex: '#eeced7' },
      }),
      'وردي',
    ],
    ['her product, when it has no colors', {}, doll('x', null), 'دمية ZA'],
  ])('is %s', (_, names, shown, tag) => {
    const dolls = Object.fromEntries(
      Object.entries(names).map(([id, name]) => [
        id,
        { name, dose: '', duration: '', note: '' },
      ]),
    );
    expect(tagOf(shown, { ...DEFAULT_DOLL_SETTINGS, dolls })).toBe(tag);
  });
});

describe('priceOf', () => {
  it.each([
    [20_000, true, '20,000 د.ع'],
    [20_000, false, 'IQD 20,000'],
    [0, true, 'هدية'],
    [0, false, 'a gift'],
  ])('writes %i (Arabic: %s) as %s', (amount, isArabic, written) => {
    expect(priceOf(amount, 'IQD', isArabic).replace(/\u00a0/g, ' ')).toBe(
      written,
    );
  });
});

describe('toShelves', () => {
  it.each([
    [1, [1]],
    [3, [3]],
    [4, [2, 2]],
    [5, [3, 2]],
    [6, [3, 3]],
    [7, [4, 3]],
    [9, [3, 3, 3]],
    [12, [4, 4, 4]],
  ])('spreads %i dolls evenly', (count, shelves) => {
    const dolls = Array.from({ length: count }, (_, index) => index);
    expect(toShelves(dolls).map((shelf) => shelf.length)).toEqual(shelves);
    expect(toShelves(dolls).flat()).toEqual(dolls);
  });
});

describe('matchDoll', () => {
  const [pink, teal, grey] = [
    doll('pink', '#eeced7'),
    doll('teal', '#005a66'),
    doll('grey', '#797777'),
  ];
  const dolls = [pink, teal, grey];

  it('offers the doll in the scrub’s own color', () => {
    expect(matchDoll(dolls, { id: 'color-teal', hex: '#005a66' })).toEqual({
      doll: teal,
      isSameColor: true,
    });
    // The same color, entered a second time in the store's list.
    expect(matchDoll(dolls, { id: 'other', hex: '#025c69' })).toEqual({
      doll: teal,
      isSameColor: true,
    });
  });

  it('offers the nearest one to any other color', () => {
    expect(matchDoll(dolls, { id: 'silver', hex: '#c2b2c2' })).toEqual({
      doll: pink,
      isSameColor: false,
    });
  });

  it('passes over a doll who is sold out', () => {
    const left = [pink, { ...teal, inStock: false }, grey];
    expect(matchDoll(left, { id: 'color-teal', hex: '#005a66' })).toEqual({
      doll: grey,
      isSameColor: false,
    });
    expect(
      matchDoll([{ ...teal, inStock: false }], { id: 'color-teal' }),
    ).toBeNull();
  });

  it('still offers one when a color isn’t known', () => {
    expect(matchDoll(dolls, null)).toEqual({ doll: pink, isSameColor: false });
    expect(matchDoll(dolls, { id: 'new' })).toEqual({
      doll: pink,
      isSameColor: false,
    });
    expect(matchDoll(dolls, { id: 'color-grey' })).toEqual({
      doll: grey,
      isSameColor: true,
    });
  });
});
