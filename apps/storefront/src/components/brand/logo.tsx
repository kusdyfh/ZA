import Image from 'next/image';
import { cn } from '@za/shared';

export interface LogoProps {
  /**
   * `wordmark` — the real ZA STORE logo (the geometric Z/A monogram over
   * the "ZA STORE" wording), for the header and footer. Size it by height
   * (`h-12`, etc.); the width follows.
   * `vector` — the same logo drawn as vector shapes rather than an image,
   * for a logo that moves or resizes (the brand story's book): it is drawn with
   * the page, so it never vanishes for a moment while the browser decodes
   * the image again at a new size. Sized the same way as `wordmark`.
   * `compact` — the same logo inside a small petal-pink circle, for the
   * hero corner and any context under ~48px.
   * `primary` — the older type-built Z+A lockup with a bow and
   * stethoscope-heart; no longer used by the pages, kept for reference.
   */
  variant?: 'primary' | 'wordmark' | 'vector' | 'compact';
  /**
   * Applies to the type-built `primary` lockup only — the real logo is a
   * fixed black artwork. `auto` follows the site's light/dark toggle (for theme-aware chrome —
   * header, footer). `fixed-light` always renders the rose/plum combo
   * regardless of theme, for placements on ADR 0029 §11's fixed-light
   * surfaces (Hero, editorial headers). `on-rose` is the paper+plum combo
   * for placements on a Rose/Dusty-colored background.
   */
  tone?: 'auto' | 'fixed-light' | 'on-rose';
  className?: string;
}

/** The real logo artwork: black linework on a transparent background (Canva export, 800x1000). */
const LOGO_SRC = '/brand/za-logo.png';
const LOGO_WIDTH = 800;
const LOGO_HEIGHT = 1000;

/*
 * The artwork traced as vector shapes, in its own 800x1000 frame (so the
 * vector logo lines up with the image exactly). The edges were fitted to the
 * artwork's pixels, so the monogram matches it to within half a unit.
 */
const MONOGRAM_INK = '#010101';
const LETTERING_INK = '#1a0821';
const MONOGRAM_Z =
  'M25.55 25H523.26L103.37 737.36H313.84L295.62 789.63H23.1L438.91 77.96H25.55Z';
/** The A, with its counter (the triangle inside) cut out. */
const MONOGRAM_A =
  'M444.64 214.15H498.03L776.33 978.7H720.63L653.16 790.44H241.51ZM471.77 284.3L310.29 747.57H637.8Z';
/** "ZA STORE", one stroked line per letter part. */
const LETTERING = [
  'M25.9 816.55H57.15L25.67 870H57.66', // Z
  'M106.66 869.52L125.07 816.8H127.08L146.06 869.54M111.28 856.3H141.3', // A
  'M278.65 820.62A7.66 7.66 0 0 0 264.96 827.4C266.86 831.48 284.34 834.53 287.38 838.5A19.56 19.56 0 1 1 256.21 838.68', // S
  'M338.54 816.5H367.83M353.52 816.5V869.38', // T
  'M415.96 843.26a26.87 26.72 0 1 0 53.73 0a26.87 26.72 0 1 0 -53.73 0', // O
  'M521.14 869.59V816.54H536.12A19.53 19.53 0 0 1 536.12 855.6H521.14M541.7 855.6L552.5 869.53', // R
  'M635.76 816.55H605.6V870H635.95M605.6 849.6H631.48', // E
].join('');

