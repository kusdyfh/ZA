'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { Heading } from '@za/ui';
import {
  brandStoryBookPages,
  cn,
  DEFAULT_BRAND_STORY,
  type BrandStory,
  type BrandStoryBookPage,
  type BrandStoryPage,
} from '@za/shared';
import { Book } from './book';
import type { BookSheet } from './book';
import { Logo } from './logo';
import { DoodleUnderline, Sparkle, TwinkleStar } from './decorative';

export interface BrandStoryBookProps {
  /** The story, as written on the admin's Brand story page. */
  story?: Readonly<BrandStory>;
  className?: string;
}

const PAGE_WIDTH = 260;
// A little taller than wide by the golden ratio: room for a passage without
// shrinking the book on a phone (it scales to fit the width only).
const PAGE_HEIGHT = 420;

type Side = 'left' | 'right';

/** Paper for a right-hand page (spine on its left) or a left-hand page (spine on its right). */
function Page({
  side,
  children,
  className,
}: {
  side: Side;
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

/** Sizes from the roomiest down to the smallest; a page takes the first its words fit at. */
const PASSAGE_SIZES = [
  'text-[17px]',
  'text-[16px]',
  'text-[15px]',
  'text-[14px]',
  'text-[13px]',
] as const;
const TITLE_SIZES = [
  'text-[24px]',
  'text-[22px]',
  'text-[21px]',
  'text-[20px]',
  'text-[19px]',
] as const;
const EYEBROW_SIZES = [
  'text-[20px]',
  'text-[19px]',
  'text-[18px]',
  'text-[17px]',
  'text-[16px]',
] as const;
const QUOTE_SIZES = [
  'text-[30px]',
  'text-[27px]',
  'text-[24px]',
  'text-[21px]',
  'text-[18px]',
] as const;
const END_TITLE_SIZES = [
  'text-[30px]',
  'text-[27px]',
  'text-[24px]',
  'text-[22px]',
  'text-[20px]',
] as const;
const SMALLEST = PASSAGE_SIZES.length - 1;

/**
 * Which size step a page's words fit the page at. The pages are a fixed size
 * and the store picks its Arabic font (some are much wider than others), so
 * a passage that fits in one font can overflow in another: this starts at
 * the roomiest size and steps down while the words overflow `box`. It starts
 * again when the words change and once the web fonts have loaded.
 */
function useFittingStep(box: { current: HTMLElement | null }, words: string) {
  const [fontsLoaded, setFontsLoaded] = useState(0);
  const key = `${fontsLoaded}\n${words}`;
  const [fit, setFit] = useState({ key, step: 0 });
  // New words, or fonts that just arrived, start again from the roomiest size.
  const step = fit.key === key ? fit.step : 0;

  useEffect(() => {
    let current = true;
    void document.fonts?.ready.then(() => {
      if (current) setFontsLoaded((count) => count + 1);
    });
    return () => {
      current = false;
    };
  }, []);

  useLayoutEffect(() => {
    const element = box.current;
    if (!element || step >= SMALLEST) return;
    if (element.scrollHeight > element.clientHeight + 1) {
      setFit({ key, step: step + 1 });
    }
  }, [box, key, step]);

  return step;
}

function CoverFace({ story }: { story: Readonly<BrandStory> }) {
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
            {story.coverTitle}
          </p>
          {story.coverSubtitle && (
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-white/70">
              {story.coverSubtitle}
            </p>
          )}
        </div>
        <Sparkle className="text-brand-gold h-4 w-4" />
      </div>
    </div>
  );
}

function InsideCover({ story }: { story: Readonly<BrandStory> }) {
  return (
    <Page
      side="left"
      className="bg-brand-blush items-center justify-center px-7 text-center"
    >
      <Logo variant="vector" className="h-28" />
      <DoodleUnderline className="text-brand-petal-300 mt-4" />
      {story.insideCover && (
        <p dir="auto" className="font-script text-brand-berry mt-3 text-2xl">
          {story.insideCover}
        </p>
      )}
    </Page>
  );
}

/** One page of the story: its small line, its title, its passage and its number. */
function StoryPage({
  page,
  number,
  side,
}: {
  page: BrandStoryPage;
  number: number;
  side: Side;
}) {
  const box = useRef<HTMLDivElement>(null);
  const step = useFittingStep(
    box,
    `${page.eyebrow}\n${page.title}\n${page.text}`,
  );
  const Ornament = number % 2 === 1 ? Sparkle : TwinkleStar;

  return (
    <Page side={side}>
      <div
        ref={box}
        className="flex h-full flex-col overflow-hidden px-6 pb-10 pt-7"
      >
        {/* Centred while it fits; once it doesn't, the size steps down. */}
        <div className="my-auto flex flex-col items-center text-center">
          <Ornament className="text-brand-gold h-5 w-5 shrink-0" />
          {page.eyebrow && (
            <p
              dir="auto"
              className={cn(
                'font-script text-brand-berry mt-2 leading-tight',
                EYEBROW_SIZES[step],
              )}
            >
              {page.eyebrow}
            </p>
          )}
          {page.title && (
            <h3
              dir="auto"
              className={cn(
                'font-display text-brand-ink mt-2 font-semibold leading-tight',
                TITLE_SIZES[step],
              )}
            >
              {page.title}
            </h3>
          )}
          {page.title && page.text && (
            <DoodleUnderline className="text-brand-petal-300 mt-3 shrink-0" />
          )}
          {page.text && (
            <p
              dir="auto"
              className={cn(
                'text-brand-ink/80 mt-3 whitespace-pre-line leading-relaxed',
                PASSAGE_SIZES[step],
              )}
            >
              {page.text}
            </p>
          )}
        </div>
      </div>
      <p
        aria-hidden="true"
        className="text-brand-mauve absolute inset-x-0 bottom-4 text-center text-xs tabular-nums"
      >
        {number}
      </p>
    </Page>
  );
}

/** A page with nothing to read, so that every sheet has two sides. */
function FlourishPage({ side }: { side: Side }) {
  return (
    <Page side={side} className="items-center justify-center">
      <div aria-hidden="true" className="relative h-24 w-24">
        <Sparkle className="text-brand-gold absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2" />
        <TwinkleStar className="text-brand-petal-300 absolute left-1 top-2 h-5 w-5" />
        <Sparkle className="text-brand-dusty absolute bottom-1 right-2 h-4 w-4" />
      </div>
      <DoodleUnderline className="text-brand-petal-300 mt-2" />
    </Page>
  );
}

function QuotePage({
  story,
  side,
}: {
  story: Readonly<BrandStory>;
  side: Side;
}) {
  const box = useRef<HTMLDivElement>(null);
  const step = useFittingStep(box, `${story.quote}\n${story.quoteBy}`);

  return (
    <Page side={side}>
      <div ref={box} className="flex h-full flex-col overflow-hidden px-7 py-8">
        <div className="my-auto flex flex-col items-center text-center">
          <p
            dir="auto"
            className={cn(
              'font-script text-brand-ink leading-snug',
              QUOTE_SIZES[step],
            )}
          >
            &ldquo;{story.quote}&rdquo;
          </p>
          <DoodleUnderline className="text-brand-petal-300 mt-4 shrink-0" />
          {story.quoteBy && (
            <p
              dir="auto"
              className="text-brand-mauve mt-3 text-xs uppercase tracking-wide"
            >
              {story.quoteBy}
            </p>
          )}
        </div>
      </div>
    </Page>
  );
}

function EndPage({
  story,
  onRestart,
}: {
  story: Readonly<BrandStory>;
  onRestart: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const step = useFittingStep(
    box,
    `${story.endTitle}\n${story.shopButton}\n${story.readAgain}`,
  );

  return (
    <Page side="right">
      <div ref={box} className="flex h-full flex-col overflow-hidden px-7 py-8">
        <div className="my-auto flex flex-col items-center text-center">
          <TwinkleStar className="text-brand-gold h-6 w-6 shrink-0" />
          {story.endTitle && (
            <p
              dir="auto"
              className={cn(
                'font-script text-brand-berry mt-3 leading-tight',
                END_TITLE_SIZES[step],
              )}
            >
              {story.endTitle}
            </p>
          )}
          <div className="mt-6 flex flex-col items-center gap-3">
            {story.shopButton && (
              <Link
                href="/shop"
                dir="auto"
                className="rounded-brand-pill bg-brand-plum text-brand-paper shadow-brand-tight hover:bg-brand-berry focus-visible:shadow-focus inline-flex items-center px-6 py-2.5 text-sm font-semibold outline-none"
              >
                {story.shopButton}
              </Link>
            )}
            <button
              type="button"
              dir="auto"
              onClick={onRestart}
              className="text-brand-plum hover:bg-brand-blush focus-visible:shadow-focus rounded-brand-pill px-4 py-1.5 text-sm font-semibold outline-none"
            >
              {story.readAgain}
            </button>
          </div>
        </div>
      </div>
    </Page>
  );
}

function BookPage({
  page,
  story,
  side,
}: {
  page: BrandStoryBookPage;
  story: Readonly<BrandStory>;
  side: Side;
}) {
  switch (page.kind) {
    case 'story':
      return <StoryPage page={page.page} number={page.number} side={side} />;
    case 'quote':
      return <QuotePage story={story} side={side} />;
    case 'flourish':
      return <FlourishPage side={side} />;
  }
}

/**
 * The brand's story as a page-turning book (the `Book` effect), words only:
 * a cover, the inside cover, the story's pages, the closing quote facing the
 * last page, and a last page that leads to the shop. Every text comes from
 * the admin's Brand story page; one left empty there is left out here.
 * Renders nothing when the book is switched off or has no pages.
 */
export function BrandStoryBook({
  story = DEFAULT_BRAND_STORY,
  className,
}: BrandStoryBookProps) {
  if (!story.enabled || story.pages.length === 0) return null;

  // Opening shows the inside cover beside the first page; after that a
  // sheet's back (left) faces the next sheet's front (right).
  const pages = brandStoryBookPages(story);
  const sheets: BookSheet[] = [];
  for (let index = 0; index < pages.length; index += 2) {
    sheets.push({
      front: <BookPage page={pages[index]!} story={story} side="right" />,
      back: <BookPage page={pages[index + 1]!} story={story} side="left" />,
    });
  }
  const label = story.coverSubtitle
    ? `${story.coverTitle} — ${story.coverSubtitle}`
    : story.coverTitle;

  return (
    <section
      className={cn('bg-brand-blush py-section-y overflow-hidden', className)}
    >
      {(story.eyebrow || story.title) && (
        <div className="mb-10 px-4 text-center">
          {story.eyebrow && (
            <p dir="auto" className="font-script text-brand-berry text-2xl">
              {story.eyebrow}
            </p>
          )}
          {story.title && (
            <Heading
              level={2}
              as="h2"
              dir="auto"
              className="text-brand-ink dark:text-brand-ink"
            >
              {story.title}
            </Heading>
          )}
        </div>
      )}
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Book
          label={label}
          openHint={story.coverHint}
          pageWidth={PAGE_WIDTH}
          pageHeight={PAGE_HEIGHT}
          cover={<CoverFace story={story} />}
          insideCover={<InsideCover story={story} />}
          sheets={sheets}
          endPage={({ restart }) => (
            <EndPage story={story} onRestart={restart} />
          )}
        />
      </div>
    </section>
  );
}
