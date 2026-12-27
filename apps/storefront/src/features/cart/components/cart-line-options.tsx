import { cn } from '@za/shared';
import type { CartLineItem } from '../types';

/**
 * The color and size of a cart line, under its product's name. Staff often
 * write them in Arabic, so each takes its own direction while the line keeps
 * the page's.
 */
export function CartLineOptions({
  item: { colorName, colorHex, sizeLabel },
  className,
}: {
  item: CartLineItem;
  className?: string;
}) {
  if (!colorName && !sizeLabel) return null;

  return (
    <p
      className={cn('text-brand-ink text-sm dark:text-neutral-300', className)}
    >
      {colorName && (
        <>
          {/* The outline is for colors as pale as the page. */}
          <span
            aria-hidden="true"
            className="ring-brand-ink/25 me-[.45em] inline-block h-[.8em] w-[.8em] rounded-full align-[-.05em] ring-1 ring-inset dark:ring-neutral-500"
            style={{ backgroundColor: colorHex ?? undefined }}
          />
          <span dir="auto">{colorName}</span>
        </>
      )}
      {colorName && sizeLabel && <span aria-hidden="true"> · </span>}
      {sizeLabel && <span dir="auto">{sizeLabel}</span>}
    </p>
  );
}

/** A line's full name, for a label that can't show the color: "Scrub top, Navy, M". */
export function cartLineName({
  productName,
  colorName,
  sizeLabel,
}: CartLineItem): string {
  return [productName, colorName, sizeLabel].filter(Boolean).join(', ');
}
