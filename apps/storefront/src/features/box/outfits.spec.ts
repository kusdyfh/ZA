import { isArabicText, nameIn } from '@za/shared';
import {
  arrangeRail,
  MAX_ON_RAIL,
  placeByColor,
  toBoxProducts,
  type BoxProduct,
  type ProductOptions,
} from './outfits';

/** A photo's name as uploads get it, told apart by its first digits. */
const photo = (digit: string) =>
  `${digit.repeat(8)}-0000-4000-8000-000000000000.png`;
const urlOf = (digit: string) =>
  `https://api.example.com/uploads/products/${photo(digit)}`;

const PINK = { id: 'pink', name: 'Pink', hexCode: '#f4b8cf', note: null };
const NAVY = {
  id: 'navy',
  name: 'Navy',
  hexCode: '#141a55',
  note: 'Made to order',
};

function options(changes: Partial<ProductOptions> = {}): ProductOptions {
  return {
    id: 'p1',
    name: 'Zayra',
    slug: 'zayra',
    currency: 'IQD',
    colors: [PINK, NAVY],
    sizes: [
      { id: 'm', label: 'M' },
      { id: 'xl', label: 'XL' },
    ],
    variants: [
      { id: 'pink-xl', colorId: 'pink', sizeId: 'xl', price: '65000' },
      { id: 'pink-m', colorId: 'pink', sizeId: 'm', price: '60000' },
      { id: 'navy-m', colorId: 'navy', sizeId: 'm', price: '60000' },
    ],
    photos: [
      { url: urlOf('a'), colorId: 'navy' },
      { url: urlOf('b'), colorId: 'pink' },
      { url: urlOf('c'), colorId: 'pink' },
    ],
    ...changes,
  };
}

describe('toBoxProducts', () => {
  it('makes an outfit of each color, starting with the one in the first photo', () => {
    expect(toBoxProducts([options()])).toEqual([
      {
        name: 'Zayra',
        slug: 'zayra',
        currency: 'IQD',
        outfits: [
          {
            id: 'p1/navy',
            color: { name: 'Navy', hex: '#141a55', note: 'Made to order' },
            photos: photo('a'),
            sizes: [{ variantId: 'navy-m', label: 'M', price: 60000 }],
          },
          {
            id: 'p1/pink',
            color: { name: 'Pink', hex: '#f4b8cf', note: null },
            photos: `${photo('b')}~${photo('c')}`,
            // In the order of the sizes, whatever the order of the variants.
            sizes: [
              { variantId: 'pink-m', label: 'M', price: 60000 },
              { variantId: 'pink-xl', label: 'XL', price: 65000 },
            ],
          },
        ],
      },
    ]);
  });

  it('shows a color without photos of its own in the photos that show every color', () => {
    const [product] = toBoxProducts([
      options({
        photos: [
          { url: urlOf('d'), colorId: null },
          { url: urlOf('b'), colorId: 'pink' },
        ],
      }),
    ]);
    expect(
      product?.outfits.map((outfit) => [outfit.id, outfit.photos]),
    ).toEqual([
      ['p1/pink', `${photo('b')}~${photo('d')}`],
      ['p1/navy', photo('d')],
    ]);
  });

  it('is one outfit, without a choice, when the product has no colors or sizes', () => {
    const [product] = toBoxProducts([
      options({
        colors: [],
        sizes: [],
        variants: [{ id: 'only', colorId: null, sizeId: null, price: '15000' }],
        photos: [{ url: urlOf('d'), colorId: null }],
      }),
    ]);
    expect(product?.outfits).toEqual([
      {
        id: 'p1/',
        color: null,
        photos: photo('d'),
        sizes: [{ variantId: 'only', label: null, price: 15000 }],
      },
    ]);
  });

  it('leaves out what it has no picture of', () => {
    const elsewhere = 'https://images.example.com/navy.png';
    expect(
      toBoxProducts([
        options({
          photos: [
            { url: elsewhere, colorId: 'navy' },
            { url: urlOf('b'), colorId: 'pink' },
          ],
        }),
        options({ id: 'p2', photos: [{ url: elsewhere, colorId: null }] }),
      ]).map((product) => product.outfits.map((outfit) => outfit.id)),
    ).toEqual([['p1/pink']]);
  });
});

describe('arrangeRail', () => {
  const HEX = {
    pink: '#f4b8cf',
    red: '#8e1218',
    teal: '#0b6a72',
    navy: '#141a55',
    black: '#111111',
  };
  const product = (
    name: string,
    ...colors: Array<keyof typeof HEX>
  ): BoxProduct => ({
    name,
    slug: name,
    currency: 'IQD',
    outfits: colors.map((color) => ({
      id: `${name}/${color}`,
      color: { name: color, hex: HEX[color], note: null },
      photos: photo('a'),
      sizes: [{ variantId: `${name}-${color}`, label: 'M', price: 1 }],
    })),
  });
  const hung = (products: BoxProduct[]) =>
    arrangeRail(products).map((item) => item.outfit.id);

  it('hangs the outfits by color, from pink to black', () => {
    expect(
      hung([product('a', 'black', 'teal', 'pink', 'navy', 'red')]),
    ).toEqual(['a/pink', 'a/red', 'a/teal', 'a/navy', 'a/black']);
  });

  it('gives every product a hanger first, in a color of its own when it has one', () => {
    const many = Array.from({ length: MAX_ON_RAIL - 2 }, (_, index) =>
      product(`p${index}`, 'pink', 'black'),
    );
    const ids = hung([
      product('first', 'pink', 'navy', 'black'),
      product('second', 'pink', 'red'),
      ...many,
    ]);
    // Pink is taken by then, so the second one hangs in red.
    expect(ids).toContain('first/pink');
    expect(ids).toContain('second/red');
    expect(new Set(ids.map((id) => id.split('/')[0])).size).toBe(MAX_ON_RAIL);
  });

  it('hangs no more than fit', () => {
    const many = Array.from({ length: 10 }, (_, index) =>
      product(`p${index}`, 'pink', 'red', 'navy'),
    );
    expect(hung(many)).toHaveLength(MAX_ON_RAIL);
    expect(hung([])).toEqual([]);
  });
});

describe('placeByColor', () => {
  it('puts greys after the colors, light before dark, and unknown colors last', () => {
    const colors = ['#000000', 'teal', '#ffffff', '#e4c400', '#808080'];
    expect(
      [...colors].sort((a, b) => placeByColor(a) - placeByColor(b)),
    ).toEqual(['#e4c400', '#ffffff', '#808080', '#000000', 'teal']);
  });
});

describe('nameIn', () => {
  it('takes the part in the section’s language out of a name in both', () => {
    expect(nameIn('زايرا / Zayra', true)).toBe('زايرا');
    expect(nameIn('زايرا / Zayra', false)).toBe('Zayra');
    expect(nameIn('Zayra/ زايرا', true)).toBe('زايرا');
  });

  it('keeps a name written in one language only', () => {
    expect(nameIn(' نيلي ', false)).toBe('نيلي');
    expect(nameIn('Zayra', true)).toBe('Zayra');
    expect(nameIn('S/M', true)).toBe('S/M');
  });
});

describe('isArabicText', () => {
  it('tells Arabic from English', () => {
    expect(isArabicText('رتّبي صندوقك')).toBe(true);
    expect(isArabicText('Pack your box')).toBe(false);
  });
});
