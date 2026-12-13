import { isGeneratedName } from '@za/shared';
import { axesOf, buildMatrix, skuPart, suggestSku } from './matrix';
import { mediaSrc } from './media-preview';
import {
  isAutoPhotoAlt,
  loadedPhotoAlt,
  mediaToDraft,
  parseOverride,
  parseStock,
  stockChanges,
  toColorNotesPayload,
  toMediaPayload,
  toVariantSyncPayload,
  type DraftMedia,
  type DraftVariant,
} from './model';
import { checkMedia, checkVariants, readiness } from './validation';

const pink = { id: 'pink', name: 'Pink' };
const navy = { id: 'navy', name: 'كحلي' };
const s = { id: 's', name: 'S' };
const m = { id: 'm', name: 'M' };

function row(overrides: Partial<DraftVariant> = {}): DraftVariant {
  return {
    key: overrides.key ?? `k-${Math.random()}`,
    colorId: 'pink',
    sizeId: 's',
    sku: 'ZAYRA-PINK-S',
    barcode: '',
    priceOverride: '',
    stock: '0',
    savedStock: null,
    reserved: 0,
    ...overrides,
  };
}

function media(overrides: Partial<DraftMedia> = {}): DraftMedia {
  return {
    key: overrides.key ?? `m-${Math.random()}`,
    type: 'IMAGE',
    url: '/uploads/a.jpg',
    altText: 'Pink scrub, front',
    isCover: false,
    colorId: null,
    framing: { zoom: 1, offsetX: 0, offsetY: 0 },
    ...overrides,
  };
}

describe('SKU suggestions', () => {
  it('builds a readable part from Latin names and falls back for others', () => {
    expect(skuPart('Dusty Rose', 'C1')).toBe('DUSTYR');
    expect(skuPart('2XL', 'S1')).toBe('2XL');
    expect(skuPart('وردي', 'C3')).toBe('C3');
  });

  it('keeps suggestions unique, ignoring letter case', () => {
    expect(suggestSku(['ZAYRA', 'PINK', 'S'], new Set(['zayra-pink-s']))).toBe(
      'ZAYRA-PINK-S-2',
    );
    expect(suggestSku(['ZAYRA', '', 'S'], new Set())).toBe('ZAYRA-S');
  });
});

describe('buildMatrix', () => {
  it('lays out every color × size with suggested SKUs', () => {
    const { rows, dropped } = buildMatrix({
      productSku: 'zayra',
      colors: [pink, navy],
      sizes: [s, m],
      current: [],
      excluded: new Set(),
    });
    expect(rows.map((r) => r.sku)).toEqual([
      'ZAYRA-PINK-S',
      'ZAYRA-PINK-M',
      'ZAYRA-C2-S',
      'ZAYRA-C2-M',
    ]);
    expect(rows.every((r) => r.stock === '0' && r.id === undefined)).toBe(true);
    expect(dropped).toEqual([]);
  });

  it('keeps existing rows (id, SKU, price, stock) and reports the ones no longer chosen', () => {
    const kept = row({
      key: 'a',
      id: 'v-1',
      sku: 'OLD-SKU',
      priceOverride: '45000',
      stock: '7',
      savedStock: 7,
    });
    const gone = row({ key: 'b', id: 'v-2', colorId: 'navy', sku: 'NAVY' });
    const { rows, dropped } = buildMatrix({
      productSku: 'ZAYRA',
      colors: [pink],
      sizes: [s, m],
      current: [kept, gone],
      excluded: new Set(),
    });
    expect(rows[0]).toBe(kept);
    expect(rows[1]).toMatchObject({
      colorId: 'pink',
      sizeId: 'm',
      sku: 'ZAYRA-PINK-M',
    });
    expect(dropped).toEqual([gone]);
  });

  it('skips combinations removed on purpose', () => {
    const { rows } = buildMatrix({
      productSku: 'Z',
      colors: [pink],
      sizes: [s, m],
      current: [],
      excluded: new Set(['pink|m']),
    });
    expect(rows.map((r) => r.sizeId)).toEqual(['s']);
  });

  it('makes one plain row when no color or size is chosen', () => {
    const { rows } = buildMatrix({
      productSku: 'LAB-COAT',
      colors: [],
      sizes: [],
      current: [],
      excluded: new Set(),
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      colorId: null,
      sizeId: null,
      sku: 'LAB-COAT',
    });
  });

  it('reads the chosen colors and sizes back from rows, in list order', () => {
    const axes = axesOf(
      [row({ colorId: 'navy', sizeId: 'm' }), row()],
      [pink, navy],
      [s, m],
    );
    expect(axes.colors).toEqual([pink, navy]);
    expect(axes.sizes).toEqual([s, m]);
  });
});

