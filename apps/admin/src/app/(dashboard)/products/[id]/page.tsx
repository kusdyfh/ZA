'use client';

import { Suspense, useState } from 'react';
import { useParams } from 'next/navigation';
import { Badge, ErrorState, Spinner, Tabs } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { useProductQuery } from '@/features/products/api';
import { ProductBuilder } from '@/features/products/builder/product-builder';
import { productMessages } from '@/features/products/messages';
import type { ProductStatus } from '@/features/products/types';
import { commonMessages, labelFor, useMessages } from '@/lib/i18n';
import { SpecificationsTab } from './specifications-tab';
import { TagsTab } from './tags-tab';

// Details, variants, stock and photos are all set up in the product builder;
// specifications and tags stay as their own tabs.
const TAB_KEYS = ['product', 'specifications', 'tags'] as const;

const STATUS_TONE: Record<ProductStatus, 'neutral' | 'success' | 'warning'> = {
  DRAFT: 'neutral',
  ACTIVE: 'success',
  ARCHIVED: 'warning',
};

const spinner = (
  <div className="flex justify-center py-12">
    <Spinner />
  </div>
);

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const productId = params.id;
  const [activeTab, setActiveTab] = useState('product');
  const { data: product, isLoading, isError } = useProductQuery(productId);
  const m = useMessages(productMessages).detail;
  const common = useMessages(commonMessages);
  const tabItems = TAB_KEYS.map((key) => ({ key, label: m.tabs[key] }));

  if (isLoading) return spinner;

  if (isError || !product) {
    return (
      <ErrorState title={m.notFound} description={m.notFoundDescription} />
    );
  }

  return (
    <div>
      <PageHeader
        title={product.name}
        description={m.skuLine(product.sku)}
        action={
          <Badge tone={STATUS_TONE[product.status]}>
            {labelFor(common.productStatus, product.status)}
          </Badge>
        }
      />
      <Tabs
        items={tabItems}
        activeKey={activeTab}
        onChange={setActiveTab}
        className="mb-6"
      />
      {/* Kept mounted (only hidden) while another tab is open, so unsaved setup work is not lost. */}
      <div hidden={activeTab !== 'product'}>
        <Suspense fallback={spinner}>
          {/* Keyed so a different product starts from its own saved state. */}
          <ProductBuilder key={product.id} product={product} />
        </Suspense>
      </div>
      {activeTab === 'specifications' && (
        <SpecificationsTab productId={productId} />
      )}
      {activeTab === 'tags' && <TagsTab productId={productId} />}
    </div>
  );
}
