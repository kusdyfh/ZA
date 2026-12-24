'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { formatContactPhone } from '@za/shared';
import {
  Badge,
  Card,
  DataTable,
  ErrorState,
  ForbiddenState,
  Spinner,
  Text,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ApiError } from '@/lib/api/client';
import {
  useCustomerOrdersQuery,
  useCustomerQuery,
} from '@/features/customers/api';
import { customerMessages } from '@/features/customers/messages';
import { PasswordResetCard } from '@/features/customers/password-reset-card';
import { orderMessages } from '@/features/orders/messages';
import type { Order, OrderStatus } from '@/features/orders/types';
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

export default function CustomerPage() {
  const params = useParams<{ id: string }>();
  const customerId = params.id;
  const router = useRouter();
  const m = useMessages(customerMessages);
  const orders = useMessages(orderMessages);
  const common = useMessages(commonMessages);
  const format = useFormat();
  const { data: customer, isLoading, error } = useCustomerQuery(customerId);
  const ordersQuery = useCustomerOrdersQuery(customerId, Boolean(customer));

  const backLink = (
    <Link
      href="/customers"
      className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-neutral-50"
    >
      <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
      {m.allCustomers}
    </Link>
  );

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (error instanceof ApiError && error.status === 403) {
    return <ForbiddenState />;
  }

  if (error || !customer) {
    return (
      <div>
        {backLink}
        <ErrorState title={m.notFound} description={m.notFoundDescription} />
      </div>
    );
  }

  return (
    <div>
      {backLink}
      <PageHeader
        title={`${customer.firstName} ${customer.lastName}`}
        description={m.signedUpOn(format.date(customer.createdAt))}
      />

      <Card className="mb-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Text size="sm" muted>
              {common.fields.email}
            </Text>
            <p className="break-all text-neutral-900 dark:text-neutral-50">
              <span dir="ltr">{customer.email}</span>
            </p>
          </div>
          <div>
            <Text size="sm" muted>
              {common.fields.phone}
            </Text>
            <p className="text-neutral-900 dark:text-neutral-50">
              {customer.phone ? (
                <span dir="ltr" className="inline-block">
                  {formatContactPhone(customer.phone)}
                </span>
              ) : (
                common.none
              )}
            </p>
          </div>
          <div>
            <Text size="sm" muted>
              {m.marketingOptIn}
            </Text>
            <Badge tone={customer.marketingOptIn ? 'success' : 'neutral'}>
              {customer.marketingOptIn ? common.yes : common.no}
            </Badge>
          </div>
        </div>
      </Card>

      <PasswordResetCard customer={customer} />

      <Text size="sm" className="mb-2 font-medium">
        {m.orderHistory}
      </Text>
      <DataTable
        columns={[
          {
            key: 'orderNumber',
            header: orders.orderNumber,
            render: (row: Order) => (
              <Link
                href={`/orders/${row.id}`}
                onClick={(event) => event.stopPropagation()}
                dir="ltr"
                className="whitespace-nowrap font-medium text-pink-700 hover:underline dark:text-pink-300"
              >
                {row.orderNumber}
              </Link>
            ),
          },
          {
            key: 'status',
            header: common.fields.status,
            render: (row: Order) => (
              <Badge tone={STATUS_TONE[row.status]}>
                {labelFor(common.orderStatus, row.status)}
              </Badge>
            ),
          },
          {
            key: 'total',
            header: common.fields.total,
            align: 'right',
            render: (row: Order) => format.money(row.total, row.currencyCode),
          },
          {
            key: 'createdAt',
            header: orders.placed,
            render: (row: Order) => format.date(row.createdAt),
          },
        ]}
        rows={ordersQuery.data ?? []}
        rowKey={(row) => row.id}
        isLoading={ordersQuery.isLoading}
        onRowClick={(row) => router.push(`/orders/${row.id}`)}
        emptyTitle={orders.noOrders}
      />
    </div>
  );
}
