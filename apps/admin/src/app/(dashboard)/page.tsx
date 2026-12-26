'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ShoppingCart,
  Star,
  type LucideIcon,
} from 'lucide-react';
import { Badge, Callout, Card, DataTable, Skeleton, Text } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import {
  useOrderTotalQuery,
  usePendingOrderTotalQuery,
  useRecentOrdersQuery,
} from '@/features/dashboard/api';
import { NewCollaborationsNotice } from '@/features/collaborations/new-collaborations-notice';
import { useLowStockQuery } from '@/features/inventory/api';
import { usePendingReviewsQuery } from '@/features/reviews/api';
import type { Order, OrderStatus } from '@/features/orders/types';
import {
  commonMessages,
  defineMessages,
  labelFor,
  useFormat,
  useMessages,
} from '@/lib/i18n';

const messages = defineMessages(
  {
    title: 'Dashboard',
    description:
      'A snapshot of the store — composed from existing list endpoints.',
    callout:
      "There's no analytics/stats endpoint yet, so these numbers are each their own lightweight request, and there's no customer count at all (no customer list endpoint exists).",
    totalOrders: 'Total orders',
    pendingOrders: 'Pending orders',
    lowStockItems: 'Low-stock items',
    reviewsAwaiting: 'Reviews awaiting moderation',
    recentOrders: 'Recent orders',
    orderNumber: 'Order #',
    placed: 'Placed',
    noOrders: 'No orders yet',
  },
  {
    title: 'الرئيسية',
    description: 'نظرة سريعة على أحوال المتجر.',
    callout:
      'هذه الأرقام تُحسب مباشرة من قوائم الطلبات والمخزون والتقييمات. لا تتوفر بعد إحصائيات مفصّلة أو عدد العملاء.',
    totalOrders: 'إجمالي الطلبات',
    pendingOrders: 'طلبات قيد الانتظار',
    lowStockItems: 'منتجات مخزونها منخفض',
    reviewsAwaiting: 'تقييمات بانتظار المراجعة',
    recentOrders: 'أحدث الطلبات',
    orderNumber: 'رقم الطلب',
    placed: 'تاريخ الطلب',
    noOrders: 'لا توجد طلبات بعد',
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

function StatCard({
  icon: Icon,
  label,
  value,
  isLoading,
  href,
}: {
  icon: LucideIcon;
  label: string;
  value: number | undefined;
  isLoading: boolean;
  href: string;
}) {
  return (
    <Link href={href}>
      <Card className="transition-shadow hover:shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <Text size="sm" muted>
              {label}
            </Text>
            {isLoading ? (
              <Skeleton className="mt-1 h-8 w-16" />
            ) : (
              <p className="font-display text-3xl font-semibold text-neutral-900 dark:text-neutral-50">
                {value ?? '—'}
              </p>
            )}
          </div>
          <Icon
            className="h-8 w-8 text-pink-400 dark:text-pink-300"
            aria-hidden="true"
          />
        </div>
      </Card>
    </Link>
  );
}

export default function DashboardPage() {
  const orderTotal = useOrderTotalQuery();
  const pendingOrderTotal = usePendingOrderTotalQuery();
  const lowStock = useLowStockQuery();
  const pendingReviews = usePendingReviewsQuery();
  const recentOrders = useRecentOrdersQuery();
  const m = useMessages(messages);
  const common = useMessages(commonMessages);
  const format = useFormat();

  return (
    <div>
      <PageHeader title={m.title} description={m.description} />
      <NewCollaborationsNotice />
      <Callout className="mb-6">{m.callout}</Callout>
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={ShoppingCart}
          label={m.totalOrders}
          value={orderTotal.data?.meta.total}
          isLoading={orderTotal.isLoading}
          href="/orders"
        />
        <StatCard
          icon={ShoppingCart}
          label={m.pendingOrders}
          value={pendingOrderTotal.data?.meta.total}
          isLoading={pendingOrderTotal.isLoading}
          href="/orders"
        />
        <StatCard
          icon={AlertTriangle}
          label={m.lowStockItems}
          value={lowStock.data?.length}
          isLoading={lowStock.isLoading}
          href="/inventory"
        />
        <StatCard
          icon={Star}
          label={m.reviewsAwaiting}
          value={pendingReviews.data?.length}
          isLoading={pendingReviews.isLoading}
          href="/reviews"
        />
      </div>

      <Text size="sm" className="mb-2 font-medium">
        {m.recentOrders}
      </Text>
      <DataTable
        columns={[
          {
            key: 'orderNumber',
            header: m.orderNumber,
            render: (row: Order) => (
              <Link
                href={`/orders/${row.id}`}
                dir="ltr"
                className="whitespace-nowrap font-medium text-pink-700 hover:underline dark:text-pink-300"
              >
                {row.orderNumber}
              </Link>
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
            header: m.placed,
            render: (row: Order) => format.dateTime(row.createdAt),
          },
        ]}
        rows={recentOrders.data?.data ?? []}
        rowKey={(row) => row.id}
        isLoading={recentOrders.isLoading}
        emptyTitle={m.noOrders}
      />
    </div>
  );
}