/** The real logo as inline vector shapes (`variant="vector"`). */
function VectorLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${LOGO_WIDTH} ${LOGO_HEIGHT}`}
      width={LOGO_WIDTH}
      height={LOGO_HEIGHT}
      role="img"
      aria-label="ZA Store"
      className={cn('h-12 w-auto', className)}
    >
      <path d={MONOGRAM_Z} fill={MONOGRAM_INK} />
      <path d={MONOGRAM_A} fill={MONOGRAM_INK} fillRule="evenodd" />
      <path
        d={LETTERING}
        fill="none"
        stroke={LETTERING_INK}
        strokeWidth={3.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const Z_TONE_CLASSES: Record<NonNullable<LogoProps['tone']>, string> = {
  auto: 'text-brand-rose dark:text-brand-petal-300',
  'fixed-light': 'text-brand-rose',
  'on-rose': 'text-brand-paper',
};

const A_TONE_CLASSES: Record<NonNullable<LogoProps['tone']>, string> = {
  auto: 'text-brand-plum dark:text-brand-paper',
  'fixed-light': 'text-brand-plum',
  'on-rose': 'text-brand-plum',
};

/**
 * The bow/ribbon mark (ADR 0029 §2) — sits at the Z/A junction on the
 * `primary` lockup only. Reserved for the logo, packaging, and section
 * dividers; never a UI control (ADR 0029 §8's red line).
 */
function BowMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 60" className={className} aria-hidden="true">
      <path
        d="M46 30 8 8c-4 12-4 24 0 36 15-5 30-12 38-14Z"
        fill="currentColor"
        opacity=".92"
      />
      <path
        d="M54 30 92 8c4 12 4 24 0 36-15-5-30-12-38-14Z"
        fill="currentColor"
      />
      <rect
        x="42"
        y="21"
        width="16"
        height="18"
        rx="4"
        fill="currentColor"
        opacity=".96"
      />
      <path
        d="M46 39c-3 6-4 12-2 18M54 39c3 6 4 12 2 18"
        stroke="currentColor"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * The stethoscope-that-becomes-a-heart mark (ADR 0029 §2/§6) — care read as
 * affection, not clinical equipment; the signature illustrated motif that
 * ties the logo to the rest of the decorative language.
 */
function StethoHeartMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <path
        d="M20 8v20c0 14 10 22 22 22s22-8 22-22V8"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M42 50v14c0 16 12 26 28 26"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="20" cy="8" r="5" fill="currentColor" />
      <circle cx="42" cy="8" r="5" fill="currentColor" />
      <circle
        cx="76"
        cy="90"
        r="9"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
      />
    </svg>
  );
}

/**
 * The ZA wordmark/lockup (ADR 0029 §2) — built entirely from real Fraunces
 * type (900 italic Z, 600 upright A), never a hand-drawn logotype, so it
 * renders identically on screen, in print, or embroidered. See ADR 0029 §2
 * for the full 10-variant system this implements a practical web subset of.
 */
export function Logo({
  variant = 'wordmark',
  tone = 'auto',
  className,
}: LogoProps) {
  if (variant === 'vector') return <VectorLogo className={className} />;

  if (variant === 'compact') {
    return (
      <span
        className={cn(
          'bg-brand-petal-100 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
          className,
        )}
      >
        <Image
          src={LOGO_SRC}
          alt="ZA"
          width={LOGO_WIDTH}
          height={LOGO_HEIGHT}
          className="h-[22px] w-auto"
        />
      </span>
    );
  }

  if (variant === 'primary') {
    return (
      <span
        className={cn(
          'relative inline-flex items-center justify-center leading-[0.8]',
          className,
        )}
        aria-label="ZA"
      >
        <span
          className={cn(
            'font-display text-[clamp(4.5rem,16vw,9.5rem)] font-black italic tracking-tight',
            Z_TONE_CLASSES[tone],
          )}
        >
          Z
        </span>
        <span
          className={cn(
            'font-display ms-[-0.09em] text-[clamp(4.5rem,16vw,9.5rem)] font-semibold',
            A_TONE_CLASSES[tone],
          )}
        >
          A
        </span>
        <BowMark className="text-brand-rose absolute left-1/2 top-[58%] z-10 w-[22%] -translate-x-1/2 -translate-y-1/2 rotate-[-6deg] drop-shadow-sm" />
        <StethoHeartMark className="text-brand-plum absolute right-[4%] top-[2%] w-[26%]" />
      </span>
    );
  }

  return (
    <Image
      src={LOGO_SRC}
      alt="ZA Store"
      width={LOGO_WIDTH}
      height={LOGO_HEIGHT}
      sizes="64px"
      className={cn('h-12 w-auto', className)}
    />
  );
}
