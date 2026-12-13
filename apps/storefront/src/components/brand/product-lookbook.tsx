'use client';

import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Shirt } from 'lucide-react';
import { Heading } from '@za/ui';
import {
  cn,
  DEFAULT_HOMEPAGE_TEXTS,
  formatCurrency,
  type HomepageTexts,
} from '@za/shared';
import { PRODUCT_PHOTO_FIT } from '@/features/products/photo-frame';
import { getProductPricing } from '@/features/products/pricing';
import type { Product } from '@/features/products/types';
import { Book } from './book';
import type { BookSheet } from './book';
import { Logo } from './logo';
import { PortraitBlob } from './portrait-blob';
import { DoodleUnderline, PaperTape, Sparkle, TwinkleStar } from './decorative';

export interface ProductLookbookProps {
  /** Up to three products; only the first three are shown. */
  products: Product[];
  /** The homepage texts; the book reads its `lookbook.*` fields. */
  texts?: Readonly<HomepageTexts>;
  className?: string;
}

type Texts = Readonly<HomepageTexts>;

const MAX_PRODUCTS = 3;
const PAGE_WIDTH = 260;
const PAGE_HEIGHT = 380;

const pad = (n: number) => String(n).padStart(2, '0');

/** Paper for a right-hand page (spine on its left) or a left-hand page (spine on its right). */
function Page({
  side,
  children,
  className,
}: {
  side: 'left' | 'right';
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'bg-brand-paper border-brand-petal-100 relative flex h-full w-full flex-col overflow-hidden border',
        side === 'right' ? 'rounded-r-brand-md' : 'rounded-l-brand-md',
        className,
      )}
    >
      {/* The curve of the paper towards the spine. */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-y-0 w-8 from-black/[0.06] to-transparent',
          side === 'right'
            ? 'left-0 bg-gradient-to-r'
            : 'right-0 bg-gradient-to-l',
        )}
      />
      {children}
    </div>
  );
}

function CoverFace({ texts }: { texts: Texts }) {
  return (
    <div className="bg-brand-plum text-brand-paper relative h-full w-full overflow-hidden">
      <div
        aria-hidden="true"
        className="border-brand-petal-300/60 rounded-brand-md pointer-events-none absolute inset-3 border border-dashed"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-white/25 to-transparent"
      />
      {/* Still, not twinkling: nothing on the cover animates on its own while
          the cover turns in 3D (on iPhones a moving part can show through
          the back of the cover as it swings). */}
      <Sparkle className="text-brand-gold absolute right-8 top-8 h-5 w-5" />
      <TwinkleStar className="text-brand-petal-300 absolute left-9 top-24 h-4 w-4" />

      <div className="relative flex h-full flex-col items-center justify-center gap-5 px-8 text-center">
        <div
          className="bg-brand-paper flex h-28 w-24 items-center justify-center shadow-md"
          style={{ borderRadius: '999px 999px 16px 16px' }}
        >
          {/* Vector, not the image: on phones the book shrinks as it opens,
              and an image would blink while it is decoded at the new size. */}
          <Logo variant="vector" className="h-16" />
        </div>
        <div dir="auto">
          <p className="font-script text-brand-petal-100 text-4xl leading-none">
            {texts['lookbook.coverTitle']}
          </p>
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-white/70">
            {texts['lookbook.coverSubtitle']}
          </p>
        </div>
        <Sparkle className="text-brand-gold h-4 w-4" />
      </div>
    </div>
  );
}

function InsideCover({ texts }: { texts: Texts }) {
  return (
    <Page side="left" className="bg-brand-blush items-center justify-center">
      <Logo variant="vector" className="h-28" />
      <DoodleUnderline className="text-brand-petal-300 mt-4" />
      <p dir="auto" className="font-script text-brand-berry mt-3 text-2xl">
        {texts['lookbook.insideCover']}
      </p>
    </Page>
  );
}

