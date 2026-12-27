'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Sparkles } from 'lucide-react';
import { cn } from '@za/shared';
import { SWIPE_SURFACE_CLASS, useSwipe } from './use-swipe';
import { useAutoplay } from './use-autoplay';
import { CreepyLink } from './creepy-link';
import {
  PRODUCT_PHOTO_ASPECT,
  PRODUCT_PHOTO_SURFACE,
} from '@/features/products/photo-frame';
import { ProductPhoto } from '@/features/products/components/product-photo';
import type { Product } from '@/features/products/types';
import { Logo } from './logo';
import { PaperPrint } from './paper-print';
import { DoodleUnderline, PaperTape, SectionWave } from './decorative';

export interface BrandHeroProps {
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  /** One real, live product woven into the scene (ADR 0029's "no fake product data" rule) — omitted gracefully while the homepage's featured-products query is still loading. */
  product?: Product;
}

/**
 * Three outfit-styling variants of the same character (same face/identity,
 * generated via image-to-image from the same reference so she stays
 * recognizable) — the client asked for "more than one character... with
 * different styles" and a way to slide between them, rather than a single
 * static hero image.
 */
const HERO_CHARACTERS = [
  { id: 'plum', src: '/brand/za-girl-plum.png', label: 'Classic plum scrubs' },
  {
    id: 'rose',
    src: '/brand/za-girl-rose.png',
    label: 'Rose scrubs, hair down',
  },
  {
    id: 'labcoat',
    src: '/brand/za-girl-labcoat.png',
    label: 'Lab coat over scrubs',
  },
] as const;

/** How long each look stays before the next one dissolves in. */
const AUTOPLAY_INTERVAL_MS = 3000;
/**
 * The homepage's first viewport as one illustrated "ZA Pink Cartoon World"
 * scene: the character stands grounded in a full-bleed environment (no
 * card, no frame around her — she IS the scene, not a photo pinned to
 * one), with a real product tagged near her hand and a short headline
 * label floating above her rather than a text column beside her. Behind
 * them hangs the store's own printed paper, the one that lines the shipping
 * box, redrawn for the screen (`PaperPrint`), at the client's request; it
 * replaced a faint repeating ZA monogram (ADR 0029 §7). It is pale enough
 * for the words and for her to stand out with nothing laid behind them: the
 * client saw soft clearings there and turned them down. No loose ornaments
 * are scattered over it either, as the print has its own hearts and stars.
 * `SectionWave` turns the hand-off into the next section into a soft
 * ground line instead of a hard color cut (z-[5], below the character's
 * z-10, so she always stands in front of it).
 *
 * NOTE: `animate-brand-fade-up`'s keyframe sets a literal `transform:
 * translateY(...)`, which silently overrides any static `rotate-*` /
 * `translate-x-*` utility placed on the *same* element (confirmed live —
 * an early pass had the whole character wrapper rendering unrotated and
 * off-center because of this). Every rotated/centered piece below is
 * therefore split into an outer wrapper that owns the static transform and
 * an inner element that owns the animation, never both on one node.
 */
