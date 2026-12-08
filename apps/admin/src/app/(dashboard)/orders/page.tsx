'use client';

import { useRouter } from 'next/navigation';
import {
  Badge,
  DataTable,
  ErrorState,
  Input,
  Pagination,
  Select,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { useTableState } from '@/lib/hooks/use-table-state';
import { useOrdersQuery } from '@/features/orders/api';
import {
  ORDER_STATUSES,
  type Order,
  type OrderStatus,
} from '@/features/orders/types';
import { useState } from 'react';
import { orderMessages } from '@/features/orders/messages';
import { commonMessages, labelFor, useFormat, useMessages } from '@/lib/i18n';

const STATUS_TONE: Record<
  OrderStatus,
  'neutral' | 'info' | 'warning' | 'success' | 'danger'
> = {
  PENDING: 'neutral',
  CONFIRMED: 'info',
  PREPARING: 'info',
  PACKED: 'info',
  SHIPPED: 'warning',
  DELIVERED: 'success',
  CANCELLED: 'danger',
  RETURNED: 'danger',
};

export default function OrdersPage() {
  const router = useRouter();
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
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const m = useMessages(orderMessages);
  const common = useMessages(commonMessages);
  const format = useFormat();
  const { data, isLoading, isError } = useOrdersQuery({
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
      <PageHeader title={m.title} description={m.description} />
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
          className="w-44"
          value={status}
          onChange={(event) =>
            setStatus(event.target.value as OrderStatus | '')
          }
          placeholder={m.allStatuses}
          options={ORDER_STATUSES.map((value) => ({
            value,
            label: labelFor(common.orderStatus, value),
          }))}
        />
      </div>
      <DataTable
        columns={[
          {
            key: 'orderNumber',
            header: m.orderNumber,
            sortable: true,
            render: (row: Order) => (
              <button
                type="button"
                onClick={() => router.push(`/orders/${row.id}`)}
                dir="ltr"
                className="whitespace-nowrap font-medium text-pink-700 hover:underline dark:text-pink-300"
              >
                {row.orderNumber}
              </button>
            ),
          },
          {
            key: 'customerNameSnapshot',
            header: common.fields.customer,
            render: (row: Order) => row.customerNameSnapshot,
          },
          {
            key: 'status',
            header: common.fields.status,
            sortable: true,
            render: (row: Order) => (
              <Badge tone={STATUS_TONE[row.status]}>
                {labelFor(common.orderStatus, row.status)}
              </Badge>
            ),
          },
          {
            key: 'total',
            header: common.fields.total,
            sortable: true,
            align: 'right',
            render: (row: Order) => format.money(row.total, row.currencyCode),
          },
          {
            key: 'createdAt',
            header: m.placed,
            sortable: true,
            render: (row: Order) => format.date(row.createdAt),
          },
        ]}
        rows={data?.data ?? []}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        sort={sort}
        onSortChange={toggleSort}
        onRowClick={(row) => router.push(`/orders/${row.id}`)}
        emptyTitle={m.noOrders}
        emptyDescription={m.noOrdersDescription}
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
