/**
 * How a product photo sits in its frame (client request, Dec 2026). The
 * storefront shows every product photo whole, in a 3:4 frame. Photos taken
 * at different distances then show the piece at different sizes, so staff
 * can zoom each photo in or out and move it until a product's photos match.
 *
 * A framing scales the whole photo about the frame's centre, then shifts it
 * by a share of the frame's width and height. Because it is measured in the
 * frame's own terms, the same framing looks the same in a large product
 * photo, a grid card and a small thumbnail.
 */
export interface PhotoFraming {
  /** 1 shows the whole photo; 2 shows it twice as large; 0.5 at half size. */
  zoom: number;
  /** How far the photo moves right (+) or left (−), in % of the frame's width. */
  offsetX: number;
  /** How far the photo moves down (+) or up (−), in % of the frame's height. */
  offsetY: number;
}

export const PHOTO_ZOOM_MIN = 0.5;
export const PHOTO_ZOOM_MAX = 3;

/**
 * The furthest a photo can move each way, in % of its frame: enough, at the
 * largest zoom, to bring any edge of the photo to the frame's edge.
 */
export const PHOTO_OFFSET_LIMIT = 100;

export const DEFAULT_PHOTO_FRAMING: Readonly<PhotoFraming> = Object.freeze({
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
});

/**
 * How far a photo at this zoom may move each way, in % of its frame. Its
 * centre always stays inside the frame. Zoomed in, it may move further, as
 * far as it takes to bring its edge to the frame's edge.
 */
export function maxPhotoOffset(zoom: number): number {
  return Math.min(PHOTO_OFFSET_LIMIT, Math.max(50, (zoom - 1) * 50));
}

/**
 * The framing with its zoom and offsets kept within the limits above, the
 * zoom rounded to 1% and the offsets to 0.1% of the frame. A value that
 * isn't a number takes the default's.
 */
export function clampPhotoFraming(framing: PhotoFraming): PhotoFraming {
  const zoom = round(
    clamp(
      numberOr(framing.zoom, DEFAULT_PHOTO_FRAMING.zoom),
      PHOTO_ZOOM_MIN,
      PHOTO_ZOOM_MAX,
    ),
    2,
  );
  const limit = maxPhotoOffset(zoom);
  return {
    zoom,
    offsetX: round(clamp(numberOr(framing.offsetX, 0), -limit, limit), 1),
    offsetY: round(clamp(numberOr(framing.offsetY, 0), -limit, limit), 1),
  };
}

/**
 * A framing read from the API or a form, made safe to use: missing parts take
 * the default's, the rest is clamped. A photo saved before framings existed
 * has none, and shows whole.
 */
export function normalizePhotoFraming(
  framing?: Partial<PhotoFraming> | null,
): PhotoFraming {
  return clampPhotoFraming({
    zoom: framing?.zoom ?? DEFAULT_PHOTO_FRAMING.zoom,
    offsetX: framing?.offsetX ?? DEFAULT_PHOTO_FRAMING.offsetX,
    offsetY: framing?.offsetY ?? DEFAULT_PHOTO_FRAMING.offsetY,
  });
}

export function isDefaultPhotoFraming(framing?: PhotoFraming | null): boolean {
  return (
    !framing ||
    (framing.zoom === DEFAULT_PHOTO_FRAMING.zoom &&
      framing.offsetX === 0 &&
      framing.offsetY === 0)
  );
}

/**
 * The CSS transform that places a photo by its framing, for a layer that
 * covers the frame and shows the photo contained in it. Undefined for the
 * default framing, which needs none.
 */
export function photoFramingTransform(
  framing?: Partial<PhotoFraming> | null,
): string | undefined {
  const { zoom, offsetX, offsetY } = normalizePhotoFraming(framing);
  if (isDefaultPhotoFraming({ zoom, offsetX, offsetY })) return undefined;
  return `translate(${offsetX}%, ${offsetY}%) scale(${zoom})`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** Rounded to `digits` decimals, never -0 (it would print as "-0%"). */
function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor + 0;
}
