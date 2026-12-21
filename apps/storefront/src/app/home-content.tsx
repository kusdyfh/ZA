'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  BookOpen,
  Building2,
  Coffee,
  GraduationCap,
  Instagram,
  Moon,
  Stethoscope,
} from 'lucide-react';
import { Heading, Skeleton } from '@za/ui';
import { cn, socialUsernameOf } from '@za/shared';
import { useBrandStory } from '@/features/cms/brand-story';
import { useHomepageTexts } from '@/features/cms/homepage-texts';
import { useStoreContact } from '@/features/cms/store-contact-context';
import { useProductsByPlacementQuery } from '@/features/products/api';
import { ProductGrid } from '@/features/products/components/product-grid';
import {
  ArtStoryWall,
  BrandStoryBook,
  BrandHero,
  CalligraphyCard,
  CharacterCarousel,
  DressShowcase,
  FluidMorphBg,
  LifestyleSection,
  NewsletterSection,
  RotatingArtwork,
  Sparkle,
  Sticker,
} from '@/components/brand';
import type { WallFrame } from '@/components/brand';

// Deliberately lazy — a below-the-fold, non-critical trust section
// (per this epic's "lazy-load non-critical sections" requirement). No
// SSR needed: it carries no unique data and nothing here matters for
// crawlers, unlike the curated product shelves above it.
const TrustBadges = dynamic(
  () => import('@/components/trust-badges').then((mod) => mod.TrustBadges),
  {
    ssr: false,
    loading: () => <Skeleton className="mx-auto h-24 w-full max-w-4xl" />,
  },
);

// ADR 0029 §4 — rose/plum are the ~30% mid-tier family, used freely; gold
// and lavender are ≤10% rare accents, at most one per composition, never
// both together. Each array below is its own composition. Their words come
// from the homepage texts (`n` picks the card's fields there).
const CHARACTERS = [
  { n: 1, icon: GraduationCap, tone: 'rose', href: '/shop' },
  { n: 2, icon: Stethoscope, tone: 'plum', href: '/shop?isFeatured=true' },
  { n: 3, icon: BookOpen, tone: 'rose', href: '/shop?isNewArrival=true' },
  { n: 4, icon: Moon, tone: 'plum', href: '/shop?isBestSeller=true' },
  { n: 5, icon: Building2, tone: 'rose', href: '/shop' },
  { n: 6, icon: Coffee, tone: 'gold', href: '/shop?isFeatured=true' },
] as const;

// Static class map — Tailwind's JIT scanner can't detect dynamically
// interpolated `bg-brand-${tone}-100`-style class names, so every tone
// combination must appear as a literal string somewhere in source.
const INSTAGRAM_TILE_TONES = ['rose', 'plum', 'gold', 'plum'] as const;
const INSTAGRAM_TILE_CLASSES: Record<
  'rose' | 'plum' | 'gold' | 'lavender',
  { bg: string; icon: string }
> = {
  rose: { bg: 'bg-brand-petal-100', icon: 'text-brand-berry' },
  plum: { bg: 'bg-brand-plum-tint', icon: 'text-brand-plum' },
  gold: { bg: 'bg-brand-gold-tint', icon: 'text-brand-berry' },
  lavender: { bg: 'bg-brand-lavender-tint', icon: 'text-brand-plum' },
};

const LIFESTYLE_MOMENTS = [
  { n: 1, icon: Coffee, tone: 'rose', href: '/shop?isFeatured=true' },
  { n: 2, icon: Moon, tone: 'plum', href: '/shop?isBestSeller=true' },
  { n: 3, icon: BookOpen, tone: 'rose', href: '/shop?isNewArrival=true' },
  { n: 4, icon: GraduationCap, tone: 'plum', href: '/shop' },
] as const;

