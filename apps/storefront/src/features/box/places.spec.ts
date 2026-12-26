import { MAX_PIECES } from './contents';
import { OUTFIT_HEIGHT, OUTFIT_WIDTH, PLACES, type Place } from './places';

/** Where the folded paper starts to cover the outfits, in hundredths of the box's height. */
const PAPER = 62;

/** An outfit's middle and neckline, as it lies. */
const seen = ({ left, top, scale }: Place) => ({
  middle: left + OUTFIT_WIDTH / 2,
  half: (OUTFIT_WIDTH * scale) / 2,
  neck: top + (OUTFIT_HEIGHT * (1 - scale)) / 2,
});

describe('PLACES', () => {
  it('has a place for every outfit a box can hold', () => {
    expect(PLACES).toHaveLength(MAX_PIECES);
    PLACES.forEach((places, index) => expect(places).toHaveLength(index + 1));
  });

  it.each(PLACES.map((places, index) => ({ count: index + 1, places })))(
    'keeps $count within the box, none hidden by the paper or another',
    ({ places }) => {
      const outfits = places.map(seen);
      outfits.forEach(({ middle, half, neck }, index) => {
        expect(middle - half).toBeGreaterThanOrEqual(-3);
        expect(middle + half).toBeLessThanOrEqual(103);
        expect(neck).toBeGreaterThanOrEqual(0);
        expect(neck).toBeLessThan(PAPER - 25);
        // What lies over it leaves its neckline, or a good part of its width, in sight.
        for (const over of outfits.slice(index + 1)) {
          const isClear =
            over.neck - neck >= 5 || Math.abs(over.middle - middle) >= half / 2;
          expect(isClear).toBe(true);
        }
      });
    },
  );
});
