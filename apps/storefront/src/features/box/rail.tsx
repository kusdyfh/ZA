'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import Image from 'next/image';
import { cn } from '@za/shared';
import { useDragScroll } from '@/components/brand/use-drag-scroll';
import { OUTFIT_PICTURE_PIXELS, outfitPictureUrl } from './outfit-photos';
import { OutfitShape } from './outfit-shape';
import { nameIn, type Outfit, type RailOutfit } from './outfits';
import type { BoxWords } from './words';

/** How long the message about a full box stays. */
const NOTICE_MS = 4500;

/**
 * The clothes rail above the box: a hanger for each outfit, empty while its
 * outfit is in the box. It scrolls sideways where the hangers don't all fit,
 * by swiping or by dragging with the mouse.
 */
export function Rail({
  items,
  packedIds,
  limit,
  isArabic,
  words,
  onPick,
}: {
  items: readonly RailOutfit[];
  packedIds: ReadonlySet<string>;
  /** How many pieces the box holds. */
  limit: number;
  isArabic: boolean;
  words: BoxWords;
  /** False when the box has no room. */
  onPick: (outfit: Outfit) => boolean;
}) {
  const { ref, isDragging, handlers } = useDragScroll<HTMLDivElement>();
  const [isFull, setFull] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function onTap(outfit: Outfit, event: MouseEvent<HTMLButtonElement>) {
    window.clearTimeout(timer.current);
    const hasRoom = onPick(outfit);
    setFull(!hasRoom);
    if (hasRoom) return;
    timer.current = window.setTimeout(() => setFull(false), NOTICE_MS);
    shake(event.currentTarget);
  }

  return (
    <div className="relative z-10">
      <div
        ref={ref}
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
                    onClick={(event) => onTap(outfit, event)}
                    onPointerEnter={preload}
                    onPointerDown={preload}
                    onFocus={preload}
                    className="focus-visible:outline-brand-plum rounded-brand-sm ease-brand group pointer-events-auto relative block h-full w-full origin-[50%_0.6rem] transition-transform duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 active:scale-[.98] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:rotate-[1.8deg]"
                  >
                    <Hanger />
                    <RailPicture outfit={outfit} isPacked={isPacked} />
                    <span
                      aria-hidden="true"
                      className="rounded-brand-sm bg-brand-paper text-brand-ink shadow-brand-tight ease-brand pointer-events-none absolute left-1/2 top-[12.25rem] hidden -translate-x-1/2 translate-y-1 whitespace-nowrap px-3 py-1.5 text-center text-xs opacity-0 transition-[transform,opacity] duration-200 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:transition-opacity lg:block [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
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
          isFull ? 'opacity-100' : 'opacity-0',
        )}
      >
        {isFull && (
          <span className="rounded-brand-md bg-brand-ink text-brand-paper shadow-brand-soft px-4 py-2.5 text-center text-sm font-medium">
            {words.full(limit)}
          </span>
        )}
      </p>
    </div>
  );
}

function RailPicture({
  outfit: { photos, color },
  isPacked,
}: {
  outfit: Outfit;
  isPacked: boolean;
}) {
  const [isMissing, setMissing] = useState(false);
  const className = cn(
    'absolute left-1/2 top-8 h-[10.4rem] w-auto max-w-none -translate-x-1/2 motion-reduce:transition-opacity',
    // Down towards the box when it goes in; back up on its hanger faster.
    isPacked
      ? 'translate-y-28 scale-[.82] opacity-0 transition-[transform,opacity] duration-500 ease-[cubic-bezier(.77,0,.175,1)]'
      : 'ease-brand transition-[transform,opacity] duration-300',
  );
  if (isMissing) {
    return <OutfitShape size="rail" hex={color?.hex} className={className} />;
  }
  return (
    <Image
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
function Hanger() {
  return (
    <svg
      viewBox="0 0 52 54"
      fill="none"
      aria-hidden="true"
      className="absolute left-1/2 top-0.5 h-[54px] w-[52px] -translate-x-1/2"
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

/** No room: the hanger shakes its head. */
function shake(hanger: HTMLElement) {
  if (
    typeof hanger.animate !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }
  hanger.animate(
    [0, -5, 4, -3, 2, 0].map((turn) => ({ transform: `rotate(${turn}deg)` })),
    { duration: 420, easing: 'ease-out' },
  );
}
