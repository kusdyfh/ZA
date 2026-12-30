/**
 * The store's dolls: the cabinet they stand in on the homepage, the
 * prescription written for each, and the doll offered beside a scrub on the
 * scrub's page, for less when the two are bought together.
 *
 * A doll is a normal product that staff tick for the homepage's doll cabinet,
 * and each of its colors is one doll. The words around the dolls and their
 * discount are set on the admin's "Dolls" page. Until a store first saves
 * them it has DEFAULT_DOLL_SETTINGS, which take nothing off. Everything reads
 * them through `normalizeDollSettings`, so settings saved before a field
 * existed still work, with that field's default.
 */
import { isArabicText, nameIn } from './bilingual-name';

/** The lines of a doll's prescription, in the order they are printed. */
export const DOLL_WORD_FIELDS = ['name', 'dose', 'duration', 'note'] as const;
export type DollWordField = (typeof DOLL_WORD_FIELDS)[number];

/** Every text staff can write, from the heading above the cabinet to the offer on a scrub's page. */
export const DOLL_TEXT_FIELDS = [
  'eyebrow',
  'title',
  'pick',
  'slipTitle',
  'nameLabel',
  'doseLabel',
  'dose',
  'durationLabel',
  'duration',
  'noteLabel',
  'note',
  'withScrub',
  'slipButton',
  'soldOut',
  'twinTitle',
  'twinText',
  'friendTitle',
  'friendText',
] as const;
export type DollTextField = (typeof DOLL_TEXT_FIELDS)[number];

/** How long each text may be: what fits its place on a phone. */
export const DOLL_TEXT_LIMITS: Readonly<Record<DollTextField, number>> =
  Object.freeze({
    eyebrow: 60,
    title: 60,
    pick: 50,
    slipTitle: 20,
    nameLabel: 14,
    doseLabel: 14,
    dose: 60,
    durationLabel: 14,
    duration: 60,
    noteLabel: 14,
    note: 60,
    withScrub: 24,
    slipButton: 24,
    soldOut: 30,
    twinTitle: 30,
    twinText: 80,
    friendTitle: 30,
    friendText: 80,
  });

/** How long the words of one doll's own may be. */
export const DOLL_WORD_LIMITS: Readonly<Record<DollWordField, number>> =
  Object.freeze({ name: 30, dose: 60, duration: 60, note: 60 });

/**
 * The texts the dolls can't do without. Left empty, they show their default.
 * Every other text is optional: left empty, it isn't shown at all.
 */
export const DOLL_REQUIRED_TEXTS: ReadonlySet<DollTextField> =
  new Set<DollTextField>([
    'title',
    'slipTitle',
    'withScrub',
    'slipButton',
    'soldOut',
    'twinTitle',
    'friendTitle',
  ]);

/** Staff take off an amount, take off a percentage, or give the price itself. */
export const DOLL_DISCOUNT_KINDS = ['amount', 'percent', 'price'] as const;
export type DollDiscountKind = (typeof DOLL_DISCOUNT_KINDS)[number];

/** The most dinars a discount can be set to; far above any doll's price, it only catches a slip of the hand. */
export const DOLL_DISCOUNT_MAX = 10_000_000;

export interface DollDiscount {
  enabled: boolean;
  kind: DollDiscountKind;
  /** Dinars off, percent off or the price in dinars, by `kind`. A whole number. */
  value: number;
}

/** The words of one doll's own. An empty one shows what all dolls share. */
export type DollWords = Record<DollWordField, string>;

export interface DollSettings {
  /** Whether the homepage shows the cabinet. It also needs a doll to show. */
  cabinetEnabled: boolean;
  /** Whether a scrub's page offers a doll with it. */
  twinEnabled: boolean;
  /** What a doll bought with a scrub costs less. */
  discount: DollDiscount;
  texts: Record<DollTextField, string>;
  /** By the id of the doll's variant. */
  dolls: Record<string, DollWords>;
}

