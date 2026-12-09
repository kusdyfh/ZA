'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { Button, ErrorState, Heading, Spinner } from '@za/ui';
import { formatCurrency } from '@za/shared';
import { RequireCustomerAuth } from '@/components/require-customer-auth';
import { useCustomerOrderQuery } from '@/features/orders/api';
import { OrderTimeline } from '@/features/orders/components/order-progress';
import {
  ORDER_STATUS_COPY,
  countPieces,
  describeDeliveryEstimate,
  describePayment,
  formatOrderDateTime,
  orderStatusKind,
} from '@/features/orders/order-status';
import type { Order } from '@/features/orders/types';
import {
  useShippingMethodsQuery,
  useTrackShipmentQuery,
} from '@/features/shipping/api';
import type { Shipment, ShipmentStatus } from '@/features/shipping/types';

const CARD =
  'rounded-brand-lg border-brand-petal-100 bg-brand-paper border p-5 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900';
const CARD_HEADING =
  'text-brand-ink font-display mb-4 text-lg font-semibold dark:text-neutral-50';

const SHIPMENT_STATUS_LABEL: Record<ShipmentStatus, string> = {
  PENDING: 'Waiting for the courier',
  LABEL_CREATED: 'Ready for the courier',
  IN_TRANSIT: 'In transit',
  DELIVERED: 'Delivered',
  FAILED: 'Delivery attempt failed',
  RETURNED: 'Returned to us',
};

/**
 * Every order gets a shipment at checkout, still empty — show it once
 * there's courier news (a carrier, a tracking number, a status of its own).
 */
function hasCourierNews(shipment: Shipment) {
  return Boolean(
    shipment.carrierName ||
    shipment.trackingNumber ||
    shipment.status !== 'PENDING',
  );
}

