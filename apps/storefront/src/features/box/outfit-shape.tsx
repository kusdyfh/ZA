import type { CSSProperties } from 'react';
import type { OutfitPictureSize } from './outfit-photos';

/** The part of the drawing each picture shows (OUTFIT_PICTURE_PIXELS). */
const VIEW: Record<OutfitPictureSize, string> = {
  rail: '0 0 246 420',
  box: '28 2 190 257',
};

/** A plain outfit in its color, for when its picture can't be had. */
export function OutfitShape({
  size,
  hex,
  className,
  style,
}: {
  size: OutfitPictureSize;
  hex: string | undefined;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      viewBox={VIEW[size]}
      aria-hidden="true"
      fill={hex ?? '#cf7ba1'}
      stroke="rgba(36,31,35,.3)"
      strokeWidth="2"
      strokeLinejoin="round"
      className={className}
      style={style}
    >
      <path d="M74 192h98l14 210h-54l-9-166-9 166H60Z" />
      <path d="m98 6 25 36 25-36 30 10c12 5 18 14 23 28l15 46-30 12-12-24 2 114H70l2-114-12 24-30-12 15-46c5-14 11-23 23-28Z" />
    </svg>
  );
}