describe('parsing what the admin typed', () => {
  it('reads stock as whole numbers only', () => {
    expect(parseStock('12')).toBe(12);
    expect(parseStock(' 0 ')).toBe(0);
    expect(parseStock('-1')).toBeNull();
    expect(parseStock('2.5')).toBeNull();
    expect(parseStock('')).toBeNull();
  });

  it('reads an empty override as "none" and 0 as invalid, never as free', () => {
    expect(parseOverride('')).toBeUndefined();
    expect(parseOverride('45000')).toBe(45000);
    expect(parseOverride('0')).toBeNaN();
    expect(parseOverride('abc')).toBeNaN();
  });
});

describe('checkVariants', () => {
  it('accepts a clean set', () => {
    const check = checkVariants([
      row({ key: 'a' }),
      row({ key: 'b', sizeId: 'm', sku: 'ZAYRA-PINK-M', stock: '3' }),
    ]);
    expect(check.isValid).toBe(true);
    expect(check.warnings).toEqual([]);
  });

  it('flags missing and repeated SKUs, barcodes and color+size pairs on the later row', () => {
    const check = checkVariants([
      row({ key: 'a', sku: 'X', barcode: '111' }),
      row({ key: 'b', sku: 'x', barcode: '111' }),
      row({ key: 'c', sku: '', sizeId: 'm' }),
    ]);
    expect(check.isValid).toBe(false);
    expect(check.rowErrors.a).toBeUndefined();
    expect(check.rowErrors.b).toEqual({
      sku: 'Same SKU as row 1',
      barcode: 'Same barcode as row 1',
      combination: 'Same color and size as row 1',
    });
    expect(check.rowErrors.c).toEqual({ sku: 'SKU is required' });
  });

  it('rejects a zero price override and impossible stock', () => {
    const check = checkVariants([
      row({ key: 'a', priceOverride: '0' }),
      row({ key: 'b', sizeId: 'm', sku: 'B', stock: '-2' }),
      row({
        key: 'c',
        sizeId: 'l',
        sku: 'C',
        stock: '1',
        reserved: 3,
        savedStock: 5,
      }),
    ]);
    expect(check.rowErrors.a).toEqual({
      priceOverride: 'Must be greater than zero, or empty',
    });
    expect(check.rowErrors.b).toEqual({ stock: 'A whole number, 0 or more' });
    expect(check.rowErrors.c).toEqual({ stock: '3 are in carts — at least 3' });
  });

  it('needs at least one variant, and warns when nothing is in stock', () => {
    expect(checkVariants([]).formErrors).toHaveLength(1);
    expect(checkVariants([row()]).warnings).toEqual([
      'No variant has stock yet — the product will show as sold out.',
    ]);
  });
});

