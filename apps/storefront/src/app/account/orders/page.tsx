'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import {
  Button,
  EmptyState,
  ErrorState,
  Heading,
  Skeleton,
  Text,
} from '@za/ui';
import { RequireCustomerAuth } from '@/components/require-customer-auth';
import { useCustomerOrdersQuery } from '@/features/orders/api';
import {
  ActiveOrderCard,
  PastOrderRow,
} from '@/features/orders/components/order-card';
import { orderStatusKind } from '@/features/orders/order-status';

const SECTION_HEADING =
  'text-brand-ink font-display mb-4 text-lg font-semibold dark:text-neutral-50';

function MyOrdersContent() {
  const router = useRouter();
  // Live: a status the store changes shows up here without a reload.
  const {
    data: orders,
    isLoading,
    isError,
    isRefetching,
    refetch,
  } = useCustomerOrdersQuery({ live: true });

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton
            key={index}
            className="rounded-brand-lg bg-brand-blush h-32 w-full dark:bg-neutral-800"
          />
        ))}
      </div>
    );
  }

  if (isError && !orders) {
    return (
      <ErrorState
        title="We couldn't load your orders"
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

  if (!orders || orders.length === 0) {
    return (
      <EmptyState
        title="No orders yet"
        description="When you place an order, you can follow it here from confirmation to your door."
        action={
          <Button
            onClick={() => router.push('/shop')}
            className="rounded-brand-pill bg-brand-plum text-brand-paper hover:bg-brand-berry"
          >
            Start shopping
          </Button>
        }
      />
    );
  }

  // The API lists newest first, so both groups stay newest first.
  const inProgress = orders.filter(
    (order) => orderStatusKind(order.status) === 'active',
  );
  const past = orders.filter(
    (order) => orderStatusKind(order.status) !== 'active',
  );

  return (
    <div className="flex flex-col gap-10">
      {inProgress.length > 0 && (
        <section aria-labelledby="orders-in-progress">
          <h2 id="orders-in-progress" className={SECTION_HEADING}>
            In progress
          </h2>
          <ul className="flex flex-col gap-4">
            {inProgress.map((order) => (
              <li key={order.id}>
                <ActiveOrderCard order={order} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {past.length > 0 && (
        <section aria-labelledby="past-orders">
          <h2 id="past-orders" className={SECTION_HEADING}>
            Past orders
          </h2>
          <ul className="flex flex-col gap-3">
            {past.map((order) => (
              <li key={order.id}>
                <PastOrderRow order={order} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function MyOrdersPage() {
  return (
    <RequireCustomerAuth>
      {/* Brand-token skin matching the rest of the theme-aware chrome (ADR 0029 §11). */}
      <div className="bg-brand-cream dark:bg-transparent">
        <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
          <Link
            href="/account"
            className="text-brand-plum mb-4 inline-flex items-center gap-1 text-sm font-medium hover:underline dark:text-pink-300"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            My account
          </Link>
          <Heading
            level={2}
            as="h1"
            className="text-brand-ink dark:text-neutral-50"
          >
            My orders
          </Heading>
          <Text muted className="mb-8 mt-1">
            Follow each order from confirmation to your door.
          </Text>
          <MyOrdersContent />
        </div>
      </div>
    </RequireCustomerAuth>
  );
}
