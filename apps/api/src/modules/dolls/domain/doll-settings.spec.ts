import {
  DEFAULT_DOLL_SETTINGS,
  dollPriceWithScrub,
  dollSavings,
  dollSettingsProblems,
  dollSlipLines,
  normalizeDollSettings,
  toDolls,
  type DollDiscount,
  type DollProduct,
} from '@za/shared';

const off = (kind: DollDiscount['kind'], value: number): DollDiscount => ({
  enabled: true,
  kind,
  value,
});

const scrub = (quantity = 1, unitPrice = 60_000) => ({
  isDoll: false,
  unitPrice,
  quantity,
});
const doll = (quantity = 1, unitPrice = 25_000) => ({
  isDoll: true,
  unitPrice,
  quantity,
});

describe('dollPriceWithScrub', () => {
  it.each([
    ['an amount off', off('amount', 5_000), 20_000],
    ['a percentage off', off('percent', 15), 21_250],
    ['a price of its own', off('price', 18_000), 18_000],
    ['a gift', off('price', 0), 0],
    ['a gift, as a percentage', off('percent', 100), 0],
  ])('takes %s', (_what, discount, expected) => {
    expect(dollPriceWithScrub(25_000, discount)).toBe(expected);
  });

  it('takes a percentage to the nearest note a customer can pay with', () => {
    // 12% off 22,000 is 19,360.
    expect(dollPriceWithScrub(22_000, off('percent', 12))).toBe(19_250);
  });

  it('never makes the doll dearer, or cheaper than nothing', () => {
    expect(dollPriceWithScrub(25_000, off('price', 30_000))).toBe(25_000);
    expect(dollPriceWithScrub(25_000, off('amount', 30_000))).toBe(0);
  });

  it('takes nothing off while the discount is off', () => {
    expect(
      dollPriceWithScrub(25_000, { ...off('amount', 5_000), enabled: false }),
    ).toBe(25_000);
  });
});

describe('dollSavings', () => {
  const discount = off('amount', 5_000);

  it('makes one doll cheaper for each scrub', () => {
    expect(dollSavings([scrub(), doll()], discount)).toEqual([0, 5_000]);
    expect(dollSavings([scrub(), doll(3)], discount)).toEqual([0, 5_000]);
    expect(dollSavings([scrub(2), doll(3)], discount)).toEqual([0, 10_000]);
    expect(dollSavings([scrub(), scrub(), doll(3)], discount)).toEqual([
      0, 0, 10_000,
    ]);
  });

  it('takes nothing off a doll on her own', () => {
    expect(dollSavings([doll(2)], discount)).toEqual([0]);
    expect(dollSavings([scrub(2)], discount)).toEqual([0]);
    expect(dollSavings([], discount)).toEqual([]);
  });

  it('starts with the doll that saves the most', () => {
    expect(
      dollSavings([doll(), scrub(), doll(1, 40_000)], off('percent', 20)),
    ).toEqual([0, 0, 8_000]);
  });

  it("doesn't use up a scrub on a doll that saves nothing", () => {
    expect(
      dollSavings(
        [doll(1, 10_000), scrub(), doll(1, 40_000)],
        off('price', 15_000),
      ),
    ).toEqual([0, 0, 25_000]);
  });
});

describe('normalizeDollSettings', () => {
  it.each([
    ['nothing', undefined],
    ['a list', []],
    ['settings with nothing usable', { texts: 5, dolls: 'x', discount: null }],
  ])('gives the defaults for %s', (_what, raw) => {
    expect(normalizeDollSettings(raw)).toEqual(DEFAULT_DOLL_SETTINGS);
  });

  it('keeps what was saved, tidied', () => {
    const settings = normalizeDollSettings({
      cabinetEnabled: false,
      twinEnabled: false,
      discount: { enabled: true, kind: 'percent', value: 20 },
      texts: { title: '  صيدلية   الدمى ', dose: '', slipTitle: ' ' },
      dolls: {
        'doll-1': { name: ' نور ', dose: 'حضنين' },
        'doll-2': { name: '  ' },
      },
    });

    expect(settings).toMatchObject({
      cabinetEnabled: false,
      twinEnabled: false,
      discount: { enabled: true, kind: 'percent', value: 20 },
    });
    expect(settings.texts.title).toBe('صيدلية الدمى');
    // An optional text may be empty; one the slip needs takes its default.
    expect(settings.texts.dose).toBe('');
    expect(settings.texts.slipTitle).toBe(
      DEFAULT_DOLL_SETTINGS.texts.slipTitle,
    );
    expect(settings.dolls).toEqual({
      'doll-1': { name: 'نور', dose: 'حضنين', duration: '', note: '' },
    });
  });

  it('cuts a text that got over its limit', () => {
    const settings = normalizeDollSettings({
      texts: { title: 'x'.repeat(80) },
      dolls: { a: { name: 'y'.repeat(80) } },
    });
    expect(settings.texts.title).toHaveLength(60);
    expect(settings.dolls.a?.name).toHaveLength(30);
  });

  it.each([
    ['an unknown kind', { enabled: true, kind: 'half', value: 5 }],
    ['a missing number', { enabled: true, kind: 'amount' }],
    [
      'more than the whole price',
      { enabled: true, kind: 'percent', value: 120 },
    ],
    ['a negative number', { enabled: true, kind: 'amount', value: -5 }],
    ['a fraction', { enabled: true, kind: 'percent', value: 12.5 }],
  ])('takes nothing off for %s', (_what, discount) => {
    expect(normalizeDollSettings({ discount }).discount.enabled).toBe(false);
  });
});

