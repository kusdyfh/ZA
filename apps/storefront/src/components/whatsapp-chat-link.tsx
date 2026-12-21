import type { ReactNode } from 'react';
import { cn, whatsappChatUrl } from '@za/shared';
import { WhatsAppIcon } from './social-icons';

/**
 * Opens a WhatsApp chat with the store, the message already typed in (the
 * customer can change it before sending). Renders nothing without a number,
 * so a store without WhatsApp shows no trace of it.
 */
export function WhatsAppChatLink({
  phone,
  message,
  children,
  className,
}: {
  /** The store's WhatsApp number; empty for none. */
  phone: string;
  message?: string;
  children: ReactNode;
  className?: string;
}) {
  const href = phone ? whatsappChatUrl(phone, message) : null;
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        // WhatsApp's own green, with dark green words that read on it.
        'rounded-brand-pill focus-visible:shadow-focus inline-flex items-center gap-2 bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-[#0B3D1F] outline-none transition-colors hover:bg-[#20BD5A]',
        className,
      )}
    >
      <WhatsAppIcon className="h-4 w-4 shrink-0" />
      {children}
      <span className="sr-only"> (opens WhatsApp)</span>
    </a>
  );
}

/** What a customer's message about an order starts with. */
export function orderQuestionMessage(orderNumber: string): string {
  return `Hello ZA Store, I have a question about my order #${orderNumber}.`;
}