export const DEFAULT_DOLL_SETTINGS = Object.freeze<DollSettings>({
  cabinetEnabled: true,
  twinEnabled: true,
  discount: { enabled: false, kind: 'amount', value: 0 },
  texts: {
    eyebrow: 'جرعتكِ اليومية من الراحة',
    title: 'صيدلية ZA الصغيرة',
    pick: 'اضغطي على دمية حتى تطلع لكِ',
    slipTitle: 'راجيتة',
    nameLabel: 'الاسم',
    doseLabel: 'الجرعة',
    dose: 'حضن بعد كل دوام',
    durationLabel: 'المدة',
    duration: 'طول سنين الكلية',
    noteLabel: 'ملاحظة',
    note: '',
    withScrub: 'ويّا أي سكراب',
    slipButton: 'ضيفيها للسلة',
    soldOut: 'نفدت، ترجع قريبًا',
    twinTitle: 'توأم سكرابكِ',
    twinText: 'دمية بنفس اللون، تنحط ويّاه بنفس الصندوق',
    friendTitle: 'صديقة لسكرابكِ',
    friendText: 'دمية صغيرة تنحط ويّاه بنفس الصندوق',
  },
  dolls: {},
});

/** More dolls than a store will have; the rest of a longer list is dropped. */
const MOST_DOLLS = 200;

function entriesOf(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};
}

