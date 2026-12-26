import type { ReactNode } from 'react';
import { cn } from '@za/shared';
import { Cloud, FloatingDecoration, Sparkle, TwinkleStar } from './decorative';

export interface IllustratedBackgroundProps {
  children: ReactNode;
  className?: string;
  tone?: 'hero' | 'section' | 'spotlight' | 'plum';
}

const TONE_CLASSES: Record<
  NonNullable<IllustratedBackgroundProps['tone']>,
  string
> = {
  hero: 'bg-brand-gradient-hero',
  section: 'bg-brand-gradient-section',
  spotlight: 'bg-brand-blush',
  plum: 'bg-brand-gradient-plum',
};

/**
 * A soft gradient backdrop scattered with ambient floating decorations
 * (ADR 0029 §8/§10) — reusable behind hero moments, quotes, and the
 * invitation to collaborate. Purely decorative; `aria-hidden` on every ornament.
 * They keep to the edges, clear of the words, until there is room beside them.
 */
export function IllustratedBackground({
  children,
  className,
  tone = 'section',
}: IllustratedBackgroundProps) {
  return (
    <div
      className={cn('relative overflow-hidden', TONE_CLASSES[tone], className)}
    >
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <FloatingDecoration
          className="absolute start-[6%] top-2 lg:top-[12%]"
          speed="slow"
        >
          <Cloud className="h-10 w-20 text-white/50" />
        </FloatingDecoration>
        <FloatingDecoration className="absolute end-[10%] top-5" delayMs={600}>
          <Sparkle className="text-brand-gold h-6 w-6" />
        </FloatingDecoration>
        <FloatingDecoration
          className="absolute bottom-4 start-[14%] lg:bottom-[16%]"
          delayMs={1200}
        >
          <TwinkleStar className="h-4 w-4 text-white/70" />
        </FloatingDecoration>
        <FloatingDecoration
          className="absolute bottom-4 end-[18%]"
          speed="slow"
          delayMs={300}
        >
          <Sparkle className="h-5 w-5 text-white/70" />
        </FloatingDecoration>
      </div>
      <div className="relative">{children}</div>
    </div>
  );
}
