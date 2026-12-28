'use client';

import { useRef } from 'react';
import { Sparkles } from 'lucide-react';
import { cn } from '@za/shared';
import { SWIPE_SURFACE_CLASS } from './use-swipe';
import { HeroDoll } from './hero-doll';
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
 * The homepage's first viewport as one illustrated "ZA Pink Cartoon World"
 * scene: the character stands grounded in a full-bleed environment (no
 * card, no frame around her — she IS the scene, not a photo pinned to
 * one), with a real product tagged near her hand and a short headline
 * label floating above her rather than a text column beside her. She is the
 * ZA doll, a 3D model that a drag anywhere on the scene turns (ADR 0031);
 * three painted looks of one girl took turns here before her. Behind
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
  const scene = useRef<HTMLElement>(null);

  return (
    <section
      ref={scene}
      className={cn(
        SWIPE_SURFACE_CLASS,
        'bg-brand-cream relative isolate min-h-[80dvh] overflow-hidden sm:min-h-[84vh] lg:max-h-[900px] lg:min-h-[90vh]',
      )}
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
          She grows no wider than this frame whichever way she is turned. */}
      <div className="absolute bottom-0 left-1/2 z-10 h-[300px] w-[199px] -translate-x-1/2 sm:h-[380px] sm:w-[253px] lg:left-[54%] lg:h-[560px] lg:w-[372px]">
        <div className="animate-brand-fade-up h-full w-full cursor-grab [animation-delay:120ms] active:cursor-grabbing">
          {/* No float, unlike the painted characters: with her shoes on the
              ground it lifted her off it. */}
          <HeroDoll surface={scene} />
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

        <div className="absolute bottom-3 left-[-22%] z-20 rotate-[4deg] sm:bottom-4 lg:bottom-6 lg:left-[-12%]">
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
