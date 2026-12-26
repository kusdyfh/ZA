'use client';

import Image from 'next/image';
import { Instagram, Play } from 'lucide-react';
import { Heading } from '@za/ui';
import { cn } from '@za/shared';
import { Sparkle } from '@/components/brand';
import type { InstagramPost } from './instagram-posts';

/** The account the section's handle and button open. */
export interface InstagramAccountLink {
  url: string;
  /** "@za_store0" */
  handle: string;
}

interface InstagramSectionProps {
  account: InstagramAccountLink;
  title: string;
  buttonLabel: string;
  /** Added by staff (admin → Instagram); none shows the tiles alone. */
  posts: readonly InstagramPost[];
}

// Static class map — Tailwind's JIT scanner can't detect dynamically
// interpolated `bg-brand-${tone}-100`-style class names, so every tone
// combination must appear as a literal string somewhere in source. The
// grid always has four squares: the posts, then these tiles for any
// left over.
const TILE_TONES = ['rose', 'plum', 'gold', 'plum'] as const;
const TILE_CLASSES: Record<
  (typeof TILE_TONES)[number],
  { bg: string; icon: string }
> = {
  rose: { bg: 'bg-brand-petal-100', icon: 'text-brand-berry' },
  plum: { bg: 'bg-brand-plum-tint', icon: 'text-brand-plum' },
  gold: { bg: 'bg-brand-gold-tint', icon: 'text-brand-berry' },
};

function DecorativeTile({ tone }: { tone: (typeof TILE_TONES)[number] }) {
  return (
    <div
      className={cn(
        'rounded-brand-md flex aspect-square items-center justify-center',
        TILE_CLASSES[tone].bg,
      )}
    >
      <Sparkle className={cn('h-8 w-8', TILE_CLASSES[tone].icon)} />
    </div>
  );
}

function PostTile({ post }: { post: InstagramPost }) {
  return (
    <a
      href={post.permalink}
      target="_blank"
      rel="noopener noreferrer"
      className="rounded-brand-md bg-brand-petal-100 focus-visible:shadow-focus group relative block aspect-square overflow-hidden focus-visible:outline-none"
    >
      <Image
        src={post.imageUrl}
        alt="Instagram post"
        fill
        sizes="(min-width: 1152px) 276px, (min-width: 640px) 25vw, 50vw"
        className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
      />
      {post.isVideo ? (
        <span className="bg-brand-ink/60 text-brand-paper absolute end-2 top-2 rounded-full p-1.5">
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="sr-only">Video</span>
        </span>
      ) : null}
      <span className="sr-only"> (opens Instagram in a new tab)</span>
    </a>
  );
}

/**
 * The homepage's "Follow along" section: the store's Instagram handle, its
 * posts (each opening on Instagram) and a button to the account.
 */
export function InstagramSection({
  account,
  title,
  buttonLabel,
  posts,
}: InstagramSectionProps) {
  const shown = posts.slice(0, TILE_TONES.length);

  return (
    <section className="py-section-y mx-auto max-w-6xl px-4 sm:px-6">
      <div className="mb-8 text-center">
        <a
          href={account.url}
          target="_blank"
          rel="noopener noreferrer"
          className="font-script text-brand-berry hover:text-brand-plum text-2xl underline-offset-4 hover:underline"
        >
          {account.handle}
        </a>
        <Heading
          level={2}
          as="h2"
          dir="auto"
          className="text-brand-ink dark:text-brand-ink"
        >
          {title}
        </Heading>
      </div>
      {shown.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {shown.map((post) => (
            <li key={post.id}>
              <PostTile post={post} />
            </li>
          ))}
          {TILE_TONES.slice(shown.length).map((tone, index) => (
            <li key={`tile-${index}`} aria-hidden="true">
              <DecorativeTile tone={tone} />
            </li>
          ))}
        </ul>
      ) : (
        <div
          className="grid grid-cols-2 gap-3 sm:grid-cols-4"
          aria-hidden="true"
        >
          {TILE_TONES.map((tone, index) => (
            <DecorativeTile key={`${tone}-${index}`} tone={tone} />
          ))}
        </div>
      )}
      <div className="mt-8 flex justify-center">
        <a
          href={account.url}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-brand-pill bg-brand-plum text-brand-paper shadow-brand-tight hover:bg-brand-berry inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold"
        >
          <Instagram className="h-4 w-4" aria-hidden="true" />
          <span dir="auto">{buttonLabel}</span>
          <span className="sr-only">
            {' '}
            ({account.handle}, opens in a new tab)
          </span>
        </a>
      </div>
    </section>
  );
}
