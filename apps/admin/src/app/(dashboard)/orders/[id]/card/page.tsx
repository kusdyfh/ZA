'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Printer } from 'lucide-react';
import { DEFAULT_HOMEPAGE_TEXTS } from '@za/shared';
import { Button, Callout, ErrorState, Spinner, Text } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { greetingCardMessages } from '@/features/greeting-card/messages';
import {
  StaffGreetingCard,
  useStoreCardTexts,
} from '@/features/greeting-card/staff-greeting-card';
import { useOrderQuery } from '@/features/orders/api';
import { useLocale, useMessages } from '@/lib/i18n';

/** The whole sheet is the card. */
const PAGE_CSS = '@page { size: 10cm 15cm; margin: 0; }';

/**
 * The order's greeting card, ready to print and put in the box. Everything
 * but the card is hidden when printing (the dashboard shell too).
 */
export default function OrderCardPage() {
  const { id } = useParams<{ id: string }>();
  const m = useMessages(greetingCardMessages);
  const { locale } = useLocale();
  const BackIcon = locale === 'ar' ? ArrowRight : ArrowLeft;
  const { data: order, isLoading, isError } = useOrderQuery(id);
  const texts = useStoreCardTexts();

  if (isLoading || texts.isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }
  if (isError || !order) {
    return (
      <ErrorState
        title={m.orderNotFound}
        description={m.orderNotFoundDescription}
      />
    );
  }
  const ownMessage = order.greetingCardMessage ?? null;

  return (
    <div>
      <style>{PAGE_CSS}</style>
      <div className="print:hidden">
        <PageHeader
          title={
            <>
              {m.cardFor}{' '}
              <span dir="ltr" className="inline-block">
                {order.orderNumber}
              </span>
            </>
          }
          description={m.printDescription}
          action={
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/orders/${order.id}`}
                className="focus-visible:shadow-focus inline-flex h-10 items-center justify-center gap-2 rounded-md border border-neutral-300 px-4 text-base font-medium text-neutral-900 transition-colors hover:bg-neutral-50 focus-visible:outline-none dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
              >
                <BackIcon className="h-4 w-4" aria-hidden="true" />
                {m.backToOrder}
              </Link>
              <Button
                onClick={() => window.print()}
                leadingIcon={<Printer className="h-4 w-4" aria-hidden="true" />}
              >
                {m.print}
              </Button>
            </div>
          }
        />
        {ownMessage === null && (
          <Callout className="mb-4">{m.storeWords}</Callout>
        )}
        <Text size="sm" muted className="mb-6">
          {m.printTip}
        </Text>
      </div>
      <div className="mx-auto w-[10cm] max-w-full print:m-0 print:max-w-none">
        <StaffGreetingCard
          texts={texts.data ?? DEFAULT_HOMEPAGE_TEXTS}
          ownMessage={ownMessage}
          className="shadow-lg print:rounded-none print:shadow-none"
        />
      </div>
    </div>
  );
}
