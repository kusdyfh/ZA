import type {
  Order,
  OrderItem,
  OrderStatus,
  OrderStatusHistoryEntry,
} from './types';

/**
 * The stages every delivered order passes through, in order. The API's
 * OrderPolicy forbids skipping one, so reaching a stage means every
 * earlier stage was reached too.
 */
export const ORDER_JOURNEY = [
  'CONFIRMED',
  'PREPARING',
  'PACKED',
  'SHIPPED',
  'DELIVERED',
] as const satisfies readonly OrderStatus[];

export type JourneyStatus = (typeof ORDER_JOURNEY)[number];

/** active: still on its way · delivered: arrived · closed: cancelled or returned. */
export type OrderStatusKind = 'active' | 'delivered' | 'closed';

interface OrderStatusCopy {
  /** Short name, for badges and the progress steps. */
  label: string;
  /** Where the order is now and what happens next, in the customer's terms. */
  description: string;
}

export const ORDER_STATUS_COPY: Record<OrderStatus, OrderStatusCopy> = {
  PENDING: {
    label: 'Received',
    description: "We've received your order and will confirm it shortly.",
  },
  CONFIRMED: {
    label: 'Confirmed',
    description: "Your order is confirmed. We'll start preparing it soon.",
  },
  PREPARING: {
    label: 'Preparing',
    description: "We're getting your items ready.",
  },
  PACKED: {
    label: 'Packed',
    description: 'Your order is packed and waiting for the courier.',
  },
  SHIPPED: {
    label: 'On the way',
    description: 'Your order is with the courier and on its way to you.',
  },
  DELIVERED: {
    label: 'Delivered',
    description: 'Your order has been delivered. Enjoy!',
  },
  CANCELLED: {
    label: 'Cancelled',
    description: 'This order was cancelled.',
  },
  RETURNED: {
    label: 'Returned',
    description: 'This order was returned.',
  },
};

export function orderStatusKind(status: OrderStatus): OrderStatusKind {
  if (status === 'DELIVERED') return 'delivered';
  if (status === 'CANCELLED' || status === 'RETURNED') return 'closed';
  return 'active';
}

/**
 * done: reached and behind it · current: where the order is now ·
 * upcoming: not reached yet · stopped: the order left the journey here
 * (cancelled or returned).
 */
export type JourneyStepState = 'done' | 'current' | 'upcoming' | 'stopped';

export interface JourneyStep {
  status: OrderStatus;
  label: string;
  state: JourneyStepState;
  /** When the order reached this step; null while it hasn't. */
  reachedAt: string | null;
  /** The note the store wrote with this step, if any. */
  note: string | null;
}

/**
 * The steps to draw for an order's progress. An active order shows the
 * whole journey, the stages it hasn't reached yet included. A cancelled
 * order shows only the stages it reached, then where it was cancelled;
 * a returned one, the full journey and then the return.
 */
export function getOrderJourney(
  order: Pick<Order, 'status' | 'statusHistory'>,
): JourneyStep[] {
  const entries = new Map<OrderStatus, OrderStatusHistoryEntry>();
  for (const entry of order.statusHistory) {
    // Each status is entered at most once; keep the first if the API ever repeats one.
    if (!entries.has(entry.status)) entries.set(entry.status, entry);
  }

  const journeyIndex = (ORDER_JOURNEY as readonly OrderStatus[]).indexOf(
    order.status,
  );
  // How far along the journey the order got. Off the journey (cancelled,
  // returned), that's the furthest stage its history records.
  let furthest = journeyIndex;
  if (journeyIndex === -1) {
    ORDER_JOURNEY.forEach((status, index) => {
      if (entries.has(status)) furthest = index;
    });
  }

  const step = (status: OrderStatus, state: JourneyStepState) => ({
    status,
    label: ORDER_STATUS_COPY[status].label,
    state,
    reachedAt: entries.get(status)?.createdAt ?? null,
    note: entries.get(status)?.note ?? null,
  });

  const kind = orderStatusKind(order.status);
  const journey = ORDER_JOURNEY.map((status, index) => {
    if (index > furthest) return step(status, 'upcoming');
    if (index === furthest && kind === 'active') return step(status, 'current');
    return step(status, 'done');
  });

  if (order.status === 'CANCELLED') {
    return [...journey.slice(0, furthest + 1), step('CANCELLED', 'stopped')];
  }
  if (order.status === 'RETURNED') {
    return [...journey, step('RETURNED', 'stopped')];
  }
  return journey;
}

/** "Abaya", "Abaya and Scarf", or "Abaya, Scarf and 2 more". */
export function summarizeItems(
  items: Pick<OrderItem, 'productNameSnapshot'>[],
) {
  const names = items.map((item) => item.productNameSnapshot);
  if (names.length <= 2) return names.join(' and ');
  return `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`;
}

/** How many pieces the order holds (an item ordered twice counts twice). */
export function countPieces(items: Pick<OrderItem, 'quantity'>[]) {
  return items.reduce((total, item) => total + item.quantity, 0);
}

const PAYMENT_STATUS_LABEL: Record<string, string> = {
  PENDING: 'Awaiting payment',
  AWAITING_COLLECTION: 'Pay when it arrives',
  PAID: 'Paid',
  PARTIALLY_REFUNDED: 'Partly refunded',
  REFUNDED: 'Refunded',
  FAILED: 'Payment failed',
};

const PAYMENT_METHOD_LABEL: Record<string, string> = {
  COD: 'Cash on delivery',
  CARD: 'Card',
};

/** "Cash on delivery · Pay when it arrives", in the customer's terms. */
export function describePayment(
  order: Pick<Order, 'paymentMethod' | 'paymentStatus'>,
) {
  const method =
    PAYMENT_METHOD_LABEL[order.paymentMethod] ?? order.paymentMethod;
  const status = PAYMENT_STATUS_LABEL[order.paymentStatus];
  return status ? `${method} · ${status}` : method;
}

/** "Delivery usually takes 2–4 days." from the delivery method's estimate. */
export function describeDeliveryEstimate({
  minDays,
  maxDays,
}: {
  minDays: number;
  maxDays: number;
}) {
  if (minDays === maxDays) {
    return `Delivery usually takes ${minDays} ${minDays === 1 ? 'day' : 'days'}.`;
  }
  return `Delivery usually takes ${minDays}–${maxDays} days.`;
}

/** "8 Dec 2026". Fixed to English to match the rest of the store's text. */
export function formatOrderDate(value: string) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(
    new Date(value),
  );
}

/** "8 Dec 2026, 00:48". */
export function formatOrderDateTime(value: string) {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}
