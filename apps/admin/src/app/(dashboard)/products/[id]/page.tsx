'use client';

import { Suspense, useState } from 'react';
import { useParams } from 'next/navigation';
import { Badge, ErrorState, Spinner, Tabs } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { useProductQuery } from '@/features/products/api';
import { ProductBuilder } from '@/features/products/builder/product-builder';
import type { ProductStatus } from '@/features/products/types';
import { SpecificationsTab } from './specifications-tab';
import { TagsTab } from './tags-tab';

// Details, variants, stock and photos are all set up in the product builder;
// specifications and tags stay as their own tabs.
const TAB_ITEMS = [
  { key: 'product', label: 'Product setup' },
  { key: 'specifications', label: 'Specifications' },
  { key: 'tags', label: 'Tags' },
];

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

  if (isLoading) return spinner;

  if (isError || !product) {
    return <ErrorState title="Product not found" description="It may have been deleted, or the id is wrong." />;
  }

  return (
    <div>
      <PageHeader
        title={product.name}
        description={`SKU ${product.sku}`}
        action={<Badge tone={STATUS_TONE[product.status]}>{product.status}</Badge>}
      />
      <Tabs items={TAB_ITEMS} activeKey={activeTab} onChange={setActiveTab} className="mb-6" />
      {/* Kept mounted (only hidden) while another tab is open, so unsaved setup work is not lost. */}
      <div hidden={activeTab !== 'product'}>
        <Suspense fallback={spinner}>
          {/* Keyed so a different product starts from its own saved state. */}
          <ProductBuilder key={product.id} product={product} />
        </Suspense>
      </div>
      {activeTab === 'specifications' && <SpecificationsTab productId={productId} />}
      {activeTab === 'tags' && <TagsTab productId={productId} />}
    </div>
  );
}
