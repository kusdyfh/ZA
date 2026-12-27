'use client';

import { useParams, useRouter } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { Button, Card, CardContent, ErrorState, Heading, Text } from '@za/ui';
import { formatCurrency } from '@za/shared';
import { useOrderConfirmationQuery } from '@/features/orders/api';
import { OrderHelp } from '@/features/orders/components/order-help';

export default function OrderConfirmationPage() {
  // Read from the router: since Next 15 the `params` prop is a promise.
  const params = useParams<{ orderId: string }>();
  const router = useRouter();
  const { data: order } = useOrderConfirmationQuery(params.orderId);

  if (!order) {
    return (
      <div className="bg-brand-cream dark:bg-transparent">
        <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
          <ErrorState
            title="We couldn't find that confirmation"
            description="This page only works right after placing an order in this browser session. Your order is in My orders, where you can follow it."
            action={
              <Button
                onClick={() => router.push('/account/orders')}
                className="rounded-brand-pill bg-brand-plum text-brand-paper hover:bg-brand-berry"
              >
                Go to my orders
              </Button>
            }
            iconClassName="text-brand-dusty dark:text-neutral-500"
          />
        </div>
      </div>
    );
  }

  const money = (amount: number) =>
    formatCurrency(amount, { currency: order.currencyCode });
  return (
    // Brand-token skin matching the rest of the theme-aware chrome (ADR 0029 §11).
    <div className="bg-brand-cream dark:bg-transparent">
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <CheckCircle2
          className="text-success-500 mx-auto h-12 w-12"
          aria-hidden="true"
        />
        <Heading
          level={2}
          as="h1"
          className="text-brand-ink mt-4 dark:text-neutral-50"
        >
          Thank you for your order!
        </Heading>
        <Text muted className="mt-2">
          Order #{order.orderNumber} has been placed and will be paid via Cash
          on Delivery.
        </Text>
        <Text muted className="mt-1">
          You can follow it at every step, from preparing to delivery, in My
          orders.
        </Text>

        <Card className="rounded-brand-lg border-brand-petal-100 bg-brand-paper shadow-brand-tight mt-8 text-start dark:border-neutral-800 dark:bg-neutral-900 dark:shadow-none">
          <CardContent className="flex flex-col gap-3">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span className="text-brand-ink dark:text-neutral-300">
                  {item.productNameSnapshot} × {item.quantity}
                </span>
                <span className="text-brand-ink font-medium dark:text-neutral-50">
                  {money(item.lineTotal)}
                </span>
              </div>
            ))}
            {/* What makes the total differ from the lines above it. */}
            {order.shippingFee > 0 && (
              <div className="text-brand-ink flex justify-between text-sm dark:text-neutral-300">
                <span>Delivery</span>
                <span>{money(order.shippingFee)}</span>
              </div>
            )}
            {order.discountTotal > 0 && (
              <div className="text-brand-ink flex justify-between text-sm dark:text-neutral-300">
                <span>Discount</span>
                <span>−{money(order.discountTotal)}</span>
              </div>
            )}
            <div className="border-brand-petal-100 text-brand-ink flex justify-between border-t pt-3 font-semibold dark:border-neutral-800 dark:text-neutral-50">
              <span>Total</span>
              <span>{money(order.total)}</span>
            </div>
          </CardContent>
        </Card>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button
            variant="outline"
            onClick={() => router.push('/shop')}
            className="rounded-brand-pill border-brand-plum text-brand-plum hover:bg-brand-blush"
          >
            Continue shopping
          </Button>
          <Button
            onClick={() => router.push(`/account/orders/${order.id}`)}
            className="rounded-brand-pill bg-brand-plum text-brand-paper hover:bg-brand-berry"
          >
            Track your order
          </Button>
        </div>

        <OrderHelp orderNumber={order.orderNumber} className="mt-10" />
      </div>
    </div>
  );
}
