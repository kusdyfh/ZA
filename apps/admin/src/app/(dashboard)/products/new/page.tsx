'use client';

import { Suspense } from 'react';
import { Spinner } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ProductBuilder } from '@/features/products/builder/product-builder';

export default function NewProductPage() {
  return (
    <div>
      <PageHeader
        title="Add product"
        description="Start with the details. Colors, sizes, stock and photos come next, then a final check before publishing."
      />
      <Suspense
        fallback={
          <div className="flex justify-center py-12">
            <Spinner />
          </div>
        }
      >
        <ProductBuilder />
      </Suspense>
    </div>
  );
}
