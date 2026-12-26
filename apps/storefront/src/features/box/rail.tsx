'use client';

import { useState, type PointerEvent } from 'react';
import Image from 'next/image';
import { cn } from '@za/shared';
import { useDragScroll } from '@/components/brand/use-drag-scroll';
import { OUTFIT_PICTURE_PIXELS, outfitPictureUrl } from './outfit-photos';
import { OutfitShape } from './outfit-shape';
import { nameIn, type Outfit, type RailOutfit } from './outfits';
import type { BoxWords } from './words';

/**
 * The clothes rail above the box: a hanger for each outfit, empty while its
 * outfit is in the box or on its way. It scrolls sideways where the hangers
 * don't all fit, by swiping or by dragging with the mouse.
 */
export function Rail({
  items,
  packedIds,
  awayIds,
  wantedId,
  notice,
  isArabic,
  words,
  onTap,
  onDown,
}: {
  items: readonly RailOutfit[];
  packedIds: ReadonlySet<string>;
  /** Outfits between the rail and the box (use-moves.ts). */
  awayIds: ReadonlySet<string>;
  /** The outfit whose hanger is about to get it back. */
  wantedId: string | null;
  notice: string | null;
  isArabic: boolean;
  words: BoxWords;
  onTap: (outfit: Outfit) => void;
  /** Pressed on an outfit that hangs here: it may be about to be carried off. */
  onDown: (event: PointerEvent<HTMLElement>, outfit: Outfit) => void;
}) {
  const { ref, isDragging, handlers } = useDragScroll<HTMLDivElement>();

  return (
    <div className="relative z-10">
      <div
        ref={ref}
        data-rail
        {...handlers}
        className={cn(
          'overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
          // Room under the outfits for their price tags, over the box's edge.
          'lg:pointer-events-none lg:-mb-16 lg:pb-16',
          isDragging && 'cursor-grabbing',
        )}
      >
        {/* The rail itself, as long as its hangers need. */}
        <div className="relative w-max min-w-full before:absolute before:inset-x-0 before:top-2.5 before:h-[9px] before:rounded-full before:bg-[linear-gradient(#fff_0,#f3d5e0_18%,#c98ca6_52%,#8f4d69_86%,#a9647f_100%)] before:shadow-[0_5px_8px_rgba(58,10,32,.18)] lg:before:inset-x-2">
          <ul
            aria-label={words.rail}
            className="relative flex h-[12.5rem] px-3 lg:px-6"
          >
            {items.map(({ product, outfit }) => {
              const isPacked = packedIds.has(outfit.id);
              const isAway = awayIds.has(outfit.id);
              const isHanging = !isPacked && !isAway;
              const name = nameIn(product.name, isArabic);
              const color = outfit.color && nameIn(outfit.color.name, isArabic);
              const prices = outfit.sizes.map((size) => size.price);
              const least = Math.min(...prices);
              const amount = words.price(least, product.currency);
              const price =
                Math.max(...prices) > least ? words.from(amount) : amount;
              const preload = () => preloadPicture(outfit.photos);
              return (
                <li
                  key={outfit.id}
                  // On a phone the last one in view is cut in half: there is more to pull in.
                  className="w-[min(21vw,5.6rem)] max-w-[7rem] shrink-0 grow first:ms-auto last:me-auto lg:w-[4.7rem]"
                >
                  <button
                    type="button"
                    aria-pressed={isPacked}
                    aria-label={[name, color, price]
                      .filter(Boolean)
                      .join(isArabic ? '، ' : ', ')}
                    onClick={() => onTap(outfit)}
                    onPointerEnter={preload}
                    onPointerDown={(event) => {
                      preload();
                      if (isHanging) onDown(event, outfit);
                    }}
                    onFocus={preload}
                    className={cn(
                      'focus-visible:outline-brand-plum rounded-brand-sm ease-brand group pointer-events-auto relative block h-full w-full origin-[50%_0.6rem] select-none transition-transform duration-300 [-webkit-touch-callout:none] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 motion-reduce:transition-none',
                      isHanging &&
                        'cursor-grab active:scale-[.98] [@media(hover:hover)_and_(pointer:fine)]:hover:rotate-[1.8deg]',
                      isAway && 'cursor-grabbing',
                    )}
                  >
                    <Hanger isWanted={wantedId === outfit.id} />
                    <RailPicture
                      outfit={outfit}
                      isPacked={isPacked}
                      isAway={isAway}
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        'rounded-brand-sm bg-brand-paper text-brand-ink shadow-brand-tight ease-brand pointer-events-none absolute left-1/2 top-[12.25rem] hidden -translate-x-1/2 translate-y-1 whitespace-nowrap px-3 py-1.5 text-center text-xs opacity-0 transition-[transform,opacity] duration-200 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:transition-opacity [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100',
                        !isAway && 'lg:block',
                      )}
                    >
                      <span className="block font-semibold">
                        {[name, color].filter(Boolean).join(' ')}
                      </span>
                      <span className="text-brand-plum block">{price}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <p
        role="status"
        className={cn(
          'pointer-events-none absolute inset-x-4 top-[11.5rem] flex justify-center transition-opacity duration-200',
          notice ? 'opacity-100' : 'opacity-0',
        )}
      >
        {notice && (
          <span className="rounded-brand-md bg-brand-ink text-brand-paper shadow-brand-soft px-4 py-2.5 text-center text-sm font-medium">
            {notice}
          </span>
        )}
      </p>
    </div>
  );
}

function RailPicture({
  outfit: { id, photos, color },
  isPacked,
  isAway,
}: {
  outfit: Outfit;
  isPacked: boolean;
  isAway: boolean;
}) {
  const [isMissing, setMissing] = useState(false);
  const className = cn(
    'absolute left-1/2 top-8 h-[10.4rem] w-auto max-w-none -translate-x-1/2 transition-opacity duration-300',
    isPacked && 'opacity-0',
    // At once: the one she sees on its way has just left from here, or arrived.
    isAway && 'invisible',
  );
  if (isMissing) {
    return (
      <OutfitShape
        data-hanger={id}
        size="rail"
        hex={color?.hex}
        className={className}
      />
    );
  }
  return (
    <Image
      data-hanger={id}
      src={outfitPictureUrl('rail', photos)}
      {...OUTFIT_PICTURE_PIXELS.rail}
      alt=""
      unoptimized
      draggable={false}
      onError={() => setMissing(true)}
      className={className}
    />
  );
}

/** The hook over the rail and, once the outfit is gone, the hanger's shoulders. */
function Hanger({ isWanted }: { isWanted: boolean }) {
  return (
    <svg
      viewBox="0 0 52 54"
      fill="none"
      aria-hidden="true"
      className={cn(
        'ease-brand absolute left-1/2 top-0.5 h-[54px] w-[52px] origin-[50%_15%] -translate-x-1/2 transition-transform duration-200 motion-reduce:transition-none',
        isWanted && 'scale-[1.22]',
      )}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {[
        { color: '#7d4059', hook: 3, bar: 3 },
        { color: '#eab9cc', hook: 1.6, bar: 1.5 },
      ].map(({ color, hook, bar }) => (
        <g key={color} stroke={color}>
          <path
            d="M26 39.4V23.1c0-4.4 6.5-5.6 6.5-11.9a6.5 6.3 0 0 0-13 0"
            strokeWidth={hook}
          />
          <path
            d="M26 38c-6 1-20 8-23 11.5h46C46 46 32 39 26 38Z"
            strokeWidth={bar}
          />
        </g>
      ))}
    </svg>
  );
}

/** Asked for before the tap lands, so the outfit doesn't keep the box waiting. */
const asked = new Set<string>();
function preloadPicture(photos: string) {
  if (asked.has(photos)) return;
  asked.add(photos);
  new window.Image().src = outfitPictureUrl('box', photos);
}