describe('dollSettingsProblems', () => {
  it('finds nothing wrong with the defaults', () => {
    expect(dollSettingsProblems(DEFAULT_DOLL_SETTINGS)).toEqual([]);
  });

  it('names every text over its limit, and a discount without a number', () => {
    expect(
      dollSettingsProblems({
        discount: { enabled: true, kind: 'amount', value: 0 },
        texts: { slipTitle: 'x'.repeat(21) },
        dolls: { 'doll-1': { note: 'x'.repeat(61) } },
      }),
    ).toEqual([
      { field: 'discount.value', problem: 'invalidDiscount' },
      { field: 'texts.slipTitle', problem: 'tooLong', limit: 20 },
      { field: 'dolls.doll-1.note', problem: 'tooLong', limit: 60 },
    ]);
  });

  it("doesn't ask for the number of a discount that is off", () => {
    expect(
      dollSettingsProblems({
        discount: { enabled: false, kind: 'percent', value: 0 },
      }),
    ).toEqual([]);
  });
});

describe('toDolls', () => {
  const variant = (id: string, colorId: string | null, inStock = true) => ({
    id,
    colorId,
    price: '25000.00',
    inStock,
  });
  const product = (over: Partial<DollProduct>): DollProduct => ({
    id: 'p',
    name: 'دمية ZA / ZA Doll',
    slug: 'za-doll',
    currency: 'IQD',
    variants: [variant('v', null)],
    colors: [],
    photos: [],
    ...over,
  });

  it('makes one doll of each color, in the order of their photos', () => {
    const dolls = toDolls([
      product({
        variants: [
          variant('grey-s', 'grey', false),
          variant('grey-m', 'grey'),
          variant('lavender', 'lav'),
        ],
        colors: [
          { id: 'grey', name: 'رصاصي', hexCode: '#797777' },
          { id: 'lav', name: 'لافندر / Lavender', hexCode: '#b9a3d0' },
        ],
        photos: [
          { url: '/all.jpg', colorId: null },
          { url: '/lavender.jpg', colorId: 'lav' },
          { url: '/lavender-back.jpg', colorId: 'lav' },
        ],
      }),
    ]);

    expect(dolls).toEqual([
      {
        id: 'lavender',
        name: 'دمية ZA لافندر / ZA Doll Lavender',
        slug: 'za-doll',
        color: { id: 'lav', name: 'لافندر / Lavender', hex: '#b9a3d0' },
        price: 25_000,
        currency: 'IQD',
        inStock: true,
        photoUrls: ['/lavender.jpg', '/lavender-back.jpg'],
      },
      // Without a photo of her own she shows the one of every color.
      expect.objectContaining({
        id: 'grey-s',
        name: 'دمية ZA رصاصي / ZA Doll رصاصي',
        inStock: false,
        photoUrls: ['/all.jpg'],
      }),
    ]);
  });

  it('leaves the name alone when the color says nothing new', () => {
    const pink = { id: 'pink', name: 'وردي', hexCode: '#f0a0b4' };
    const grey = { id: 'grey', name: 'رصاصي', hexCode: '#797777' };
    const named = (name: string, colors = [pink]) =>
      toDolls([product({ name, colors, variants: [variant('v', 'pink')] })])[0]!
        .name;
    expect(named('نور')).toBe('نور');
    expect(named('الدمية وردي', [pink, grey])).toBe('الدمية وردي');
    expect(toDolls([product({})])[0]).toMatchObject({
      name: 'دمية ZA / ZA Doll',
      color: null,
      photoUrls: [],
    });
    expect(toDolls([product({ variants: [] })])).toEqual([]);
  });
});

describe('dollSlipLines', () => {
  const lavender = { id: 'doll-1', name: 'دمية ZA لافندر' };

  it('prints what all dolls share, under her own name', () => {
    expect(dollSlipLines(DEFAULT_DOLL_SETTINGS, lavender)).toEqual([
      { field: 'name', label: 'الاسم', text: 'دمية ZA لافندر' },
      { field: 'dose', label: 'الجرعة', text: 'حضن بعد كل دوام' },
      { field: 'duration', label: 'المدة', text: 'طول سنين الكلية' },
    ]);
  });

  it('prints her own words where she has some, and leaves out an empty line', () => {
    const settings = normalizeDollSettings({
      texts: { duration: '', doseLabel: '' },
      dolls: { 'doll-1': { name: 'نور', note: 'لا تنشرها على الحبل' } },
    });
    expect(dollSlipLines(settings, lavender)).toEqual([
      { field: 'name', label: 'الاسم', text: 'نور' },
      { field: 'dose', label: '', text: 'حضن بعد كل دوام' },
      { field: 'note', label: 'ملاحظة', text: 'لا تنشرها على الحبل' },
    ]);
    expect(
      dollSlipLines(settings, { id: 'doll-2', name: 'وردي' })[0]!.text,
    ).toBe('وردي');
  });

  it('names her in the language of the heading above the cabinet', () => {
    const doll = { id: 'doll-1', name: 'دمية ZA / ZA Doll' };
    const nameOn = (title: string) =>
      dollSlipLines(normalizeDollSettings({ texts: { title } }), doll)[0]!.text;
    expect(nameOn('صيدلية ZA')).toBe('دمية ZA');
    expect(nameOn('The ZA pharmacy')).toBe('ZA Doll');
  });
});
