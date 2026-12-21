'use client';

import Link from 'next/link';
import { cn } from '@za/shared';
import { useStoreContact } from '@/features/cms/store-contact-context';
import {
  orderQuestionMessage,
  WhatsAppChatLink,
} from '@/components/whatsapp-chat-link';

/**
 * "Questions about this order?" — with the store's WhatsApp, a button that
 * opens a chat with the order number already in the message; without it,
 * the contact page, asking to mention the order number.
 */
export function OrderHelp({
  orderNumber,
  className,
}: {
  orderNumber: string;
  className?: string;
}) {
  const { whatsapp } = useStoreContact();

  if (!whatsapp) {
    return (
      <p
        className={cn(
          'text-brand-mauve text-sm dark:text-neutral-400',
          className,
        )}
      >
        Questions about this order?{' '}
        <Link
          href="/contact"
          className="text-brand-plum font-medium hover:underline dark:text-pink-300"
        >
          Contact us
        </Link>{' '}
        and mention order #{orderNumber}.
      </p>
    );
  }

  return (
    <section
      aria-label="Questions about this order"
      className={cn(
        'rounded-brand-lg border-brand-petal-100 bg-brand-paper border p-5 text-start sm:p-6 dark:border-neutral-800 dark:bg-neutral-900',
        className,
      )}
    >
      <p className="text-brand-ink font-semibold dark:text-neutral-50">
        Questions about this order?
      </p>
      <p className="text-brand-mauve mt-1 text-sm dark:text-neutral-400">
        Chat with us on WhatsApp: the order number is already in your message.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <WhatsAppChatLink
          phone={whatsapp}
          message={orderQuestionMessage(orderNumber)}
        >
          Chat on WhatsApp
        </WhatsAppChatLink>
        <Link
          href="/contact"
          className="text-brand-plum text-sm font-medium hover:underline dark:text-pink-300"
        >
          Other ways to reach us
        </Link>
      </div>
    </section>
  );
}