describe('checkMedia', () => {
  const colors = new Set(['pink', 'navy']);
  const name = (id: string) => ({ pink: 'Pink', navy: 'Navy' })[id] ?? id;

  it('requires an address and alt text, one image cover, and a color the product has', () => {
    const check = checkMedia(
      [
        media({ key: 'a', url: '', altText: '' }),
        media({ key: 'b', isCover: true, colorId: 'green' }),
        media({ key: 'c', type: 'VIDEO', altText: '', isCover: true }),
      ],
      colors,
      name,
    );
    expect(check.rowErrors.a).toEqual({
      url: 'Add the image or video address',
      altText:
        'Describe the image (shown to screen readers and search engines)',
    });
    expect(check.rowErrors.b).toEqual({
      colorId: 'This product has no variant in this color any more',
    });
    expect(check.rowErrors.c).toEqual({
      isCover: 'The cover must be an image',
    });
    expect(check.formErrors).toEqual(['Choose one cover image.']);
  });

  it('warns about a missing cover and about colors with no photo of their own', () => {
    const check = checkMedia([media({ colorId: 'pink' })], colors, name);
    expect(check.isValid).toBe(true);
    expect(check.warnings).toEqual([
      'No cover image yet — it is needed before the product can be published.',
      'No photo of its own yet: Navy. Shoppers picking it will see the shared photos.',
    ]);
  });
});

describe('readiness', () => {
  it('blocks publishing without variants or a cover, and advises on stock and gallery size', () => {
    const variants = [row({ stock: '0' })];
    const items = readiness({
      details: { name: 'Zayra', sku: 'ZAYRA', categoryId: 'cat', price: 50000 },
      variants,
      media: [],
      variantCheck: checkVariants(variants),
      mediaCheck: checkMedia([], new Set(), String),
    });
    const byKey = Object.fromEntries(items.map((item) => [item.key, item]));
    expect(byKey.details!.ok).toBe(true);
    expect(byKey.variants!.ok).toBe(true);
    expect(byKey.cover).toMatchObject({ ok: false, blocking: true });
    expect(byKey.stock).toMatchObject({ ok: false, blocking: false });
    expect(byKey.gallery).toMatchObject({ ok: false, blocking: false });
  });
});

describe('payloads', () => {
  it('sends trimmed rows, ids only for saved variants, and no override instead of 0', () => {
    expect(
      toVariantSyncPayload([
        row({ id: 'v-1', sku: ' A ', barcode: ' ', priceOverride: '45000' }),
        row({ sku: 'B', priceOverride: '' }),
      ]),
    ).toEqual([
      {
        id: 'v-1',
        sku: 'A',
        barcode: null,
        colorId: 'pink',
        sizeId: 's',
        priceOverride: 45000,
      },
      {
        sku: 'B',
        barcode: null,
        colorId: 'pink',
        sizeId: 's',
        priceOverride: null,
      },
    ]);
  });

  it('sends only the stock counts that changed, for saved variants', () => {
    expect(
      stockChanges([
        row({ id: 'v-1', stock: '5', savedStock: 5 }),
        row({ id: 'v-2', stock: '8', savedStock: 5 }),
        row({ id: 'v-3', stock: '4', savedStock: null }),
        row({ stock: '9' }),
      ]),
    ).toEqual([
      { variantId: 'v-2', quantity: 8 },
      { variantId: 'v-3', quantity: 4 },
    ]);
  });

  it('strips local keys from media', () => {
    expect(
      toMediaPayload([media({ key: 'x', url: ' /a.jpg ', altText: ' A ' })]),
    ).toEqual([
      {
        type: 'IMAGE',
        url: '/a.jpg',
        altText: 'A',
        isCover: false,
        colorId: null,
        framing: { zoom: 1, offsetX: 0, offsetY: 0 },
      },
    ]);
  });

  it("sends a photo's framing within the limits, and none for a video", () => {
    expect(
      toMediaPayload([
        media({ framing: { zoom: 4, offsetX: -120, offsetY: 33.333 } }),
        media({
          type: 'VIDEO',
          url: 'https://example.com/v.mp4',
          framing: { zoom: 2, offsetX: 10, offsetY: 0 },
        }),
      ]).map((entry) => entry.framing),
    ).toEqual([
      { zoom: 3, offsetX: -100, offsetY: 33.3 },
      { zoom: 1, offsetX: 0, offsetY: 0 },
    ]);
  });

  it('shows a photo saved before framings existed whole', () => {
    const draft = mediaToDraft({
      type: 'IMAGE',
      url: '/a.jpg',
      altText: 'A',
      isCover: true,
      colorId: null,
    });
    expect(draft.framing).toEqual({ zoom: 1, offsetX: 0, offsetY: 0 });
  });
});

