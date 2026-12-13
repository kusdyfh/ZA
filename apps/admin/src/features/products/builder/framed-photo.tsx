'use client';

import type { ReactNode } from 'react';
import { cn, photoFramingTransform, type PhotoFraming } from '@za/shared';
import { MediaPreview } from './media-preview';

/** The colour of the storefront's photo frames (its `brand-blush`), so a preview here looks as it will there. */
export const STORE_FRAME_COLOUR = 'bg-[#FBEAF0]';

/**
 * A product photo the way the storefront shows it (its `ProductPhoto`): in a
 * 3:4 blush frame, whole, multiplied onto the blush, and zoomed and moved by
 * its framing.
 */
export function FramedPhoto({
  url,
  alt,
  framing,
  className,
  children,
}: {
  url: string;
  alt: string;
  framing?: PhotoFraming | null;
  className?: string;
  /** Drawn over the photo, e.g. badges. */
  children?: ReactNode;
}) {
  return (
    <span
      className={cn(
        'relative block aspect-[3/4] overflow-hidden',
        STORE_FRAME_COLOUR,
        className,
      )}
    >
      <FramedPhotoLayer url={url} alt={alt} framing={framing} />
      {children}
    </span>
  );
}

/**
 * The photo of a frame: a layer covering it, blended onto its colour, that
 * carries the framing. The blend sits on the layer, as on the storefront,
 * because the framing's transform would cut an image's own blend off from
 * the frame.
 */
export function FramedPhotoLayer({
  url,
  alt,
  framing,
  className,
}: {
  url: string;
  alt: string;
  framing?: PhotoFraming | null;
  className?: string;
}) {
  const transform = photoFramingTransform(framing);
  return (
    <span
      className={cn('absolute inset-0 block mix-blend-multiply', className)}
      style={transform ? { transform } : undefined}
    >
      <MediaPreview url={url} alt={alt} className="object-contain" />
    </span>
  );
}
