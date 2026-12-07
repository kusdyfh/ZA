import { cn } from '@za/shared';
import type { OrderStatus } from '../types';
import {
  ORDER_STATUS_COPY,
  orderStatusKind,
  type OrderStatusKind,
} from '../order-status';

const KIND_CLASS: Record<OrderStatusKind, string> = {
  active:
    'bg-brand-blush text-brand-plum dark:bg-pink-500/15 dark:text-pink-300',
  delivered:
    'bg-brand-success/20 text-brand-success-text dark:bg-emerald-500/15 dark:text-emerald-300',
  closed:
    'bg-brand-error-tint text-brand-error dark:bg-red-500/15 dark:text-red-300',
};

/** The order's status in the customer's words ("On the way"), never the raw enum. */
export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        KIND_CLASS[orderStatusKind(status)],
        className,
      )}
    >
      {ORDER_STATUS_COPY[status].label}
    </span>
  );
}
