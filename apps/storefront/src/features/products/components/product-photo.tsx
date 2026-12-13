import Image from 'next/image';
import { cn, photoFramingTransform, type PhotoFraming } from '@za/shared';

/**
 * A product photo in its frame, the way the storefront shows every product
 * photo (see ../photo-frame): whole, multiplied onto the frame's colour, and
 * zoomed and moved by the framing staff gave it in the admin.
 *
 * The frame is the caller's: a positioned box with the photo shape, the
 * frame colour and `overflow-hidden`. This draws a layer that covers it. The
 * blend is on that layer rather than on the image, because a framing's
 * transform makes the layer a stacking context, and an image blending
 * inside one would no longer reach the frame's colour.
 */
export function ProductPhoto({
  src,
  alt,
  sizes,
  framing,
  priority,
  className,
}: {
  src: string;
  alt: string;
  sizes: string;
  /** Absent shows the whole photo. */
  framing?: PhotoFraming | null;
  priority?: boolean;
  /** For the image itself, e.g. a hover zoom. */
  className?: string;
}) {
  const transform = photoFramingTransform(framing);
  return (
    <span
      className="absolute inset-0 block mix-blend-multiply"
      style={transform ? { transform } : undefined}
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={cn('object-contain', className)}
      />
    </span>
  );
}