function IntroPage({ texts }: { texts: Texts }) {
  return (
    <Page side="right" className="items-center justify-center px-7 text-center">
      <Sparkle className="text-brand-gold h-5 w-5" />
      <p dir="auto" className="font-script text-brand-berry mt-3 text-2xl">
        {texts['lookbook.introEyebrow']}
      </p>
      <h3
        dir="auto"
        className="font-display text-brand-ink mt-2 text-2xl font-semibold leading-tight"
      >
        {texts['lookbook.introTitle']}
      </h3>
      <DoodleUnderline className="text-brand-petal-300 mt-3" />
      <p
        dir="auto"
        className="text-brand-mauve mt-4 text-[15px] leading-relaxed"
      >
        {texts['lookbook.introText']}
      </p>
      <p dir="auto" className="font-script text-brand-plum mt-5 text-xl">
        {texts['lookbook.introNext']}
      </p>
    </Page>
  );
}

function PhotoPage({
  product,
  index,
  lookLabel,
}: {
  product: Product;
  index: number;
  lookLabel: string;
}) {
  return (
    <Page side="left" className="p-5">
      <p className="font-display text-brand-plum text-sm font-semibold tracking-widest">
        NO. {pad(index + 1)}
      </p>
      <div className="relative mt-3 flex-1">
        <PaperTape
          tone="gold"
          rotate={-4}
          className="-top-3 left-1/2 z-10 -translate-x-1/2"
        />
        <div className="bg-brand-blush rounded-brand-md shadow-brand-tight relative h-full w-full overflow-hidden">
          {product.ogImageUrl ? (
            <Image
              src={product.ogImageUrl}
              alt={product.name}
              fill
              sizes="260px"
              className={PRODUCT_PHOTO_FIT}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <PortraitBlob icon={Shirt} tone="rose" className="h-28 w-28" />
            </div>
          )}
        </div>
      </div>
      <p
        dir="auto"
        className="font-script text-brand-berry mt-3 text-center text-xl"
      >
        {lookLabel} {pad(index + 1)}
      </p>
    </Page>
  );
}

function DetailsPage({
  product,
  index,
  shopLabel,
}: {
  product: Product;
  index: number;
  shopLabel: string;
}) {
  const pricing = getProductPricing(product);
  const money = (amount: number) =>
    formatCurrency(amount, { currency: product.currency });

  return (
    <Page side="right" className="p-6">
      <p className="font-display text-brand-petal-300 text-5xl font-semibold leading-none">
        {pad(index + 1)}
      </p>
      <h3 className="font-display text-brand-ink mt-3 text-xl font-semibold leading-tight">
        {product.name}
      </h3>
      <p className="mt-2 flex items-baseline gap-2">
        {pricing.compareAtPrice !== null ? (
          <>
            <span className="text-danger-500 text-lg font-semibold">
              {money(pricing.price)}
            </span>
            <span className="text-brand-mauve text-sm line-through">
              {money(pricing.compareAtPrice)}
            </span>
          </>
        ) : (
          <span className="text-brand-plum text-lg font-semibold">
            {money(pricing.price)}
          </span>
        )}
      </p>
      {product.shortDescription && (
        <p
          dir="auto"
          className="text-brand-mauve mt-3 line-clamp-5 text-[15px] leading-relaxed"
        >
          {product.shortDescription}
        </p>
      )}
      <div className="mt-auto">
        <Link
          href={`/products/${product.slug}`}
          dir="auto"
          className="rounded-brand-pill bg-brand-plum text-brand-paper shadow-brand-tight hover:bg-brand-berry focus-visible:shadow-focus inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold outline-none"
        >
          {shopLabel}
        </Link>
      </div>
    </Page>
  );
}

