'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  ErrorState,
  Input,
  Pagination,
  Select,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { useTableState } from '@/lib/hooks/use-table-state';
import { useProductsQuery } from '@/features/products/api';
import type { Product, ProductStatus } from '@/features/products/types';
import { PRODUCT_STATUSES } from '@/features/products/types';
import { productMessages } from '@/features/products/messages';
import { commonMessages, labelFor, useFormat, useMessages } from '@/lib/i18n';
import { useState } from 'react';

const STATUS_TONE: Record<ProductStatus, 'neutral' | 'success'> = {
  DRAFT: 'neutral',
  ACTIVE: 'success',
  ARCHIVED: 'neutral',
};

export default function ProductsPage() {
  const router = useRouter();
  const m = useMessages(productMessages).list;
  const common = useMessages(commonMessages);
  const format = useFormat();
  const {
    page,
    limit,
    search,
    sort,
    setPage,
    setLimit,
    setSearch,
    toggleSort,
    sortParam,
  } = useTableState();
  const [status, setStatus] = useState<ProductStatus | ''>('');
  const { data, isLoading, isError } = useProductsQuery({
    page,
    limit,
    search,
    sort: sortParam,
    status: status || undefined,
  });

  if (isError) {
    return <ErrorState />;
  }

  return (
    <div>
      <PageHeader
        title={m.title}
        description={m.description}
        action={
          <Button
            leadingIcon={<Plus className="h-4 w-4" />}
            onClick={() => router.push('/products/new')}
          >
            {m.add}
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <Input
          placeholder={m.searchPlaceholder}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label={m.searchLabel}
          className="max-w-xs"
        />
        <Select
          aria-label={m.filterByStatus}
          className="w-40"
          value={status}
          onChange={(event) =>
            setStatus(event.target.value as ProductStatus | '')
          }
          placeholder={m.allStatuses}
          options={PRODUCT_STATUSES.map((value) => ({
            value,
            label: labelFor(common.productStatus, value),
          }))}
        />
      </div>
      <DataTable
        columns={[
          {
            key: 'name',
            header: m.name,
            sortable: true,
            render: (row: Product) => (
              <Link
                href={`/products/${row.id}`}
                className="font-medium text-pink-700 hover:underline dark:text-pink-300"
              >
                {row.name}
              </Link>
            ),
          },
          {
            key: 'sku',
            header: m.sku,
            sortable: true,
            render: (row: Product) => <span dir="ltr">{row.sku}</span>,
          },
          {
            key: 'status',
            header: m.status,
            sortable: true,
            render: (row: Product) => (
              <Badge tone={STATUS_TONE[row.status]}>
                {labelFor(common.productStatus, row.status)}
              </Badge>
            ),
          },
          {
            key: 'price',
            header: m.price,
            sortable: true,
            align: 'right',
            render: (row: Product) => format.money(row.price, row.currency),
          },
        ]}
        rows={data?.data ?? []}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        sort={sort}
        onSortChange={toggleSort}
        onRowClick={(row) => router.push(`/products/${row.id}`)}
        emptyTitle={m.empty}
        emptyDescription={m.emptyDescription}
        emptyAction={
          <Button onClick={() => router.push('/products/new')}>{m.add}</Button>
        }
      />
      {data && (
        <Pagination
          page={page}
          totalPages={data.meta.totalPages}
          limit={limit}
          onPageChange={setPage}
          onLimitChange={setLimit}
        />
      )}
    </div>
  );
}