/** A text as it is shown and stored: one line, single spaces, nothing at either end. */
export function cleanDollText(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

/** Whether a number can be a discount of that kind. */
export function isDollDiscountValue(
  kind: DollDiscountKind,
  value: unknown,
): value is number {
  if (typeof value !== 'number' || !Number.isInteger(value)) return false;
  // A price of nothing makes the doll a gift with the scrub.
  const least = kind === 'price' ? 0 : 1;
  const most = kind === 'percent' ? 100 : DOLL_DISCOUNT_MAX;
  return value >= least && value <= most;
}

const isDiscountKind = (value: unknown): value is DollDiscountKind =>
  DOLL_DISCOUNT_KINDS.some((kind) => kind === value);

function normalizeDiscount(raw: unknown): DollDiscount {
  const { enabled, kind, value } = entriesOf(raw);
  // A discount that makes no sense takes nothing off, rather than a guess.
  if (!isDiscountKind(kind) || !isDollDiscountValue(kind, value)) {
    return { ...DEFAULT_DOLL_SETTINGS.discount };
  }
  return { enabled: enabled === true, kind, value };
}

function cleanWords(raw: unknown): DollWords {
  const source = entriesOf(raw);
  return {
    name: cleanDollText(source.name),
    dose: cleanDollText(source.dose),
    duration: cleanDollText(source.duration),
    note: cleanDollText(source.note),
  };
}

/** Stored (or incoming) settings as complete ones, tidied as they are shown. */
export function normalizeDollSettings(raw: unknown): DollSettings {
  const source = entriesOf(raw);
  const given = entriesOf(source.texts);
  const texts = { ...DEFAULT_DOLL_SETTINGS.texts };
  for (const field of DOLL_TEXT_FIELDS) {
    if (typeof given[field] !== 'string') continue;
    const text = cleanDollText(given[field]).slice(0, DOLL_TEXT_LIMITS[field]);
    if (text !== '' || !DOLL_REQUIRED_TEXTS.has(field)) texts[field] = text;
  }

  const dolls: DollSettings['dolls'] = {};
  for (const [id, value] of Object.entries(entriesOf(source.dolls)).slice(
    0,
    MOST_DOLLS,
  )) {
    const words = cleanWords(value);
    // Nothing of her own to say: she isn't kept.
    if (DOLL_WORD_FIELDS.every((field) => words[field] === '')) continue;
    for (const field of DOLL_WORD_FIELDS) {
      words[field] = words[field].slice(0, DOLL_WORD_LIMITS[field]);
    }
    dolls[id] = words;
  }

  return {
    cabinetEnabled:
      typeof source.cabinetEnabled === 'boolean'
        ? source.cabinetEnabled
        : DEFAULT_DOLL_SETTINGS.cabinetEnabled,
    twinEnabled:
      typeof source.twinEnabled === 'boolean'
        ? source.twinEnabled
        : DEFAULT_DOLL_SETTINGS.twinEnabled,
    discount: normalizeDiscount(source.discount),
    texts,
    dolls,
  };
}

/** Something about the settings that stops them from being saved. */
export type DollSettingsProblem =
  /** `field` is `texts.<field>`, or `dolls.<id>.<field>` for a doll's own words. */
  | { field: string; problem: 'tooLong'; limit: number }
  /** The number doesn't fit its kind: nothing, a fraction, or over 100 percent. */
  | { field: 'discount.value'; problem: 'invalidDiscount' };

/**
 * Everything wrong with settings about to be saved, each naming its field.
 * Texts are measured once cleaned, as they would be stored. A discount that
 * is off isn't checked: its number may still be missing.
 */
export function dollSettingsProblems(raw: unknown): DollSettingsProblem[] {
  const source = entriesOf(raw);
  const problems: DollSettingsProblem[] = [];
  const { enabled, kind, value } = entriesOf(source.discount);
  if (
    enabled === true &&
    !(isDiscountKind(kind) && isDollDiscountValue(kind, value))
  ) {
    problems.push({ field: 'discount.value', problem: 'invalidDiscount' });
  }
  const texts = entriesOf(source.texts);
  for (const field of DOLL_TEXT_FIELDS) {
    const limit = DOLL_TEXT_LIMITS[field];
    if (cleanDollText(texts[field]).length > limit) {
      problems.push({ field: `texts.${field}`, problem: 'tooLong', limit });
    }
  }
  for (const [id, value] of Object.entries(entriesOf(source.dolls))) {
    const words = cleanWords(value);
    for (const field of DOLL_WORD_FIELDS) {
      const limit = DOLL_WORD_LIMITS[field];
      if (words[field].length > limit) {
        problems.push({
          field: `dolls.${id}.${field}`,
          problem: 'tooLong',
          limit,
        });
      }
    }
  }
  return problems;
}

/** A product as the storefront's product-options address gives it, as far as the dolls need it. */
export interface DollProduct {
  id: string;
  name: string;
  slug: string;
  currency: string;
  variants: {
    id: string;
    colorId: string | null;
    price: string;
    inStock: boolean;
  }[];
  colors: { id: string; name: string; hexCode: string }[];
  /** `colorId: null` shows every color. */
  photos: { url: string; colorId: string | null }[];
}

export interface Doll {
  /** Her variant's: what goes into the cart, and what her own words are kept under. */
  id: string;
  /** Her product's and her color's, in as many languages as the product's is (see `nameIn`). */
  name: string;
  slug: string;
  /** Null when the product has no colors to choose from. */
  color: { id: string; name: string; hex: string } | null;
  price: number;
  currency: string;
  inStock: boolean;
  /** Her color's photos, or the ones that show every color, in the order staff gave them. */
  photoUrls: string[];
}

/** "ZA Doll" in lavender is "ZA Doll Lavender", unless her color is the only one or already in the name. */
function nameWithColor(product: DollProduct, color: string): string {
  if (product.colors.length < 2) return product.name;
  return product.name
    .split('/')
    .map((part) => {
      const name = part.trim();
      const own = nameIn(color, isArabicText(name));
      return name === '' || name.includes(own) ? name : `${name} ${own}`;
    })
    .join(' / ');
}

/** The dolls among the products ticked for the cabinet: one for each color, in the order staff put their photos. */
export function toDolls(products: readonly DollProduct[]): Doll[] {
  return products.flatMap((product) => {
    const { variants, colors, photos } = product;
    return variants
      .filter(
        (variant, index) =>
          variants.findIndex(({ colorId }) => colorId === variant.colorId) ===
          index,
      )
      .map((variant) => {
        const color = colors.find(({ id }) => id === variant.colorId);
        const own = photos.findIndex(
          ({ colorId }) => colorId === variant.colorId,
        );
        const shownOn = own < 0 ? null : variant.colorId;
        const doll: Doll = {
          id: variant.id,
          name: color ? nameWithColor(product, color.name) : product.name,
          slug: product.slug,
          color: color
            ? { id: color.id, name: color.name, hex: color.hexCode }
            : null,
          price: Number(variant.price),
          currency: product.currency,
          inStock: variant.inStock,
          photoUrls: photos
            .filter(({ colorId }) => colorId === shownOn)
            .map(({ url }) => url),
        };
        return { doll, place: own < 0 ? photos.length : own };
      })
      .sort((a, b) => a.place - b.place)
      .map(({ doll }) => doll);
  });
}

/** One printed line of a prescription. */
export interface DollSlipLine {
  field: DollWordField;
  /** Empty when staff left the label out: the text then has the line to itself. */
  label: string;
  text: string;
}

/**
 * What a doll's prescription says: her own words where she has some, else
 * what all dolls share, and her product's name in the language of the heading
 * above the cabinet. A line without a text isn't printed.
 */
export function dollSlipLines(
  { texts, dolls }: Pick<DollSettings, 'texts' | 'dolls'>,
  doll: Pick<Doll, 'id' | 'name'>,
): DollSlipLine[] {
  const own = dolls[doll.id];
  const name = nameIn(doll.name, isArabicText(texts.title));
  return DOLL_WORD_FIELDS.map((field) => ({
    field,
    label: texts[`${field}Label` as const],
    text: own?.[field] || (field === 'name' ? name : texts[field]),
  })).filter((line) => line.text !== '');
}

/** The smallest note there is. */
const SMALLEST_NOTE = 250;

/**
 * What a doll costs when she is bought with a scrub: never more than her
 * price and never less than nothing. A percentage rarely comes out at a price
 * that can be paid in cash, so it goes to the nearest 250 dinars.
 */
export function dollPriceWithScrub(
  price: number,
  { enabled, kind, value }: DollDiscount,
): number {
  if (!enabled) return price;
  let reduced = value;
  if (kind === 'amount') reduced = price - value;
  if (kind === 'percent') {
    reduced =
      Math.round((price * (100 - value)) / 100 / SMALLEST_NOTE) * SMALLEST_NOTE;
  }
  return Math.min(price, Math.max(0, reduced));
}

/** A line of a cart or an order, as far as the dolls' discount goes. */
export interface DollSavingsLine {
  isDoll: boolean;
  unitPrice: number;
  quantity: number;
}

/**
 * What comes off each line: one doll is cheaper for every scrub bought, so a
 * single scrub doesn't discount a whole shelf of them. The dolls that save
 * the most come first. Whatever isn't a doll counts as a scrub.
 */
export function dollSavings(
  lines: readonly DollSavingsLine[],
  discount: DollDiscount,
): number[] {
  const savings = lines.map(() => 0);
  let scrubs = lines.reduce(
    (count, line) => count + (line.isDoll ? 0 : line.quantity),
    0,
  );
  const dolls = lines
    .map((line, index) => ({
      index,
      quantity: line.quantity,
      saving: line.isDoll
        ? line.unitPrice - dollPriceWithScrub(line.unitPrice, discount)
        : 0,
    }))
    .filter(({ saving }) => saving > 0)
    .sort((a, b) => b.saving - a.saving);
  for (const { index, quantity, saving } of dolls) {
    const cheaper = Math.min(scrubs, quantity);
    savings[index] = Math.round(saving * cheaper * 100) / 100;
    scrubs -= cheaper;
  }
  return savings;
}
