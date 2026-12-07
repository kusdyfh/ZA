import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { formatCurrency } from '@za/shared';
import type { Order } from '../types';
import {
  ORDER_STATUS_COPY,
  formatOrderDate,
  summarizeItems,
} from '../order-status';
import { OrderStatusBadge } from './order-status-badge';
import { OrderProgressBar } from './order-progress';

/** An order still on its way: where it is, what happens next, and its progress. */
export function ActiveOrderCard({ order }: { order: Order }) {
  return (
    <Link
      href={`/account/orders/${order.id}`}
      className="rounded-brand-lg border-brand-petal-100 bg-brand-paper hover:shadow-brand-tight group block border p-5 transition-shadow dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700 dark:hover:shadow-none"
    >
      {/* Wraps the badge under the order number on a narrow screen, rather than splitting the number. */}
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <p className="text-brand-ink font-medium dark:text-neutral-50">
            Order #{order.orderNumber}
          </p>
          <p className="text-brand-mauve text-xs dark:text-neutral-400">
            Placed {formatOrderDate(order.createdAt)} ·{' '}
            {formatCurrency(order.total, { currency: order.currencyCode })}
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>
      <p className="text-brand-ink mt-3 truncate text-sm font-medium dark:text-neutral-200">
        {summarizeItems(order.items)}
      </p>
      <p className="text-brand-ink/80 text-sm dark:text-neutral-400">
        {ORDER_STATUS_COPY[order.status].description}
      </p>
      <OrderProgressBar order={order} className="mt-4" />
      <span className="text-brand-plum mt-4 inline-flex items-center gap-1 text-sm font-medium group-hover:underline dark:text-pink-300">
        Track order
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </span>
    </Link>
  );
}

/** A delivered, cancelled or returned order, as one compact row. */
export function PastOrderRow({ order }: { order: Order }) {
  return (
    <Link
      href={`/account/orders/${order.id}`}
      className="rounded-brand-md border-brand-petal-100 bg-brand-paper hover:shadow-brand-tight flex flex-col gap-2 border p-4 transition-shadow sm:flex-row sm:items-center sm:justify-between sm:gap-4 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700 dark:hover:shadow-none"
    >
      <div className="min-w-0">
        <p className="text-brand-ink font-medium dark:text-neutral-50">
          Order #{order.orderNumber}
        </p>
        <p className="text-brand-mauve truncate text-xs dark:text-neutral-400">
          {formatOrderDate(order.createdAt)} · {summarizeItems(order.items)}
        </p>
      </div>
      <div className="flex items-center justify-between gap-3 sm:shrink-0 sm:justify-end">
        <OrderStatusBadge status={order.status} />
        <span className="text-brand-ink text-sm font-medium dark:text-neutral-50">
          {formatCurrency(order.total, { currency: order.currencyCode })}
        </span>
      </div>
    </Link>
  );
}
