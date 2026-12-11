'use client';

import { Pagination } from '@za/ui';
import { DoodleUnderline } from '@/components/brand';
import { useProductsQuery } from '@/features/products/api';
import { ProductGrid } from '@/features/products/components/product-grid';
import { useShopFilters } from '@/features/products/use-shop-filters';

/**
 * No filter panel and no sort control: the store carries a handful of
 * products, so the page simply shows them all. Filter and sort params in the
 * URL (?brandId=, ?sort=, …) still apply, so older links keep working.
 */
export function ShopContent() {
  const filters = useShopFilters();
  const { data, isLoading, isError } = useProductsQuery({
    page: filters.page,
    limit: 20,
    search: filters.search || undefined,
    sort: filters.sort,
    categoryId: filters.categoryId,
    brandId: filters.brandId,
    colorId: filters.colorId,
    sizeId: filters.sizeId,
    isFeatured: filters.isFeatured,
    isBestSeller: filters.isBestSeller,
    isNewArrival: filters.isNewArrival,
    priceMin: filters.priceMin,
    priceMax: filters.priceMax,
  });

  return (
    <div className="bg-brand-cream dark:bg-transparent">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="font-display text-brand-ink text-3xl font-semibold dark:text-neutral-50">
            Shop
          </h1>
          <DoodleUnderline className="text-brand-rose/50 mt-1 dark:text-neutral-700" />
        </div>

        {isError ? (
          <p className="text-danger-500 text-sm">
            Something went wrong loading products. Please try again.
          </p>
        ) : (
          <>
            <ProductGrid products={data?.data ?? []} isLoading={isLoading} />
            {data && data.meta.totalPages > 1 && (
              <div className="mt-6">
                <Pagination
                  page={filters.page}
                  totalPages={data.meta.totalPages}
                  limit={20}
                  onPageChange={(page) =>
                    filters.setParams({ page: String(page) }, false)
                  }
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
