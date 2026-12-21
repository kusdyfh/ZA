'use client';

import { useState } from 'react';
import {
  Badge,
  Button,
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
  useCustomerSearchQuery,
} from '@/features/customers/api';
import { PasswordResetCard } from '@/features/customers/password-reset-card';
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
      'Find a customer by their email, phone number or customer ID to see their profile and order history.',
    search: 'Email, phone or customer ID',
    searchHint: 'Exact matches only, e.g. sara@example.com or 0770 123 4567.',
    lookUp: 'Search',
    notFound: 'No customer matches that.',
    chooseOne: 'Several accounts use this number. Choose one:',
    marketingOptIn: 'Marketing opt-in',
    orderHistory: 'Order history',
  },
  {
    title: 'العملاء',
    description:
      'ابحث عن عميل ببريده أو رقم هاتفه أو معرّفه لعرض بياناته وسجل طلباته.',
    search: 'البريد أو الهاتف أو معرّف العميل',
    searchHint: 'مطابقة تامة فقط، مثل sara@example.com أو 0770 123 4567.',
    lookUp: 'بحث',
    notFound: 'لا يوجد عميل مطابق.',
    chooseOne: 'أكثر من حساب يستخدم هذا الرقم. اختر واحدًا:',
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
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [chosenId, setChosenId] = useState('');
  const m = useMessages(messages);
  const orders = useMessages(orderMessages);
  const common = useMessages(commonMessages);
  const format = useFormat();

  const searchQuery = useCustomerSearchQuery(search);
  const results = searchQuery.data ?? [];
  const customer =
    results.find((match) => match.id === chosenId) ??
    (results.length === 1 ? results[0] : undefined);
  const ordersQuery = useCustomerOrdersQuery(
    customer?.id ?? '',
    Boolean(customer),
  );

  const isForbidden =
    searchQuery.error instanceof ApiError && searchQuery.error.status === 403;
  const runSearch = () => {
    setChosenId('');
    setSearch(query.trim());
  };

  return (
    <div>
      <PageHeader title={m.title} description={m.description} />
      <form
        className="mb-6 flex flex-wrap items-start gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          runSearch();
        }}
      >
        <Input
          label={m.search}
          helperText={m.searchHint}
          dir="ltr"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="max-w-md"
        />
        <Button
          type="submit"
          className="mt-6"
          isLoading={searchQuery.isFetching}
          disabled={query.trim().length < 3}
        >
          {m.lookUp}
        </Button>
      </form>

      {search && isForbidden && <ForbiddenState />}

      {search &&
        !isForbidden &&
        (searchQuery.isError ||
          (searchQuery.isSuccess && results.length === 0)) && (
          <Text className="text-danger-500">{m.notFound}</Text>
        )}

      {results.length > 1 && (
        <div className="mb-6">
          <Text size="sm" className="mb-2 font-medium">
            {m.chooseOne}
          </Text>
          <ul className="flex flex-wrap gap-2">
            {results.map((match) => (
              <li key={match.id}>
                <Button
                  size="sm"
                  variant={match.id === customer?.id ? 'primary' : 'outline'}
                  aria-pressed={match.id === customer?.id}
                  onClick={() => setChosenId(match.id)}
                >
                  {match.firstName} {match.lastName} · {match.email}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {customer && (
        <>
          <Card className="mb-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <Text size="sm" muted>
                  {common.fields.name}
                </Text>
                <p className="font-medium text-neutral-900 dark:text-neutral-50">
                  {customer.firstName} {customer.lastName}
                </p>
              </div>
              <div>
                <Text size="sm" muted>
                  {common.fields.email}
                </Text>
                <p className="text-neutral-900 dark:text-neutral-50">
                  {customer.email}
                </p>
              </div>
              <div>
                <Text size="sm" muted>
                  {common.fields.phone}
                </Text>
                <p className="text-neutral-900 dark:text-neutral-50" dir="ltr">
                  {customer.phone ?? '—'}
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

          <PasswordResetCard key={customer.id} customer={customer} />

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
