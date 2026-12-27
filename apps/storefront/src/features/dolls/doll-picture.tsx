'use client';

import { useState } from 'react';
import Image from 'next/image';
import { cn } from '@za/shared';
import { PICTURE_PIXELS, pictureUrl } from '@/features/box/outfit-photos';

/** A doll as she stands on her shelf. Her name is written beside her, so the picture has none. */
export function ShelfDoll({
  photos,
  className,
}: {
  photos: string;
  className?: string;
}) {
  return (
    <Image
      src={pictureUrl('shelf', photos)}
      {...PICTURE_PIXELS.shelf}
      alt=""
      unoptimized
      draggable={false}
      className={className}
    />
  );
}

/** The same doll, large. The small picture, already there, stands in for her until this one has come. */
export function LargeDoll({
  photos,
  alt,
  className,
}: {
  photos: string;
  alt: string;
  className?: string;
}) {
  const [isLoaded, setLoaded] = useState(false);
  return (
    <span className={cn('relative block', className)}>
      <Image
        src={pictureUrl('doll', photos)}
        {...PICTURE_PIXELS.doll}
        alt={alt}
        unoptimized
        draggable={false}
        onLoad={() => setLoaded(true)}
        className={cn('block h-auto w-full', !isLoaded && 'opacity-0')}
      />
      {!isLoaded && (
        <ShelfDoll photos={photos} className="absolute inset-0 h-full w-full" />
      )}
    </span>
  );
}
