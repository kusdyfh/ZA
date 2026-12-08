'use client';

import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from '@za/shared';
import { useMessages } from '@/lib/i18n';
import { productMessages } from '../messages';

const STOREFRONT_URL = (
  process.env.NEXT_PUBLIC_STOREFRONT_URL ?? 'http://localhost:3000'
).replace(/\/$/, '');

/**
 * Where to load a product image from in the admin. Uploaded images have a full
 * address; seeded ones are paths into the storefront's own files
 * (`/products/zayra-scrub/…`), which only the storefront serves.
 */
export function mediaSrc(url: string): string {
  return url.startsWith('/') && !url.startsWith('//')
    ? `${STOREFRONT_URL}${url}`
    : url;
}

/** An admin preview of a product image, with a clear placeholder when it can't be loaded. */
export function MediaPreview({
  url,
  alt,
  className,
}: {
  url: string;
  alt: string;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const t = useMessages(productMessages).preview;
  if (!url || failedUrl === url) {
    return (
      <div
        className={cn(
          'flex h-full w-full flex-col items-center justify-center gap-1 text-xs text-neutral-500',
          className,
        )}
      >
        <ImageOff className="h-6 w-6" aria-hidden="true" />
        {url ? t.cantLoad : t.noImage}
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- admin preview of an arbitrary uploaded URL
    <img
      src={mediaSrc(url)}
      alt={alt}
      onError={() => setFailedUrl(url)}
      className={cn('h-full w-full', className)}
    />
  );
}