export function BrandHero({
  title,
  subtitle,
  ctaLabel,
  ctaHref,
  product,
}: BrandHeroProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  function goTo(index: number) {
    setActiveIndex(
      ((index % HERO_CHARACTERS.length) + HERO_CHARACTERS.length) %
        HERO_CHARACTERS.length,
    );
  }

  const {
    dragX,
    isDragging,
    handlers: swipeHandlers,
  } = useSwipe((direction) => goTo(activeIndex + direction));

  // The countdown restarts after each change of look, so a manual swipe is
  // followed by a full interval; it holds still during a drag.
  useAutoplay({
    onAdvance: () =>
      setActiveIndex((current) => (current + 1) % HERO_CHARACTERS.length),
    intervalMs: AUTOPLAY_INTERVAL_MS,
    paused: isDragging,
    resetKey: activeIndex,
  });

  return (
    <section
      className={cn(
        SWIPE_SURFACE_CLASS,
        'bg-brand-cream relative isolate min-h-[80dvh] overflow-hidden sm:min-h-[84vh] lg:max-h-[900px] lg:min-h-[90vh]',
      )}
      {...swipeHandlers}
    >
      <PaperPrint />

      <SectionWave className="z-[5] h-10 sm:h-14 lg:h-16" tone="cream" />

      {/* Positioning wrapper (no animation) > animated fill (no static transform). */}
      <div
        className="absolute left-4 top-4 z-30 sm:left-6 sm:top-6 lg:left-10 lg:top-8"
        aria-hidden="true"
      >
        <div className="animate-brand-fade-up">
          <Logo
            variant="compact"
            tone="fixed-light"
            className="shadow-brand-tight"
          />
        </div>
      </div>

      {/* The headline floats above her as a short, rotated label — not a
          text column standing beside the artwork. Rotation lives on this
          outer wrapper; the animation lives on the inner block. */}
      <div className="absolute left-[8%] top-[16%] z-20 max-w-[80%] -rotate-1 sm:top-[13%] sm:max-w-[70%] lg:left-[10%] lg:top-[16%] lg:max-w-[36%]">
        <div className="animate-brand-fade-up">
          <h1
            dir="auto"
            className="font-display text-brand-ink text-4xl font-semibold leading-[0.95] sm:text-5xl lg:text-6xl"
          >
            {title}
          </h1>
          <p className="sr-only">{subtitle}</p>
          <DoodleUnderline className="text-brand-berry/60 ml-1 mt-2" />
        </div>
      </div>

      {/* She stands grounded at the base of the scene — the clear visual
          anchor, not a photo pinned inside a card. Centering (-translate-x-1/2)
          lives on this outer wrapper; the entrance animation lives on the
          inner fill so the two transforms never collide.
          Painted illustrations generated via Canva (image-to-image, same
          face/identity across all three so she stays recognizable — only
          outfit/hairstyle differ), background removed for compositing.
          Exported at native 1024×1536 resolution by placing each generated
          asset onto a full-size Canva design page and exporting that page
          directly, after `get-assets` only ever returned a 133×200
          thumbnail. The three share one canvas and pose, so a change of look
          is an in-place dissolve: she stays put and only the outfit and hair
          change. */}
      <div className="absolute bottom-0 left-1/2 z-10 h-[300px] w-[199px] -translate-x-1/2 sm:h-[380px] sm:w-[253px] lg:left-[54%] lg:h-[560px] lg:w-[372px]">
        {/* The drag offset lives on its own wrapper: the fade-up animation
            below writes a literal transform and would override it. After a
            swipe she settles back on the brand carousel timing (ADR 0029 §6). */}
        <div
          className={cn(
            'h-full w-full',
            !isDragging && 'ease-brand transition-transform duration-[350ms]',
          )}
          style={{ transform: `translateX(${dragX}px)` }}
        >
          {/* The page-load entrance and the ambient float sit on wrappers
              that never remount, so a change of look neither replays the
              entrance nor restarts the float mid-bob. */}
          <div className="animate-brand-fade-up h-full w-full [animation-delay:120ms]">
            <div className="animate-brand-float-slow relative h-full w-full">
              {/* All three looks stay mounted (loaded up front, so a change
                  never waits on a download), stacked, and only their
                  opacity changes. The incoming look goes on top and fades in
                  at once; the outgoing one fades out under it 150ms later, so
                  the figure never turns see-through mid-change, and hair or
                  coat edges that only the old look has fade away rather than
                  pop. Opacity only: it reads the same with reduced motion. */}
              {HERO_CHARACTERS.map((character, index) => {
                const isShown = index === activeIndex;
                return (
                  <div
                    key={character.id}
                    data-shown={isShown}
                    className={cn(
                      'ease-brand absolute inset-0 transition-opacity duration-[600ms]',
                      isShown ? 'z-[1] opacity-100' : 'z-0 opacity-0 delay-150',
                    )}
                  >
                    <Image
                      src={character.src}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 372px, (min-width: 640px) 253px, 199px"
                      draggable={false}
                      // A hairline of shade lifts even the white coat off
                      // the print; a wide one looked like a stain on it.
                      className="object-contain object-bottom drop-shadow-[0_1px_1.5px_rgba(112,64,96,0.28)]"
                      // The first look is the hero's LCP image; the others
                      // load straight away too, just behind it.
                      {...(index === 0
                        ? { priority: true }
                        : ({
                            loading: 'eager',
                            fetchPriority: 'low',
                          } as const))}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Position hint — purely visual; the looks change by swiping or on
            their own, so these are not controls. */}
        <div
          className="pointer-events-none absolute -top-5 left-1/2 flex -translate-x-1/2 gap-1.5"
          aria-hidden="true"
        >
          {HERO_CHARACTERS.map((character, index) => (
            <span
              key={character.id}
              data-active={index === activeIndex}
              className={cn(
                'ease-brand h-1.5 rounded-full transition-[width,background-color] duration-[350ms]',
                index === activeIndex
                  ? 'bg-brand-plum w-5'
                  : 'bg-brand-rose w-1.5',
              )}
            />
          ))}
        </div>

        {product?.ogImageUrl && (
          <div className="absolute left-[-18%] top-[46%] w-16 -rotate-[10deg] sm:w-20 lg:w-28">
            <div className="animate-brand-fade-up rounded-brand-lg bg-brand-paper shadow-brand-glow p-1.5 [animation-delay:320ms]">
              <PaperTape
                tone="gold"
                rotate={10}
                className="-top-2 left-1/2 -translate-x-1/2"
              />
              <div
                className={cn(
                  'rounded-brand-md relative overflow-hidden',
                  PRODUCT_PHOTO_ASPECT,
                  PRODUCT_PHOTO_SURFACE,
                )}
              >
                <ProductPhoto
                  src={product.ogImageUrl}
                  alt={product.name}
                  sizes="(min-width: 1024px) 112px, 80px"
                  framing={product.ogImageFraming}
                />
              </div>
            </div>
          </div>
        )}

        <div className="absolute bottom-3 left-[-6%] z-20 rotate-[4deg] sm:bottom-4 lg:bottom-6">
          <CreepyLink
            href={ctaHref}
            className="animate-brand-fade-up px-4 py-2 text-xs [animation-delay:240ms] sm:text-sm lg:px-6 lg:py-3 lg:text-base"
          >
            <Sparkles
              className="h-3.5 w-3.5 lg:h-4 lg:w-4"
              aria-hidden="true"
            />
            <span dir="auto">{ctaLabel}</span>
          </CreepyLink>
        </div>
      </div>
    </section>
  );
}
