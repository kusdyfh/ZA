import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from '@tanstack/react-query';
import {
  collectionProductsQueryOptions,
  collectionsQueryOptions,
} from '@/features/collections/api';
import { buildMetadata } from '@/lib/seo';
import { CollectionContent } from './collection-content';

interface PageProps {
  // A promise since Next 15.
  params: Promise<{ slug: string }>;
}

/** No `GET /collections/:slug` endpoint exists — collections are few and the list is unpaginated, so a slug lookup means searching the already-fetched list (a pure lookup, not fabricated data), same reasoning as categories. */
async function resolveCollection(slug: string, queryClient: QueryClient) {
  const collections = await queryClient.fetchQuery(collectionsQueryOptions());
  return collections.find((collection) => collection.slug === slug) ?? null;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const queryClient = new QueryClient();
  const collection = await resolveCollection(slug, queryClient);
  if (!collection) {
    return buildMetadata({
      title: 'Collection not found',
      path: `/collections/${slug}`,
      noIndex: true,
    });
  }
  return buildMetadata({
    title: collection.name,
    description:
      collection.description ??
      `Shop the ${collection.name} collection at ZA Store.`,
    path: `/collections/${slug}`,
  });
}

export default async function CollectionPage({ params }: PageProps) {
  const { slug } = await params;
  const queryClient = new QueryClient();
  const collection = await resolveCollection(slug, queryClient);

  if (!collection) {
    notFound();
  }

  await queryClient.prefetchQuery(
    collectionProductsQueryOptions(collection.id),
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <CollectionContent collection={collection} />
    </HydrationBoundary>
  );
}