function ClosingNote({ texts }: { texts: Texts }) {
  return (
    <Page side="left" className="items-center justify-center px-7 text-center">
      <p
        dir="auto"
        className="font-script text-brand-ink text-3xl leading-snug"
      >
        &ldquo;{texts['lookbook.quote']}&rdquo;
      </p>
      <DoodleUnderline className="text-brand-petal-300 mt-4" />
      <p
        dir="auto"
        className="text-brand-mauve mt-3 text-xs uppercase tracking-wide"
      >
        {texts['lookbook.quoteBy']}
      </p>
    </Page>
  );
}

function EndPage({
  texts,
  onRestart,
}: {
  texts: Texts;
  onRestart: () => void;
}) {
  return (
    <Page side="right" className="items-center justify-center px-7 text-center">
      <TwinkleStar className="text-brand-gold h-6 w-6" />
      <p dir="auto" className="font-script text-brand-berry mt-3 text-3xl">
        {texts['lookbook.endTitle']}
      </p>
      <div className="mt-6 flex flex-col items-center gap-3">
        <Link
          href="/shop"
          dir="auto"
          className="rounded-brand-pill bg-brand-plum text-brand-paper shadow-brand-tight hover:bg-brand-berry focus-visible:shadow-focus inline-flex items-center px-6 py-2.5 text-sm font-semibold outline-none"
        >
          {texts['lookbook.shopAll']}
        </Link>
        <button
          type="button"
          dir="auto"
          onClick={onRestart}
          className="text-brand-plum hover:bg-brand-blush focus-visible:shadow-focus rounded-brand-pill px-4 py-1.5 text-sm font-semibold outline-none"
        >
          {texts['lookbook.readAgain']}
        </button>
      </div>
    </Page>
  );
}

/**
 * "The ZA Edit": three products shown as a page-turning lookbook (the `Book`
 * effect). Each product gets a spread: its photo on the left, its details and a
 * link to its page on the right; a cover, an intro page and a closing note
 * frame them. Renders nothing without products.
 */
export function ProductLookbook({
  products,
  texts = DEFAULT_HOMEPAGE_TEXTS,
  className,
}: ProductLookbookProps) {
  const shown = products.slice(0, MAX_PRODUCTS);
  if (shown.length === 0) return null;

  const lookLabel = texts['lookbook.look'];
  const shopLabel = texts['lookbook.shopPiece'];
  // sheets[i].back and sheets[i + 1].front form a spread, so a product's photo
  // is the back of one sheet and its details the front of the next.
  const sheets: BookSheet[] = [
    {
      front: <IntroPage texts={texts} />,
      back: <PhotoPage product={shown[0]!} index={0} lookLabel={lookLabel} />,
    },
    ...shown.map((product, index): BookSheet => ({
      front: (
        <DetailsPage product={product} index={index} shopLabel={shopLabel} />
      ),
      back: shown[index + 1] ? (
        <PhotoPage
          product={shown[index + 1]!}
          index={index + 1}
          lookLabel={lookLabel}
        />
      ) : (
        <ClosingNote texts={texts} />
      ),
    })),
  ];

  return (
    <section
      className={cn('bg-brand-blush py-section-y overflow-hidden', className)}
    >
      <div className="mb-10 text-center">
        <p dir="auto" className="font-script text-brand-berry text-2xl">
          {texts['lookbook.eyebrow']}
        </p>
        <Heading
          level={2}
          as="h2"
          dir="auto"
          className="text-brand-ink dark:text-brand-ink"
        >
          {texts['lookbook.title']}
        </Heading>
      </div>
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Book
          label={`${texts['lookbook.title']} — ${texts['lookbook.coverSubtitle']}`}
          openHint={texts['lookbook.coverHint']}
          pageWidth={PAGE_WIDTH}
          pageHeight={PAGE_HEIGHT}
          cover={<CoverFace texts={texts} />}
          insideCover={<InsideCover texts={texts} />}
          sheets={sheets}
          endPage={({ restart }) => (
            <EndPage texts={texts} onRestart={restart} />
          )}
        />
      </div>
    </section>
  );
}
