import type { Metadata } from 'next';
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from '@tanstack/react-query';
import {
  bestSellersQueryOptions,
  featuredProductsQueryOptions,
  newArrivalsQueryOptions,
} from '@/features/products/api';
import { boxProductsQueryOptions } from '@/features/box/api';
import { brandStoryQueryOptions } from '@/features/cms/brand-story';
import {
  dollSettingsQueryOptions,
  dollsQueryOptions,
} from '@/features/dolls/api';
import { homepageTextsQueryOptions } from '@/features/cms/homepage-texts';
import { instagramPostsQueryOptions } from '@/features/cms/instagram-posts';
import { buildMetadata, SITE_URL } from '@/lib/seo';
import { JsonLd } from '@/components/json-ld';
import { HomeContent } from './home-content';

export function generateMetadata(): Metadata {
  return buildMetadata({
    title: 'ZA Store — Soft, modern medical wear',
    description:
      'Premium scrubs, lab coats, and accessories — made for long shifts, designed to feel like yours.',
    path: '/',
  });
}

export default async function HomePage() {
  const queryClient = new QueryClient();
  await Promise.all([
    queryClient.prefetchQuery(featuredProductsQueryOptions()),
    queryClient.prefetchQuery(bestSellersQueryOptions()),
    queryClient.prefetchQuery(newArrivalsQueryOptions()),
    // Server-rendered with the page, so an edited heading never flashes its default first.
    queryClient.prefetchQuery(homepageTextsQueryOptions()),
    // Likewise the brand story's book.
    queryClient.prefetchQuery(brandStoryQueryOptions()),
    // And the Instagram posts, so the section never jumps from tiles to posts.
    queryClient.prefetchQuery(instagramPostsQueryOptions()),
    // And the outfits on the rail, so they are there with the page.
    queryClient.prefetchQuery(boxProductsQueryOptions()),
    // And the dolls in their cabinet, with what is written for them.
    queryClient.prefetchQuery(dollsQueryOptions()),
    queryClient.prefetchQuery(dollSettingsQueryOptions()),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'ZA Store',
          url: SITE_URL,
        }}
      />
      <HomeContent />
    </HydrationBoundary>
  );
}
