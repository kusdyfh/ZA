import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from '@tanstack/react-query';
import { colorsQueryOptions } from '@/features/colors/api';
import {
  dollSettingsQueryOptions,
  dollsQueryOptions,
} from '@/features/dolls/api';
import { productDetailQueryOptions } from '@/features/products/api';
import { getProductPricing } from '@/features/products/pricing';
import { productReviewsQueryOptions } from '@/features/reviews/api';
import type { ProductReviews } from '@/features/reviews/types';
import { sizesQueryOptions } from '@/features/sizes/api';
import { buildMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/json-ld';
import { ApiError } from '@/lib/api/client';
import { ProductDetailContent } from './product-detail-content';

interface PageProps {
  // A promise since Next 15.
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const queryClient = new QueryClient();
    const detail = await queryClient.fetchQuery(
      productDetailQueryOptions(slug),
    );
    return buildMetadata({
      title: detail.product.name,
      description:
        detail.product.metaDescription ??
        detail.product.shortDescription ??
        undefined,
      path: `/products/${slug}`,
      image: detail.product.ogImageUrl ?? undefined,
    });
  } catch {
    return buildMetadata({
      title: 'Product not found',
      path: `/products/${slug}`,
      noIndex: true,
    });
  }
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const queryClient = new QueryClient();

  try {
    const detail = await queryClient.fetchQuery(
      productDetailQueryOptions(slug),
    );
    await Promise.all([
      queryClient.prefetchQuery(productReviewsQueryOptions(detail.product.id)),
      // The names of its colors and sizes, and the doll offered with it, in
      // its color: all there from the start, so the button never moves.
      queryClient.prefetchQuery(colorsQueryOptions({ limit: 100 })),
      queryClient.prefetchQuery(sizesQueryOptions({ limit: 100 })),
      queryClient.prefetchQuery(dollsQueryOptions()),
      queryClient.prefetchQuery(dollSettingsQueryOptions()),
    ]);

    const reviews = queryClient.getQueryData<ProductReviews>(
      productReviewsQueryOptions(detail.product.id).queryKey,
    );

    return (
      <HydrationBoundary state={dehydrate(queryClient)}>
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: detail.product.name,
            description:
              detail.product.description ??
              detail.product.shortDescription ??
              undefined,
            image: detail.product.ogImageUrl ?? undefined,
            sku: detail.product.sku,
            offers: {
              '@type': 'Offer',
              priceCurrency: detail.product.currency,
              price: getProductPricing(detail.product).price,
              availability: 'https://schema.org/InStock',
            },
            ...(reviews && reviews.summary.reviewCount > 0
              ? {
                  aggregateRating: {
                    '@type': 'AggregateRating',
                    ratingValue: reviews.summary.averageRating,
                    reviewCount: reviews.summary.reviewCount,
                  },
                }
              : {}),
          }}
        />
        <ProductDetailContent slug={slug} />
      </HydrationBoundary>
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
    }
    throw error;
  }
}
