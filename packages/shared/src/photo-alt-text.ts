/**
 * Image descriptions (alt text) for product photos — shared by the admin,
 * which fills them in, and the storefront, which reads them to screen
 * readers and search engines.
 */

const DEVICE_DEFAULT_NAME =
  /^(img|dsc[nf]?|dcim|pxl|mvimg|vid|photo|image|pic|picture|scan|screenshot|screen shot|whatsapp image)[\s_\-(]*\d/i;

/**
 * True for a name that a camera, a phone or a tool made up rather than a
 * person, so it says nothing about the photo: a UUID or hash
 * ("64078d9c 9d24 4034 bf54 0e6d9de4b121"), a database id
 * ("cmxjbq7l9001h7iybk2l58n62"), digits only ("20261211_1855"), or a
 * device default ("IMG_1234", "Screenshot 2026-12-11 at 18.55"). A file
 * extension is ignored. Blank is not generated: callers treat it as missing.
 */
export function isGeneratedName(value: string): boolean {
  const name = value.trim().replace(/\.[a-z0-9]{2,5}$/i, '');
  if (!name) return false;
  if (!/\p{L}/u.test(name)) return true;
  const compact = name.replace(/[\s_.-]+/g, '');
  const digits = (compact.match(/\d/g) ?? []).length;
  if (compact.length >= 8 && /^[0-9a-f]+$/i.test(compact) && digits >= 2) {
    return true;
  }
  if (DEVICE_DEFAULT_NAME.test(name)) return true;
  const letters = (name.match(/[a-z]/gi) ?? []).length;
  return /^[a-z0-9]{16,}$/i.test(name) && digits >= 3 && letters >= 3;
}

/** "Zayra – Black": what a product photo shows, from the product and the photo's color. */
export function defaultPhotoAlt(
  productName: string,
  colorName?: string | null,
): string {
  const product = productName.trim();
  const color = colorName?.trim();
  return color ? `${product} – ${color}` : product;
}

/** The photo's own description, unless it is blank or a generated file name. */
export function photoAltText(
  altText: string | null | undefined,
  productName: string,
  colorName?: string | null,
): string {
  const own = altText?.trim();
  return own && !isGeneratedName(own)
    ? own
    : defaultPhotoAlt(productName, colorName);
}
