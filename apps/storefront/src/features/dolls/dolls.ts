import {
  isArabicText,
  nameIn,
  toDolls,
  type Doll,
  type DollProduct,
  type DollSettings,
} from '@za/shared';
import { joinPhotoNames, photoNameOf } from '@/features/box/outfit-photos';
import { boxWords } from '@/features/box/words';

/** A doll with the photos her pictures are drawn from (features/box/outfit-photos.ts). */
export interface ShownDoll extends Omit<Doll, 'photoUrls'> {
  photos: string;
}

/** The dolls that can be shown: those with a photo. */
export function toShownDolls(products: readonly DollProduct[]): ShownDoll[] {
  return toDolls(products).flatMap(({ photoUrls, ...doll }) => {
    const names = photoUrls
      .map(photoNameOf)
      .filter((name): name is string => name !== null);
    return names.length > 0
      ? [{ ...doll, photos: joinPhotoNames([...new Set(names)]) }]
      : [];
  });
}

/** What the tag on her shelf says: the name staff gave her, else her color, else her product. */
export function tagOf(
  doll: ShownDoll,
  { texts, dolls }: Pick<DollSettings, 'texts' | 'dolls'>,
): string {
  const isArabic = isArabicText(texts.title);
  return (
    dolls[doll.id]?.name || nameIn(doll.color?.name ?? doll.name, isArabic)
  );
}

/** What a doll costs, as her prescription and her card say it. */
export function priceOf(
  amount: number,
  currency: string,
  isArabic: boolean,
): string {
  if (amount === 0) return isArabic ? 'هدية' : 'a gift';
  return boxWords(isArabic).price(amount, currency);
}

/** As many dolls as three shelves hold. */
export const MOST_IN_CABINET = 12;

/** The dolls the cabinet has room for. One who was asked for takes the last place if she would be left out. */
export function shownInCabinet(
  dolls: readonly ShownDoll[],
  askedId: string | null,
): ShownDoll[] {
  const shown = dolls.slice(0, MOST_IN_CABINET);
  const asked = dolls.find(({ id }) => id === askedId);
  if (asked && !shown.includes(asked)) shown[shown.length - 1] = asked;
  return shown;
}

/** Three on a shelf, or four once there are more than six, spread as evenly as they go. */
export function toShelves<T>(dolls: readonly T[]): T[][] {
  const perShelf = dolls.length > 6 ? 4 : 3;
  const shelves: T[][] = [];
  let left = dolls;
  for (let more = Math.ceil(dolls.length / perShelf); more > 0; more--) {
    const count = Math.ceil(left.length / more);
    shelves.push(left.slice(0, count));
    left = left.slice(count);
  }
  return shelves;
}

/** A scrub's color. `hex` is missing until the store's colors have loaded. */
export interface ScrubColor {
  id: string;
  hex?: string;
}

/** Two colors nobody would tell apart, entered twice in the store's list. */
const SAME = 20;

/**
 * The doll to offer with a scrub: the one in its color, else the one that
 * comes nearest to it. A doll that is sold out isn't offered. Null when none
 * is left.
 */
export function matchDoll(
  dolls: readonly ShownDoll[],
  scrub: ScrubColor | null,
): { doll: ShownDoll; isSameColor: boolean } | null {
  let nearest: { doll: ShownDoll; distance: number } | null = null;
  for (const doll of dolls) {
    if (!doll.inStock) continue;
    const distance = distanceOf(doll, scrub);
    if (!nearest || distance < nearest.distance) nearest = { doll, distance };
  }
  return (
    nearest && { doll: nearest.doll, isSameColor: nearest.distance <= SAME }
  );
}

function distanceOf({ color }: ShownDoll, scrub: ScrubColor | null): number {
  if (!color || !scrub) return Infinity;
  if (color.id === scrub.id) return 0;
  return scrub.hex ? colorDistance(color.hex, scrub.hex) : Infinity;
}

/** How unlike two colors look, from 0 to about 765 (the "redmean" formula). */
function colorDistance(a: string, b: string): number {
  const [redA, greenA, blueA] = channelsOf(a);
  const [redB, greenB, blueB] = channelsOf(b);
  const red = (redA + redB) / 2;
  return Math.sqrt(
    (2 + red / 256) * (redA - redB) ** 2 +
      4 * (greenA - greenB) ** 2 +
      (2 + (255 - red) / 256) * (blueA - blueB) ** 2,
  );
}

/** Of a color written "#rrggbb", the only way the store keeps them. */
function channelsOf(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}
