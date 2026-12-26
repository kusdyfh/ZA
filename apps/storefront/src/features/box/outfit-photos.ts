/**
 * The addresses of the outfit pictures the box section draws
 * (`/cutouts/v1/<size>/<photos>`): cut out of the store's own product photos
 * by the route of the same name. Shared by the browser and that route.
 */

/** `rail`: the whole outfit on its hanger. `box`: its top part, folded into the box. */
export const OUTFIT_PICTURE_SIZES = ['rail', 'box'] as const;
export type OutfitPictureSize = (typeof OUTFIT_PICTURE_SIZES)[number];

/** Each picture's own size in pixels, enough for a sharp phone screen. */
export const OUTFIT_PICTURE_PIXELS: Readonly<
  Record<OutfitPictureSize, { width: number; height: number }>
> = {
  rail: { width: 246, height: 420 },
  box: { width: 620, height: 840 },
};

/** A photo's name as the API stores uploads (media-upload.controller.ts). */
const PHOTO_NAME =
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(?:png|jpe?g|webp|gif)$/;
/** Unreserved in an address, so the list reads the same encoded or not. */
const SEPARATOR = '~';
/** Photos tried for one outfit, in the order staff gave them. */
export const MAX_PHOTOS = 4;

/** The uploaded photo's file name, or null for a picture that isn't one of the store's uploads. */
export function photoNameOf(url: string): string | null {
  const [, name] = /\/uploads\/products\/([^/?#]+)$/.exec(url) ?? [];
  return name && PHOTO_NAME.test(name) ? name : null;
}

/** The photos of one color, as an address segment. */
export function joinPhotoNames(names: readonly string[]): string {
  return names.slice(0, MAX_PHOTOS).join(SEPARATOR);
}

/** The photo names in an address segment, or null when any isn't one. */
export function readPhotoNames(segment: string): string[] | null {
  const names = segment.split(SEPARATOR);
  return names.length <= MAX_PHOTOS &&
    names.every((name) => PHOTO_NAME.test(name))
    ? names
    : null;
}

/**
 * Browsers keep a picture for a year. When they are drawn differently, the
 * route moves to a `v2` folder and this address follows.
 */
export function outfitPictureUrl(
  size: OutfitPictureSize,
  photos: string,
): string {
  return `/cutouts/v1/${size}/${photos}`;
}
