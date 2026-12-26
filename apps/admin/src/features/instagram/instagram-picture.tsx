import { cn, instagramPictureBox, type InstagramFraming } from '@za/shared';

/** The colour of the homepage's squares (its `brand-petal-100`), so a preview here looks as it will there. */
export const INSTAGRAM_SQUARE_COLOUR = 'bg-[#F9D6E1]';

/**
 * An Instagram picture the way the homepage shows it: moved and zoomed by its
 * framing, or filling the square from its middle without one. The square is
 * the caller's, and has to be positioned.
 *
 * It is clipped rather than hidden, where the browser can: hidden content
 * still scrolls, so a screen reader bringing the picture into view would
 * move it in its square.
 */
export function InstagramPicture({
  src,
  alt,
  framing,
}: {
  src: string;
  alt: string;
  framing: InstagramFraming | null;
}) {
  return (
    <span className="pointer-events-none absolute inset-0 block overflow-hidden overflow-clip">
      <span className="absolute block" style={instagramPictureBox(framing)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a file not yet uploaded, or a stored one the API serves as it is */}
        <img
          src={src}
          alt={alt}
          draggable={false}
          className={cn(
            'h-full w-full',
            framing ? 'object-contain' : 'object-cover',
          )}
        />
      </span>
    </span>
  );
}
