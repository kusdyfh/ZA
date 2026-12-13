/**
 * How a product photo sits in its frame, everywhere on the storefront
 * (client request, Dec 2026). The store's photos are 3:4 portraits of a
 * whole scrub set on white (1088×1446), and square frames that filled
 * themselves (`object-cover`) cut off the neckline and the hems.
 *
 * - Frames are 3:4, the photos' own shape, so a photo fills its frame.
 * - The photo is contained: it is never cropped, whatever shape a later
 *   upload has; the frame's blush shows around it instead.
 * - It is multiplied onto the blush, so its white background takes the
 *   frame's colour rather than showing as a white box. A white garment would
 *   take a blush tint too; give the frame a neutral colour here if white
 *   pieces arrive.
 * - Staff can zoom and move each photo in the admin so a product's photos
 *   match (`PhotoFraming` in @za/shared). `ProductPhoto` draws a photo this
 *   way, its framing included.
 */
export const PRODUCT_PHOTO_ASPECT = 'aspect-[3/4]';
export const PRODUCT_PHOTO_SURFACE = 'bg-brand-blush';