// The texts can be written in Arabic, so every element showing one has
// `dir="auto"`: it reads right to left when the text starts in Arabic.
export function HomeContent() {
  // Every word below comes from the homepage texts (admin → Homepage
  // texts), server-rendered with the page; the defaults fill any gap.
  const texts = useHomepageTexts();
  const story = useBrandStory();
  // The Instagram section follows the store's Instagram account, and goes
  // when the store has none (admin → Contact & social).
  const instagram = useStoreContact().socials.find(
    (link) => link.platform === 'instagram',
  );
  const instagramHandle = instagram
    ? (socialUsernameOf(instagram) ?? 'Instagram')
    : null;
  const characters = CHARACTERS.map(({ n, ...character }) => ({
    ...character,
    name: texts[`characters.${n}.name`],
    tagline: texts[`characters.${n}.tagline`],
    ctaLabel: texts['characters.button'],
  }));
  const lifestyleMoments = LIFESTYLE_MOMENTS.map(({ n, ...moment }) => ({
    ...moment,
    title: texts[`lifestyle.${n}.title`],
    caption: texts[`lifestyle.${n}.caption`],
  }));

  // Each homepage section is its own admin-curated placement (product →
  // "Homepage placement" checkboxes) — independent of each other and of
  // isFeatured/isBestSeller/isNewArrival (those stay /shop's filter tags).
  const homeHero = useProductsByPlacementQuery('HOME_HERO', 1);
  const artStoryWall = useProductsByPlacementQuery('ART_STORY_WALL', 6);
  const tenProductsShowcase = useProductsByPlacementQuery(
    'TEN_PRODUCTS_SHOWCASE',
    10,
  );
  const dollDressUp = useProductsByPlacementQuery('DOLL_DRESS_UP', 8);

  const dressShowcaseSlides = [
    {
      id: 'doll-dress-up',
      label: texts['dressUp.label'],
      icon: Stethoscope,
      tone: 'plum' as const,
      products: dollDressUp.data ?? [],
    },
  ];

  const wallFrames: WallFrame[] = [
    {
      type: 'story',
      eyebrow: texts['artWall.featured.eyebrow'],
      title: texts['artWall.featured.title'],
      narrative: texts['artWall.featured.text'],
      icon: Sparkle,
      tone: 'rose',
      products: artStoryWall.data?.slice(0, 3),
    },
    {
      type: 'quote',
      quote: texts['artWall.quote'],
      attribution: texts['artWall.quoteBy'],
    },
    {
      type: 'story',
      eyebrow: texts['artWall.story.eyebrow'],
      title: texts['artWall.story.title'],
      narrative: texts['artWall.story.text'],
      icon: Moon,
      tone: 'plum',
      products: artStoryWall.data?.slice(3, 6),
      children: (
        <Sticker tone="plum" className="absolute -bottom-3 right-4">
          <span dir="auto">{texts['artWall.story.sticker']}</span>
        </Sticker>
      ),
    },
  ];

  const tenProducts = tenProductsShowcase.data ?? [];
  const isTenProductsLoading = tenProductsShowcase.isLoading;

  return (
    // ADR 0029 §11 — the whole homepage renders on a fixed light brand
    // surface regardless of the site's dark-mode toggle (a section with no
    // explicit background silently inherits the dark `body` background and
    // renders `brand-ink` text as functionally invisible against it — a
    // real bug caught via live visual verification while building this).
    <div className="bg-brand-cream text-brand-ink">
      <BrandHero
        title={texts['hero.title']}
        subtitle="Premium scrubs and lab coats made for long shifts, designed to feel like yours."
        ctaLabel={texts['hero.button']}
        ctaHref="/shop"
        product={homeHero.data?.[0]}
      />

      {/* Brand statement — the hand-lettered tagline, right after the hero
          (which hands off to cream via its wave) so it is the first thing
          read once the hero is scrolled past. */}
      <CalligraphyCard
        src="/brand/calligraphy-tagline.png"
        text="يليق بكِ الطب، فجمالكِ وحده يُداوي"
        eyebrow={texts['calligraphy.eyebrow']}
        crop={{ x: 290, y: 190, width: 830, height: 235 }}
      />

      {/* Character Showcase */}
      <section className="py-section-y mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-8 text-center">
          <p dir="auto" className="font-script text-brand-berry text-2xl">
            {texts['characters.eyebrow']}
          </p>
          <Heading
            level={2}
            as="h2"
            dir="auto"
            className="text-brand-ink dark:text-brand-ink"
          >
            {texts['characters.title']}
          </Heading>
        </div>
        <CharacterCarousel characters={characters} />
      </section>

      {/* Art / Story Wall — consolidates the Featured Collection story, the
          Our Story narrative, and the Brand Philosophy quote into one
          gallery-wall composition. A soft pink wash (instead of plain
          cream) so the "wall" reads as its own page in the world rather
          than a uniform white ecommerce block. */}
      <section className="bg-brand-blush py-section-y">
        <div className="mb-10 text-center">
          <p dir="auto" className="font-script text-brand-berry text-2xl">
            {texts['artWall.eyebrow']}
          </p>
          <Heading
            level={2}
            as="h2"
            dir="auto"
            className="text-brand-ink dark:text-brand-ink"
          >
            {texts['artWall.title']}
          </Heading>
        </div>
        <ArtStoryWall frames={wallFrames} />
      </section>

      {/* 10 Products Showcase — one curated grid pooling Featured/Best
          Sellers/New Arrivals, replacing the three separate shelves. */}
      <section className="py-section-y mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p dir="auto" className="font-script text-brand-berry text-xl">
              {texts['showcase.eyebrow']}
            </p>
            <Heading
              level={3}
              as="h2"
              dir="auto"
              className="text-brand-ink dark:text-brand-ink"
            >
              {texts['showcase.title']}
            </Heading>
          </div>
          <Link
            href="/shop"
            dir="auto"
            className="rounded-brand-pill border-brand-plum text-brand-plum hover:bg-brand-plum hover:text-brand-paper border px-4 py-1.5 text-sm font-semibold"
          >
            {texts['showcase.viewAll']}
          </Link>
        </div>
        <ProductGrid
          products={tenProducts}
          isLoading={isTenProductsLoading}
          skeletonCount={10}
        />
      </section>

      {/* The brand story — words only, as a page-turning book (blush,
          between the cream product grid and the lavender Dress-Up), written
          on the admin's Brand story page. */}
      {story && <BrandStoryBook story={story} />}

      {/* Doll Dress-Up — a pale lavender wash, the sequence's one rare
          accent tint (ADR 0029 §4: gold/lavender, used sparingly), now with
          a slowly morphing blush/lavender liquid behind it. The backdrop sits
          at -z-10 inside this isolated section so the content stays above. */}
      <section className="bg-brand-lavender-tint py-section-y relative isolate overflow-hidden">
        <FluidMorphBg className="-z-10" />
        <div className="mb-10 text-center">
          <p dir="auto" className="font-script text-brand-berry text-2xl">
            {texts['dressUp.eyebrow']}
          </p>
          <Heading
            level={2}
            as="h2"
            dir="auto"
            className="text-brand-ink dark:text-brand-ink"
          >
            {texts['dressUp.title']}
          </Heading>
        </div>
        <DressShowcase slides={dressShowcaseSlides} />
      </section>

      {/* Medical Lifestyle */}
      <section className="py-section-y">
        <div className="mb-8 text-center">
          <p dir="auto" className="font-script text-brand-berry text-2xl">
            {texts['lifestyle.eyebrow']}
          </p>
          <Heading
            level={2}
            as="h2"
            dir="auto"
            className="text-brand-ink dark:text-brand-ink"
          >
            {texts['lifestyle.title']}
          </Heading>
        </div>
        <LifestyleSection moments={lifestyleMoments} />
      </section>

      {/* Rotating Artwork — a purely decorative, auto-advancing carousel.
          Pink bookend, echoing the hero, before the page settles back to
          cream for Instagram/Newsletter. */}
      <section className="bg-brand-blush py-section-y">
        <div className="mb-8 text-center">
          <p dir="auto" className="font-script text-brand-berry text-2xl">
            {texts['artwork.eyebrow']}
          </p>
          <Heading
            level={2}
            as="h2"
            dir="auto"
            className="text-brand-ink dark:text-brand-ink"
          >
            {texts['artwork.title']}
          </Heading>
        </div>
        <RotatingArtwork texts={texts} />
      </section>

      {/* Instagram — the handle and button link to the store's account (admin →
          Contact & social); the tile grid is still decorative (no live feed
          integration). No account, no section. */}
      {instagram && (
        <section className="py-section-y mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8 text-center">
            <a
              href={instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-script text-brand-berry hover:text-brand-plum text-2xl underline-offset-4 hover:underline"
            >
              {instagramHandle}
            </a>
            <Heading
              level={2}
              as="h2"
              dir="auto"
              className="text-brand-ink dark:text-brand-ink"
            >
              {texts['instagram.title']}
            </Heading>
          </div>
          <div
            className="grid grid-cols-2 gap-3 sm:grid-cols-4"
            aria-hidden="true"
          >
            {INSTAGRAM_TILE_TONES.map((tone, index) => (
              <div
                key={`${tone}-${index}`}
                className={cn(
                  'rounded-brand-md flex aspect-square items-center justify-center',
                  INSTAGRAM_TILE_CLASSES[tone].bg,
                )}
              >
                <Sparkle
                  className={cn('h-8 w-8', INSTAGRAM_TILE_CLASSES[tone].icon)}
                />
              </div>
            ))}
          </div>
          <div className="mt-8 flex justify-center">
            <a
              href={instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-brand-pill bg-brand-plum text-brand-paper shadow-brand-tight hover:bg-brand-berry inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold"
            >
              <Instagram className="h-4 w-4" aria-hidden="true" />
              <span dir="auto">{texts['instagram.button']}</span>
              <span className="sr-only">
                {' '}
                ({instagramHandle}, opens in a new tab)
              </span>
            </a>
          </div>
        </section>
      )}

      <div className="pb-section-y px-4 sm:px-6">
        <NewsletterSection texts={texts} />
      </div>

      <TrustBadges texts={texts} />
    </div>
  );
}
