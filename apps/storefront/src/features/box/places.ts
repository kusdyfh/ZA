import { OUTFIT_PICTURE_PIXELS } from './outfit-photos';

/** Where an outfit lies, in hundredths of the box's inside, and how it is turned. */
export interface Place {
  left: number;
  top: number;
  turn: number;
  scale: number;
}

/** An outfit's width in the box, in hundredths of it. */
export const OUTFIT_WIDTH = 66;
/** The same share of the box's height (its inside is 1034 by 1102 units). */
export const OUTFIT_HEIGHT =
  (OUTFIT_WIDTH *
    (OUTFIT_PICTURE_PIXELS.box.height / OUTFIT_PICTURE_PIXELS.box.width)) /
  (1102 / 1034);

/**
 * Outfits in rows, from the back to the front, each row lying over the one
 * behind it. `tops` is where each row's necklines are. The outer outfits lean
 * outwards a little.
 */
function inRows(
  rows: readonly number[],
  tops: readonly number[],
  scale: number,
): Place[] {
  const longest = Math.max(...rows);
  // Rows of different lengths already lie in each other's gaps; equal ones are shifted into them.
  const shift = rows.every((count) => count === longest) ? 0.25 : 0;
  const step = (100 - OUTFIT_WIDTH * scale) / (longest - 1 + 2 * shift);

  return rows.flatMap((count, row) =>
    Array.from({ length: count }, (_, index) => {
      const side = row % 2 === 0 ? -shift : shift;
      const fromMiddle = (index - (count - 1) / 2 + side) * step;
      return {
        left: 50 + fromMiddle - OUTFIT_WIDTH / 2,
        top: tops[row]! - (OUTFIT_HEIGHT * (1 - scale)) / 2,
        turn: fromMiddle / 8,
        scale,
      };
    }),
  );
}

/** The places for one outfit, for two, and so on up to a full box (`MAX_PIECES`). */
export const PLACES: readonly (readonly Place[])[] = [
  // One lies alone in the middle; two or three overlap, each a little askew.
  [{ left: 17, top: 6, turn: 0, scale: 1 }],
  [
    { left: 1, top: 4, turn: -4, scale: 1 },
    { left: 33, top: 10, turn: 4, scale: 1 },
  ],
  [
    { left: -4, top: 1, turn: -6, scale: 0.88 },
    { left: 38, top: 2, turn: 6, scale: 0.88 },
    { left: 17, top: 12, turn: 0, scale: 0.88 },
  ],
  inRows([2, 2], [2, 22], 0.76),
  inRows([3, 2], [1, 23], 0.68),
  inRows([3, 3], [1, 24], 0.66),
  inRows([4, 3], [2, 26], 0.6),
  inRows([3, 2, 3], [0, 16, 32], 0.6),
  inRows([3, 3, 3], [0, 16, 32], 0.58),
  inRows([3, 4, 3], [0, 16, 32], 0.56),
];
