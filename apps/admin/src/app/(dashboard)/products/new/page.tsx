'use client';

import { Suspense } from 'react';
import { Spinner } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ProductBuilder } from '@/features/products/builder/product-builder';
import { productMessages } from '@/features/products/messages';
import { useMessages } from '@/lib/i18n';

export default function NewProductPage() {
  const m = useMessages(productMessages).newPage;
  return (
    <div>
      <PageHeader title={m.title} description={m.description} />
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