describe('mediaSrc', () => {
  it('loads storefront paths from the storefront and leaves full addresses alone', () => {
    expect(mediaSrc('/products/zayra-scrub/baby-pink-1.jpg')).toBe(
      'http://localhost:3000/products/zayra-scrub/baby-pink-1.jpg',
    );
    expect(mediaSrc('http://localhost:4100/uploads/products/a.png')).toBe(
      'http://localhost:4100/uploads/products/a.png',
    );
    expect(mediaSrc('//cdn.example.com/a.png')).toBe('//cdn.example.com/a.png');
  });
});

describe('toColorNotesPayload', () => {
  it('keeps one trimmed note per color still on the product, leaving out blanks', () => {
    expect(
      toColorNotesPayload(
        { pink: '  Ships in 7–10 days ', navy: '   ', wine: 'Back soon' },
        ['pink', 'navy', 'pink'],
      ),
    ).toEqual([{ colorId: 'pink', note: 'Ships in 7–10 days' }]);
  });

  it('sorts by color, so the same notes always compare equal', () => {
    expect(
      toColorNotesPayload({ pink: 'Limited stock', navy: 'يتأخر التوصيل' }, [
        'pink',
        'navy',
      ]),
    ).toEqual([
      { colorId: 'navy', note: 'يتأخر التوصيل' },
      { colorId: 'pink', note: 'Limited stock' },
    ]);
  });
});

describe('photo descriptions', () => {
  it('tells generated file names from ones a person wrote', () => {
    for (const name of [
      '64078d9c 9d24 4034 bf54 0e6d9de4b121',
      '64078d9c-9d24-4034-bf54-0e6d9de4b121.png',
      'cmxjbq7l9001h7iybk2l58n62',
      'd41d8cd98f00b204e9800998ecf8427e',
      'IMG_1234',
      'DSC01234.JPG',
      'PXL_20261211_185501234',
      'Screenshot 2026-12-11 at 18.55.01',
      'WhatsApp Image 2026-12-11 at 18.55.01',
      'image (3).png',
      '20261211_185501',
    ]) {
      expect([name, isGeneratedName(name)]).toEqual([name, true]);
    }
    for (const name of [
      'Pink scrub, front',
      'زايرا أسود',
      'زايرا-Zayra – أسود',
      'scrub-set-2024-pink',
      'Zayra 2',
      'beadedface',
      '',
    ]) {
      expect([name, isGeneratedName(name)]).toEqual([name, false]);
    }
  });

  it('counts blank, generated and builder-made descriptions as automatic', () => {
    const colors = ['أسود', 'بيبي بنك'];
    expect(isAutoPhotoAlt('', 'Zayra', colors)).toBe(true);
    expect(isAutoPhotoAlt('IMG_1234', 'Zayra', colors)).toBe(true);
    expect(isAutoPhotoAlt('Zayra', 'Zayra', colors)).toBe(true);
    expect(isAutoPhotoAlt('Zayra – أسود', 'Zayra', colors)).toBe(true);
    expect(isAutoPhotoAlt('Zayra, back view', 'Zayra', colors)).toBe(false);
  });

  it('shows a saved file-name description as the product and its color', () => {
    expect(
      loadedPhotoAlt('64078d9c 9d24 4034 bf54 0e6d9de4b121', 'Zayra', 'أسود'),
    ).toBe('Zayra – أسود');
    expect(loadedPhotoAlt('a777f8c5 01fa 455c', 'Zayra', null)).toBe('Zayra');
    expect(loadedPhotoAlt('Front view', 'Zayra', 'أسود')).toBe('Front view');
    expect(loadedPhotoAlt(null, 'Zayra', 'أسود')).toBe('');
  });
});
