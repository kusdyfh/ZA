import { zoomFraming } from '@/components/photo-framing/framing-math';
import { pictureFramingRules, type PictureSize } from './picture-framing';

/** A phone screenshot of a post, as staff upload it. */
const SCREENSHOT: PictureSize = { width: 1290, height: 2796 };
const LANDSCAPE: PictureSize = { width: 1600, height: 900 };

/** Where the picture's edges are, in % of the square: 0 is its left or top, 100 its right or bottom. */
function edgesOf(
  { width, height }: PictureSize,
  framing: { zoom: number; offsetX: number; offsetY: number },
) {
  const across = framing.zoom * 100;
  const down = (across * height) / width;
  return {
    left: 50 + framing.offsetX - across / 2,
    right: 50 + framing.offsetX + across / 2,
    top: 50 + framing.offsetY - down / 2,
    bottom: 50 + framing.offsetY + down / 2,
  };
}

function covers(size: PictureSize, framing: Parameters<typeof edgesOf>[1]) {
  const { left, right, top, bottom } = edgesOf(size, framing);
  return left <= 0 && right >= 100 && top <= 0 && bottom >= 100;
}

const SHAPES: PictureSize[] = [
  SCREENSHOT,
  LANDSCAPE,
  { width: 1290, height: 1691 },
  { width: 1290, height: 1295 },
  { width: 1080, height: 1350 },
  { width: 1080, height: 1080 },
  { width: 1919, height: 1080 },
  { width: 1000, height: 4000 },
];

describe('pictureFramingRules', () => {
  it.each(SHAPES)(
    'fills the square with a $width × $height picture',
    (size) => {
      const { fill, clamp } = pictureFramingRules(size);

      expect(covers(size, fill)).toBe(true);
      expect(clamp(fill)).toEqual(fill);
      // Only just: its shorter side is less than 1% too long.
      const { left, right, top, bottom } = edgesOf(size, fill);
      expect(Math.min(right - left, bottom - top)).toBeLessThan(101);
    },
  );

  it.each(SHAPES)('shows a $width × $height picture whole', (size) => {
    const { whole, clamp } = pictureFramingRules(size);
    const { left, right, top, bottom } = edgesOf(size, whole);

    expect(Math.min(left, top)).toBeGreaterThanOrEqual(-1e-9);
    expect(Math.max(right, bottom)).toBeLessThanOrEqual(100 + 1e-9);
    expect(clamp(whole)).toEqual(whole);
  });

  it.each(SHAPES)(
    'never leaves a gap by moving a $width × $height picture that fills the square',
    (size) => {
      const { fill, zoomMax, clamp } = pictureFramingRules(size);

      for (const zoom of [fill.zoom, fill.zoom * 1.37, zoomMax]) {
        for (const far of [-5000, 5000]) {
          const moved = clamp({ zoom, offsetX: far, offsetY: far });
          expect(covers(size, moved)).toBe(true);
        }
      }
    },
  );

  it('moves a screenshot up and down to any part of it, but not sideways', () => {
    const { fill, clamp } = pictureFramingRules(SCREENSHOT);

    expect(fill).toEqual({ zoom: 1, offsetX: 0, offsetY: 0 });
    // 216.7% as tall as the square: 58.3% of it is out of view each way.
    expect(clamp({ ...fill, offsetX: 20, offsetY: 90 })).toEqual({
      zoom: 1,
      offsetX: 0,
      offsetY: 58.3,
    });
  });

  it('keeps a side shorter than the square in its middle', () => {
    const { clamp } = pictureFramingRules(SCREENSHOT);

    expect(clamp({ zoom: 0.8, offsetX: 7, offsetY: 30 })).toEqual({
      zoom: 0.8,
      offsetX: 0,
      offsetY: 30,
    });
  });

  it('zooms from the whole picture to three times as close as filling the square', () => {
    expect(pictureFramingRules(SCREENSHOT)).toMatchObject({
      zoomMin: 0.46,
      zoomMax: 3,
      zoomUnit: 1,
    });
    const landscape = pictureFramingRules(LANDSCAPE);
    expect(landscape).toMatchObject({
      zoomMin: 1,
      zoomMax: 5.34,
      zoomUnit: 1.78,
    });
    expect(zoomFraming(landscape.fill, 99, landscape).zoom).toBe(5.34);
    expect(zoomFraming(landscape.fill, 0.01, landscape).zoom).toBe(1);
  });
});
