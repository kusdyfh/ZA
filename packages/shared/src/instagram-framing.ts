/**
 * How an Instagram picture sits in its square on the homepage (client
 * request, Dec 2026). Staff upload what they have, often a phone screenshot
 * of the whole post, then move and zoom it until the right part is in the
 * square.
 *
 * It works like a product photo's `PhotoFraming`, except for what zoom 1
 * means: there it is the whole photo, here a picture as wide as the square.
 * The storefront then knows how wide the picture is on screen without
 * knowing its shape, and downloads no more of it than that.
 */
export interface InstagramFraming {
  /** The picture's width, in squares: 1 is as wide as the square, 2 twice as wide. */
  zoom: number;
  /** How far the picture's middle is right (+) or left (−) of the square's, in % of the square. */
  offsetX: number;
  /** How far the picture's middle is below (+) or above (−) the square's, in % of the square. */
  offsetY: number;
}

/**
 * The widest limits any picture needs, up to one ten times as tall as it is
 * wide. The admin's editor, which knows each picture's shape, keeps it
 * within narrower ones.
 */
export const INSTAGRAM_ZOOM_MIN = 0.1;
export const INSTAGRAM_ZOOM_MAX = 10;
export const INSTAGRAM_OFFSET_LIMIT = 1500;

/** A picture's box is this many times as tall as it is wide: taller than any picture. */
const BOX_TALLNESS = 10;

/**
 * A framing read from the API, or null when there is none to use. A picture
 * without one fills the square from its middle.
 */
export function normalizeInstagramFraming(
  value: unknown,
): InstagramFraming | null {
  if (typeof value !== 'object' || value === null) return null;
  const { zoom, offsetX, offsetY } = value as Record<string, unknown>;
  return isWithin(zoom, INSTAGRAM_ZOOM_MIN, INSTAGRAM_ZOOM_MAX) &&
    isWithin(offsetX, -INSTAGRAM_OFFSET_LIMIT, INSTAGRAM_OFFSET_LIMIT) &&
    isWithin(offsetY, -INSTAGRAM_OFFSET_LIMIT, INSTAGRAM_OFFSET_LIMIT)
    ? { zoom, offsetX, offsetY }
    : null;
}

/**
 * The CSS of the box that holds a picture in its square. With a framing the
 * box is as wide as the picture and taller than it, and the picture sits in
 * its middle, whole (`object-fit: contain`). Without one the box is the
 * square, for the picture to fill (`object-fit: cover`).
 *
 * The box is sized rather than scaled by a transform: a transform can leave
 * a hairline of the square's colour along an edge the picture only just
 * reaches.
 */
export function instagramPictureBox(framing: InstagramFraming | null): {
  left: string;
  top: string;
  width: string;
  height: string;
} {
  if (!framing) return { left: '0', top: '0', width: '100%', height: '100%' };
  const width = framing.zoom * 100;
  const height = width * BOX_TALLNESS;
  return {
    left: percent(50 + framing.offsetX - width / 2),
    top: percent(50 + framing.offsetY - height / 2),
    width: percent(width),
    height: percent(height),
  };
}

function isWithin(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && value >= min && value <= max;
}

/** Rounded far below what a screen shows, so 1.1 × 100 doesn't print as 110.00000000000001. */
function percent(value: number): string {
  return `${Math.round(value * 1000) / 1000}%`;
}
