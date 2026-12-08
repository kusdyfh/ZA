'use client';

import { useState } from 'react';
import {
  Badge,
  Button,
  Callout,
  Card,
  DataTable,
  ForbiddenState,
  Input,
  Text,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ApiError } from '@/lib/api/client';
import {
  useCustomerOrdersQuery,
  useCustomerQuery,
} from '@/features/customers/api';
import type { Order, OrderStatus } from '@/features/orders/types';
import { orderMessages } from '@/features/orders/messages';
import {
  commonMessages,
  defineMessages,
  labelFor,
  useFormat,
  useMessages,
} from '@/lib/i18n';

const messages = defineMessages(
  {
    title: 'Customers',
    description:
      'Look up a customer by ID to see their profile and order history.',
    callout:
      'There\'s no "list all customers" endpoint yet — look one up by ID (found on an order\'s detail page, or share the id a customer gives support).',
    customerId: 'Customer ID',
    lookUp: 'Look up',
    notFound: 'Customer not found.',
    marketingOptIn: 'Marketing opt-in',
    orderHistory: 'Order history',
  },
  {
    title: 'العملاء',
    description: 'ابحث عن عميل بمعرّفه لعرض بياناته وسجل طلباته.',
    callout:
      'لا تتوفر قائمة بكل العملاء بعد — ابحث عن العميل بمعرّفه (تجده في صفحة تفاصيل الطلب، أو اطلبه من العميل).',
    customerId: 'معرّف العميل',
    lookUp: 'بحث',
    notFound: 'لم يُعثر على العميل.',
    marketingOptIn: 'يقبل الرسائل التسويقية',
    orderHistory: 'سجل الطلبات',
  },
);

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

export default function CustomersPage() {
  const [customerId, setCustomerId] = useState('');
  const [lookedUpId, setLookedUpId] = useState('');
  const m = useMessages(messages);
  const orders = useMessages(orderMessages);
  const common = useMessages(commonMessages);
  const format = useFormat();

  const customerQuery = useCustomerQuery(lookedUpId, Boolean(lookedUpId));
  const ordersQuery = useCustomerOrdersQuery(lookedUpId, Boolean(lookedUpId));

  const isForbidden =
    customerQuery.error instanceof ApiError &&
    customerQuery.error.status === 403;

  return (
    <div>
      <PageHeader title={m.title} description={m.description} />
      <Callout className="mb-4">{m.callout}</Callout>
      <div className="mb-6 flex flex-wrap items-end gap-3">
        <Input
          label={m.customerId}
          dir="ltr"
          value={customerId}
          onChange={(event) => setCustomerId(event.target.value)}
          className="max-w-md"
        />
        <Button
          onClick={() => setLookedUpId(customerId.trim())}
          disabled={!customerId.trim()}
        >
          {m.lookUp}
        </Button>
      </div>

      {lookedUpId && isForbidden && <ForbiddenState />}

      {lookedUpId && !isForbidden && customerQuery.isError && (
        <Text className="text-danger-500">{m.notFound}</Text>
      )}

      {lookedUpId && customerQuery.data && (
        <>
          <Card className="mb-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <Text size="sm" muted>
                  {common.fields.name}
                </Text>
                <p className="font-medium text-neutral-900 dark:text-neutral-50">
                  {customerQuery.data.firstName} {customerQuery.data.lastName}
                </p>
              </div>
              <div>
                <Text size="sm" muted>
                  {common.fields.email}
                </Text>
                <p className="text-neutral-900 dark:text-neutral-50">
                  {customerQuery.data.email}
                </p>
              </div>
              <div>
                <Text size="sm" muted>
                  {common.fields.phone}
                </Text>
                <p className="text-neutral-900 dark:text-neutral-50" dir="ltr">
                  {customerQuery.data.phone ?? '—'}
                </p>
              </div>
              <div>
                <Text size="sm" muted>
                  {m.marketingOptIn}
                </Text>
                <Badge
                  tone={
                    customerQuery.data.marketingOptIn ? 'success' : 'neutral'
                  }
                >
                  {customerQuery.data.marketingOptIn ? common.yes : common.no}
                </Badge>
              </div>
            </div>
          </Card>

          <Text size="sm" className="mb-2 font-medium">
            {m.orderHistory}
          </Text>
          <DataTable
            columns={[
              {
                key: 'orderNumber',
                header: orders.orderNumber,
                render: (row: Order) => row.orderNumber,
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
                render: (row: Order) =>
                  format.money(row.total, row.currencyCode),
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
            emptyTitle={orders.noOrders}
          />
        </>
      )}
    </div>
  );
}
