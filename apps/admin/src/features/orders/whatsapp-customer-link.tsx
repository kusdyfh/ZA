'use client';

import { whatsappChatUrl } from '@za/shared';
import { useMessages } from '@/lib/i18n';
import { orderMessages } from './messages';

/** WhatsApp's speech bubble with a phone in it, drawn as a line icon. */
export function WhatsAppIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0"
      aria-hidden="true"
    >
      <path d="M3.5 20.5l1.4-4.1a8.5 8.5 0 1 1 3.2 2.9z" />
      <path
        transform="translate(7.2 7.2) scale(0.4)"
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
      />
    </svg>
  );
}

/**
 * Opens a WhatsApp chat with the customer (or the order's recipient), a
 * greeting naming the order already typed in, in the dashboard's language;
 * staff can change it before sending. Nothing when the number can't be read.
 */
export function WhatsAppCustomerLink({
  phone,
  name,
  orderNumber,
  label,
}: {
  phone: string;
  name: string;
  orderNumber: string;
  /** Who the chat is with, for screen readers ("WhatsApp the customer"). */
  label: string;
}) {
  const m = useMessages(orderMessages);
  const firstName = name.trim().split(/\s+/)[0] ?? '';
  const url = whatsappChatUrl(
    phone,
    m.whatsappGreeting(firstName, orderNumber),
  );
  if (!url) return null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      // The cards are narrow: the button just says WhatsApp, its name says who with.
      aria-label={`${label} ${m.opensWhatsApp}`}
      className="focus-visible:shadow-focus inline-flex h-8 items-center gap-2 whitespace-nowrap rounded-md bg-[#25D366] px-3 text-sm font-semibold text-[#0B3D1F] transition-colors hover:bg-[#20BD5A] focus-visible:outline-none"
    >
      <WhatsAppIcon />
      {m.whatsapp}
    </a>
  );
}