function ShipmentSection({ shipment }: { shipment: Shipment }) {
  return (
    <section aria-labelledby="shipment-heading" className={CARD}>
      <h2 id="shipment-heading" className={CARD_HEADING}>
        Courier
      </h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-brand-mauve dark:text-neutral-400">Status</dt>
        <dd className="text-brand-ink font-medium dark:text-neutral-50">
          {SHIPMENT_STATUS_LABEL[shipment.status]}
        </dd>
        {shipment.carrierName && (
          <>
            <dt className="text-brand-mauve dark:text-neutral-400">Courier</dt>
            <dd className="text-brand-ink dark:text-neutral-50">
              {shipment.carrierName}
            </dd>
          </>
        )}
        {shipment.trackingNumber && (
          <>
            <dt className="text-brand-mauve dark:text-neutral-400">
              Tracking number
            </dt>
            <dd className="text-brand-ink break-all dark:text-neutral-50">
              {shipment.trackingUrl ? (
                <a
                  href={shipment.trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-brand-plum font-medium hover:underline dark:text-pink-300"
                >
                  {shipment.trackingNumber}
                </a>
              ) : (
                shipment.trackingNumber
              )}
            </dd>
          </>
        )}
      </dl>
      {shipment.trackingEvents.length > 0 && (
        <ol className="border-brand-petal-100 mt-5 flex flex-col gap-3 border-s-2 ps-4 dark:border-neutral-800">
          {shipment.trackingEvents.map((event) => (
            <li key={event.id} className="text-sm">
              <p className="text-brand-ink font-medium dark:text-neutral-50">
                {SHIPMENT_STATUS_LABEL[event.status]}
                {event.location && (
                  <span className="text-brand-mauve font-normal dark:text-neutral-400">
                    {' '}
                    · {event.location}
                  </span>
                )}
              </p>
              <p className="text-brand-mauve text-xs dark:text-neutral-400">
                <time dateTime={event.createdAt}>
                  {formatOrderDateTime(event.createdAt)}
                </time>
              </p>
              {event.note && (
                <p className="text-brand-ink mt-1 dark:text-neutral-300">
                  {event.note}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function SummaryRow({
  label,
  children,
  strong = false,
}: {
  label: string;
  children: ReactNode;
  strong?: boolean;
}) {
  return (
    <div
      className={
        strong
          ? 'text-brand-ink flex justify-between font-semibold dark:text-neutral-50'
          : 'text-brand-mauve flex justify-between text-sm dark:text-neutral-400'
      }
    >
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function ItemsSection({ order }: { order: Order }) {
  const money = (amount: number) =>
    formatCurrency(amount, { currency: order.currencyCode });
  const pieces = countPieces(order.items);

  return (
    <section aria-labelledby="items-heading" className={CARD}>
      <h2 id="items-heading" className={CARD_HEADING}>
        Items ({pieces})
      </h2>
      <ul className="flex flex-col gap-3">
        {order.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-4 text-sm">
            <div className="min-w-0">
              <p className="text-brand-ink font-medium dark:text-neutral-50">
                {item.productNameSnapshot}
              </p>
              <p className="text-brand-mauve text-xs dark:text-neutral-400">
                {item.quantity} × {money(item.unitPrice)}
              </p>
            </div>
            <span className="text-brand-ink shrink-0 font-medium dark:text-neutral-50">
              {money(item.lineTotal)}
            </span>
          </li>
        ))}
      </ul>
      <dl className="border-brand-petal-100 mt-4 flex flex-col gap-1.5 border-t pt-4 dark:border-neutral-800">
        <SummaryRow label="Subtotal">{money(order.subtotal)}</SummaryRow>
        <SummaryRow label="Delivery">
          {order.shippingFee > 0 ? money(order.shippingFee) : 'Free'}
        </SummaryRow>
        {order.discountTotal > 0 && (
          <SummaryRow label="Discount">
            −{money(order.discountTotal)}
          </SummaryRow>
        )}
        {order.taxTotal > 0 && (
          <SummaryRow label="Tax">{money(order.taxTotal)}</SummaryRow>
        )}
        <div className="pt-1.5">
          <SummaryRow label="Total" strong>
            {money(order.total)}
          </SummaryRow>
        </div>
      </dl>
    </section>
  );
}

function OrderDetailContent({ orderId }: { orderId: string }) {
  // Live: a status the store changes shows up here without a reload.
  const {
    data: order,
    isLoading,
    isError,
    isRefetching,
    refetch,
  } = useCustomerOrderQuery(orderId, { live: true });
  const { data: shipment } = useTrackShipmentQuery(
    order?.orderNumber ?? '',
    order?.customerEmailSnapshot ?? '',
    Boolean(order),
  );
  const { data: shippingMethods } = useShippingMethodsQuery();

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    );
  }

  if (isError && !order) {
    return (
      <ErrorState
        title="We couldn't load this order"
        description="Check your connection and try again."
        action={
          <Button
            onClick={() => refetch()}
            isLoading={isRefetching}
            className="rounded-brand-pill bg-brand-plum text-brand-paper hover:bg-brand-berry"
          >
            Try again
          </Button>
        }
      />
    );
  }

  if (!order) {
    return (
      <ErrorState
        title="Order not found"
        description="This order doesn't belong to your account, or the link is wrong."
      />
    );
  }

  const status = ORDER_STATUS_COPY[order.status];
  const isActive = orderStatusKind(order.status) === 'active';
  const shippingMethod = shippingMethods?.find(
    (method) => method.id === order.shippingMethodId,
  );
  // Internal staff notes are never meant for the customer — the API
  // returns the same `OrderResponseDto` shape it gives staff, so this
  // is a deliberate display filter, not new business logic (ADR 0022).
  const customerVisibleNotes = order.notes.filter((note) => !note.isInternal);

  return (
    <div className="flex flex-col gap-6">
      <div>
        {/* On a phone the number gets its own line, so it never splits at a hyphen. */}
        <Heading
          level={2}
          as="h1"
          className="text-brand-ink text-2xl sm:text-4xl dark:text-neutral-50"
        >
          Order <span className="block sm:inline">#{order.orderNumber}</span>
        </Heading>
        <p className="text-brand-mauve text-sm dark:text-neutral-400">
          Placed {formatOrderDateTime(order.createdAt)}
        </p>
      </div>

      <section
        aria-labelledby="status-heading"
        className={`${CARD} shadow-brand-tight dark:shadow-none`}
      >
        <p className="text-brand-mauve text-xs font-medium uppercase tracking-wide dark:text-neutral-400">
          Order status
        </p>
        <h2
          id="status-heading"
          className="text-brand-ink font-display text-2xl font-semibold dark:text-neutral-50"
        >
          {status.label}
        </h2>
        <p className="text-brand-ink mt-1 text-sm dark:text-neutral-300">
          {status.description}
        </p>
        {isActive && shippingMethod && (
          <p className="text-brand-mauve mt-1 text-sm dark:text-neutral-400">
            {describeDeliveryEstimate(shippingMethod)}
          </p>
        )}
        <OrderTimeline order={order} className="mt-6" />
        {isActive && (
          <p className="text-brand-mauve mt-6 text-xs dark:text-neutral-400">
            This page updates by itself as your order moves along.
          </p>
        )}
      </section>

      {shipment && hasCourierNews(shipment) && (
        <ShipmentSection shipment={shipment} />
      )}

      {customerVisibleNotes.length > 0 && (
        <section aria-labelledby="notes-heading" className={CARD}>
          <h2 id="notes-heading" className={CARD_HEADING}>
            Messages from us
          </h2>
          <ul className="flex flex-col gap-3">
            {customerVisibleNotes.map((note) => (
              <li
                key={note.id}
                className="rounded-brand-sm bg-brand-blush text-brand-ink p-3 text-sm dark:bg-neutral-800 dark:text-neutral-300"
              >
                <p>{note.body}</p>
                <p className="text-brand-mauve mt-1 text-xs dark:text-neutral-400">
                  <time dateTime={note.createdAt}>
                    {formatOrderDateTime(note.createdAt)}
                  </time>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ItemsSection order={order} />

      <div className="grid gap-6 sm:grid-cols-2">
        <section aria-labelledby="address-heading" className={CARD}>
          <h2 id="address-heading" className={CARD_HEADING}>
            Delivery address
          </h2>
          <address className="text-brand-ink text-sm not-italic leading-relaxed dark:text-neutral-300">
            <span className="font-medium">{order.shippingFullName}</span>
            <br />
            {order.shippingLine1}
            {order.shippingLine2 && (
              <>
                <br />
                {order.shippingLine2}
              </>
            )}
            <br />
            {order.shippingCity}, {order.shippingGovernorate}
            <br />
            {order.shippingCountry}
            <br />
            <span dir="ltr">{order.shippingPhone}</span>
          </address>
        </section>
        <section aria-labelledby="payment-heading" className={CARD}>
          <h2 id="payment-heading" className={CARD_HEADING}>
            Payment
          </h2>
          <p className="text-brand-ink text-sm dark:text-neutral-300">
            {describePayment(order)}
          </p>
        </section>
      </div>

      <p className="text-brand-mauve text-sm dark:text-neutral-400">
        Questions about this order?{' '}
        <Link
          href="/contact"
          className="text-brand-plum font-medium hover:underline dark:text-pink-300"
        >
          Contact us
        </Link>{' '}
        and mention order #{order.orderNumber}.
      </p>
    </div>
  );
}

export default function OrderDetailPage() {
  // Read from the router: since Next 15 the `params` prop is a promise.
  const params = useParams<{ id: string }>();

  return (
    <RequireCustomerAuth>
      {/* Brand-token skin matching the rest of the theme-aware chrome (ADR 0029 §11). */}
      <div className="bg-brand-cream dark:bg-transparent">
        <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
          <Link
            href="/account/orders"
            className="text-brand-plum mb-4 inline-flex items-center gap-1 text-sm font-medium hover:underline dark:text-pink-300"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            My orders
          </Link>
          <OrderDetailContent orderId={params.id} />
        </div>
      </div>
    </RequireCustomerAuth>
  );
}
