'use client';

import Link from 'next/link';
import { formatContactPhone, whatsappChatUrl } from '@za/shared';
import { Badge } from '@za/ui';
import { WhatsAppIcon } from '@/features/orders/whatsapp-customer-link';
import { MediaPreview } from '@/features/products/builder/media-preview';
import { useFormat, useMessages } from '@/lib/i18n';
import type { CustomerCart, CustomerCartItem } from './api';
import { cartMessages } from './messages';

const STOREFRONT_URL = (
  process.env.NEXT_PUBLIC_STOREFRONT_URL ?? 'http://localhost:3000'
).replace(/\/+$/, '');

/** A WhatsApp message with every piece of a big cart would be too long to read. */
const PIECES_IN_REMINDER = 6;

/** One cart: whose it is, what is in it, and a reminder ready to send. */
export function CartCard({ cart }: { cart: CustomerCart }) {
  const m = useMessages(cartMessages);
  const format = useFormat();
  const { customer, items, currencyCode } = cart;
  const name = customer
    ? `${customer.firstName} ${customer.lastName}`.trim()
    : m.guest;
  const pieces = items.reduce((sum, item) => sum + item.quantity, 0);
  const detailsOf = (item: CustomerCartItem) =>
    [item.colorName, item.sizeLabel && m.size(item.sizeLabel)].filter(Boolean);

  function reminderUrl(): string | null {
    if (!customer?.phone) return null;
    const lines = items.slice(0, PIECES_IN_REMINDER).map((item) => {
      const details = detailsOf(item).join('، ');
      return `• ${item.productName}${details && ` (${details})`}${item.quantity > 1 ? ` × ${item.quantity}` : ''}`;
    });
    const left = items.length - lines.length;
    if (left > 0) lines.push(m.andMore(left));
    return whatsappChatUrl(
      customer.phone,
      m.reminder(
        customer.firstName,
        lines.join('\n'),
        `${STOREFRONT_URL}/cart`,
      ),
    );
  }
  const chat = reminderUrl();

  return (
    <article
      aria-label={name}
      className="flex flex-col gap-4 rounded-lg border border-neutral-200 bg-white p-4 shadow-sm sm:p-5 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 className="font-semibold">
            {customer ? (
              <Link
                href={`/customers/${customer.id}`}
                className="text-pink-700 hover:underline dark:text-pink-300"
              >
                {name}
              </Link>
            ) : (
              name
            )}
          </h2>
          {customer && (
            <p className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-neutral-600 dark:text-neutral-300">
              {customer.phone ? (
                <span dir="ltr" className="whitespace-nowrap">
                  {formatContactPhone(customer.phone)}
                </span>
              ) : (
                <span>{m.noPhone}</span>
              )}
              <span dir="ltr" className="break-all">
                {customer.email}
              </span>
            </p>
          )}
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {m.lastActivity}{' '}
            <time dateTime={cart.lastActivityAt}>
              {format.dateTime(cart.lastActivityAt)}
            </time>
          </p>
        </div>
        {customer?.marketingOptIn && (
          <Badge tone="success">{m.marketingOptIn}</Badge>
        )}
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <li key={item.variantId} className="flex min-w-0 items-center gap-3">
            <div className="h-16 w-12 shrink-0 overflow-hidden rounded-md bg-neutral-100 dark:bg-neutral-800">
              {item.photoUrl && (
                <MediaPreview
                  url={item.photoUrl}
                  alt=""
                  className="object-cover"
                />
              )}
            </div>
            <div className="min-w-0 text-sm">
              <Link
                href={`/products/${item.productId}`}
                className="line-clamp-2 font-medium text-neutral-900 hover:underline dark:text-neutral-50"
              >
                {item.productName}
              </Link>
              <p className="flex flex-wrap items-center gap-x-2 text-neutral-600 dark:text-neutral-300">
                {item.colorName && (
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-full border border-neutral-300 dark:border-neutral-600"
                      style={{ backgroundColor: item.colorHex ?? undefined }}
                    />
                    {item.colorName}
                  </span>
                )}
                {item.sizeLabel && <span>{m.size(item.sizeLabel)}</span>}
              </p>
              <p className="text-neutral-600 dark:text-neutral-300">
                {/* Each keeps its own direction, so the number can't run into the price. */}
                <bdi>{format.money(item.unitPrice, currencyCode)}</bdi>
                {item.quantity > 1 && (
                  <>
                    {' '}
                    <bdi className="font-semibold text-neutral-900 dark:text-neutral-50">
                      × {format.number(item.quantity)}
                    </bdi>
                  </>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3 dark:border-neutral-800">
        <p className="text-sm text-neutral-600 dark:text-neutral-300">
          {m.pieces(pieces)}
          {' · '}
          {m.total}{' '}
          <strong className="text-neutral-900 dark:text-neutral-50">
            {format.money(cart.total, currencyCode)}
          </strong>
          {cart.discountTotal > 0 && (
            <>
              {' · '}
              {m.discount} {format.money(cart.discountTotal, currencyCode)}
            </>
          )}
        </p>
        {chat && (
          <a
            href={chat}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={m.remindOf(name)}
            className="focus-visible:shadow-focus inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-md bg-[#25D366] px-3 text-sm font-semibold text-[#0B3D1F] transition-colors hover:bg-[#20BD5A] focus-visible:outline-none"
          >
            <WhatsAppIcon />
            {m.remind}
          </a>
        )}
      </div>
    </article>
  );
}
