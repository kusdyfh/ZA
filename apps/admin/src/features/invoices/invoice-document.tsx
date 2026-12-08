'use client';

import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@za/shared';
import { mediaSrc } from '@/features/products/builder/media-preview';
import type { Order } from '@/features/orders/types';
import {
  invoiceDateTime,
  invoiceMoney,
  invoiceText,
  placeName,
  type InvoiceText,
} from './invoice-text';
import {
  DEFAULT_INVOICE_SETTINGS,
  HEX_COLOR_PATTERN,
  LOGO_URL_PATTERN,
  type InvoiceCopyKind,
  type InvoicePaperSize,
  type InvoiceSettings,
} from './types';

/** The parts of an order an invoice prints. */
export type InvoiceOrder = Pick<
  Order,
  | 'orderNumber'
  | 'createdAt'
  | 'customerNameSnapshot'
  | 'customerEmailSnapshot'
  | 'customerPhoneSnapshot'
  | 'shippingFullName'
  | 'shippingPhone'
  | 'shippingLine1'
  | 'shippingLine2'
  | 'shippingCity'
  | 'shippingGovernorate'
  | 'shippingCountry'
  | 'subtotal'
  | 'discountTotal'
  | 'shippingFee'
  | 'taxTotal'
  | 'total'
  | 'currencyCode'
  | 'paymentMethod'
  | 'paymentStatus'
> & {
  items: Array<
    Pick<
      Order['items'][number],
      | 'id'
      | 'productNameSnapshot'
      | 'skuSnapshot'
      | 'unitPrice'
      | 'quantity'
      | 'lineTotal'
    >
  >;
  notes: Array<Pick<Order['notes'][number], 'id' | 'body' | 'isInternal'>>;
};

export interface InvoiceDocumentProps {
  order: InvoiceOrder;
  settings: InvoiceSettings;
  /** Which copies to print, in order. */
  copies: InvoiceCopyKind[];
  /** A one-off note typed when printing; not saved. */
  extraNote?: string;
  deliveryMethod?: string | null;
  trackingNumber?: string | null;
}

/** Base text size per paper, before the font-size setting. */
const BASE_FONT_PX: Record<InvoicePaperSize, number> = {
  A4: 13,
  A5: 11,
  RECEIPT_80MM: 11.5,
};
const FONT_SCALE = { SMALL: 0.9, MEDIUM: 1, LARGE: 1.12 } as const;

/**
 * Each copy drawn as a sheet of its paper on screen. In print the margins
 * come from `@page`, and the minimum height sits just under the printable
 * height (A4 273 mm, A5 194 mm), so the signatures and footer reach the
 * bottom of the page without spilling onto a blank one.
 */
const SHEET_CLASS: Record<InvoicePaperSize, string> = {
  A4: 'w-[210mm] min-h-[297mm] p-[14mm] print:w-auto print:min-h-[268mm] print:p-0',
  A5: 'w-[148mm] min-h-[210mm] p-[9mm] print:w-auto print:min-h-[189mm] print:p-0',
  RECEIPT_80MM: 'w-[80mm] p-[4mm]',
};

/** The browser's page setup for printing on the chosen paper. */
export function invoicePageCss(paperSize: InvoicePaperSize): string {
  switch (paperSize) {
    case 'A5':
      return '@page { size: A5; margin: 8mm; }';
    case 'RECEIPT_80MM':
      // Thermal printers keep their own roll length; only the edges are set here.
      return '@page { margin: 0; }';
    default:
      return '@page { size: A4; margin: 12mm; }';
  }
}

function tint(hex: string, alpha: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}

/** Keeps codes, phone numbers and amounts in one left-to-right piece inside Arabic text. */
function Ltr({ children }: { children: ReactNode }) {
  return (
    <span dir="ltr" className="inline-block">
      {children}
    </span>
  );
}

function MetaItem({
  label,
  children,
  wide,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={cn('min-w-0', wide && 'col-span-2')}>
      <dt className="text-[0.78em] text-neutral-500">{label}</dt>
      <dd className="font-semibold text-neutral-900">{children}</dd>
    </div>
  );
}

function SignatureLine({ label }: { label: string }) {
  return (
    <div className="flex-1">
      <div className="h-[2.4em] border-b border-dashed border-neutral-400" />
      <div className="mt-1 text-[0.8em] text-neutral-500">{label}</div>
    </div>
  );
}

/**
 * The printable invoice: one sheet per copy — the store keeps one, the
 * other travels with the parcel. Always light (paper), whatever the
 * dashboard theme, and in the invoice's own language and direction.
 */
export function InvoiceDocument({
  order,
  settings,
  copies,
  extraNote,
  deliveryMethod,
  trackingNumber,
}: InvoiceDocumentProps) {
  const language = settings.language;
  const t = invoiceText[language];
  const accent = HEX_COLOR_PATTERN.test(settings.accentColor)
    ? settings.accentColor
    : DEFAULT_INVOICE_SETTINGS.accentColor;
  const isReceipt = settings.paperSize === 'RECEIPT_80MM';
  const fontSize = `${(BASE_FONT_PX[settings.paperSize] * FONT_SCALE[settings.fontScale]).toFixed(2)}px`;

  const sheetStyle: CSSProperties = {
    fontSize,
    fontFamily:
      language === 'ar'
        ? 'var(--font-arabic), var(--font-sans), ui-sans-serif, sans-serif'
        : 'var(--font-sans), ui-sans-serif, sans-serif',
  };

  return (
    <>
      {copies.map((copy) => (
        <InvoiceSheet
          key={copy}
          copy={copy}
          order={order}
          settings={settings}
          t={t}
          accent={accent}
          isReceipt={isReceipt}
          style={sheetStyle}
          extraNote={extraNote}
          deliveryMethod={deliveryMethod}
          trackingNumber={trackingNumber}
        />
      ))}
    </>
  );
}

function InvoiceSheet({
  copy,
  order,
  settings,
  t,
  accent,
  isReceipt,
  style,
  extraNote,
  deliveryMethod,
  trackingNumber,
}: {
  copy: InvoiceCopyKind;
  order: InvoiceOrder;
  settings: InvoiceSettings;
  t: InvoiceText;
  accent: string;
  isReceipt: boolean;
  style: CSSProperties;
  extraNote?: string;
  deliveryMethod?: string | null;
  trackingNumber?: string | null;
}) {
  const language = settings.language;
  const money = (value: number) =>
    invoiceMoney(language, value, order.currencyCode);
  const isStoreCopy = copy === 'store';
  const copyLabel = isStoreCopy
    ? settings.storeCopyLabel || t.storeCopy
    : settings.customerCopyLabel || t.customerCopy;
  const copyNote = isStoreCopy
    ? settings.storeCopyNote
    : settings.customerCopyNote;
  const pieces = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const customerNotes = settings.showOrderNotes
    ? order.notes.filter((note) => !note.isInternal)
    : [];
  const isPaid = order.paymentStatus === 'PAID';
  // Only while the cash is still to be collected — not once paid, refunded or failed.
  const collectOnDelivery =
    settings.showCollectBox &&
    order.paymentMethod === 'COD' &&
    (order.paymentStatus === 'PENDING' ||
      order.paymentStatus === 'AWAITING_COLLECTION');
  const contact = [settings.phone, settings.email, settings.website].filter(
    Boolean,
  );
  const address = [
    order.shippingLine1,
    order.shippingLine2,
    order.shippingCity,
    placeName(language, 'governorate', order.shippingGovernorate),
    placeName(language, 'country', order.shippingCountry),
  ]
    .filter(Boolean)
    .join(t.listSeparator);
  const showSku = settings.showSku && !isReceipt;
  // The design page previews while typing, so a half-typed address is skipped.
  const showLogo =
    settings.logoUrl !== '' && LOGO_URL_PATTERN.test(settings.logoUrl);
  const metaColumns =
    isReceipt || settings.paperSize === 'A5' ? 'grid-cols-2' : 'grid-cols-4';

  return (
    <section
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      lang={language}
      style={style}
      className={cn(
        'za-invoice-sheet mx-auto flex flex-col bg-white leading-snug text-neutral-900 shadow-lg print:shadow-none',
        SHEET_CLASS[settings.paperSize],
      )}
    >
      {/* Header: the store on one side, the document title and copy on the other. */}
      <header
        className={cn(
          'flex gap-3 border-b-[3px] pb-3',
          isReceipt
            ? 'flex-col items-center text-center'
            : 'items-start justify-between',
        )}
        style={{ borderColor: accent }}
      >
        <div
          className={cn(
            'flex gap-3',
            isReceipt ? 'flex-col items-center' : 'items-center',
          )}
        >
          {showLogo && (
            // eslint-disable-next-line @next/next/no-img-element -- an uploaded logo at an arbitrary address
            <img
              src={mediaSrc(settings.logoUrl)}
              alt=""
              className="h-[4.2em] w-auto max-w-[11em] object-contain"
              // A logo that can't be loaded is left out rather than printed as a broken image.
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
          )}
          <div className="min-w-0">
            <div
              className="text-[1.55em] font-bold leading-tight"
              style={{ color: accent }}
            >
              {settings.storeName}
            </div>
            {contact.length > 0 && (
              <div className="mt-0.5 text-[0.85em] text-neutral-600">
                {contact.map((item, index) => (
                  <span key={`${index}-${item}`}>
                    {index > 0 && ' · '}
                    <Ltr>{item}</Ltr>
                  </span>
                ))}
              </div>
            )}
            {settings.address && (
              <div className="whitespace-pre-line text-[0.85em] text-neutral-600">
                {settings.address}
              </div>
            )}
            {settings.extraInfo && (
              <div className="text-[0.85em] text-neutral-600">
                {settings.extraInfo}
              </div>
            )}
          </div>
        </div>
        <div className={cn('shrink-0', !isReceipt && 'text-end')}>
          <div className="text-[1.7em] font-bold leading-tight">
            {settings.title || t.title}
          </div>
          <div
            className="mt-1 inline-block rounded-full border-[1.5px] px-2.5 py-0.5 text-[0.82em] font-semibold"
            style={{ borderColor: accent, color: accent }}
          >
            {copyLabel}
          </div>
        </div>
      </header>

      {settings.headerNote && (
        <p className="mt-2 whitespace-pre-line text-[0.9em] text-neutral-700">
          {settings.headerNote}
        </p>
      )}

      {/* Order facts. */}
      <dl
        className={cn('mt-3 grid gap-x-4 gap-y-2 text-[0.95em]', metaColumns)}
      >
        {/* On a narrow receipt the long number and date take a whole row. */}
        <MetaItem label={t.invoiceNumber} wide={isReceipt}>
          <Ltr>{order.orderNumber}</Ltr>
        </MetaItem>
        <MetaItem label={t.date} wide={isReceipt}>
          {invoiceDateTime(language, order.createdAt)}
        </MetaItem>
        <MetaItem label={t.paymentMethod}>
          {t.paymentMethods[order.paymentMethod] ?? order.paymentMethod}
        </MetaItem>
        {settings.showPaymentStatus && (
          <MetaItem label={t.paymentStatus}>
            {t.paymentStatuses[order.paymentStatus] ?? order.paymentStatus}
          </MetaItem>
        )}
        {deliveryMethod && (
          <MetaItem label={t.deliveryMethod}>{deliveryMethod}</MetaItem>
        )}
        {trackingNumber && (
          <MetaItem label={t.trackingNumber}>
            <Ltr>{trackingNumber}</Ltr>
          </MetaItem>
        )}
        <MetaItem label={t.pieces}>{pieces}</MetaItem>
      </dl>

      {/* Who bought it and where it goes. */}
      <div
        className={cn(
          'mt-3 grid gap-3',
          isReceipt ? 'grid-cols-1' : 'grid-cols-2',
        )}
      >
        <div className="rounded-md border border-neutral-300 p-2.5">
          <div
            className="mb-1 text-[0.8em] font-bold"
            style={{ color: accent }}
          >
            {t.customer}
          </div>
          <div className="font-semibold">{order.customerNameSnapshot}</div>
          <div>
            <Ltr>{order.customerPhoneSnapshot}</Ltr>
          </div>
          {settings.showCustomerEmail && order.customerEmailSnapshot && (
            <div className="text-[0.9em] text-neutral-600">
              <Ltr>{order.customerEmailSnapshot}</Ltr>
            </div>
          )}
        </div>
        <div className="rounded-md border border-neutral-300 p-2.5">
          <div
            className="mb-1 text-[0.8em] font-bold"
            style={{ color: accent }}
          >
            {t.deliverTo}
          </div>
          <div className="font-semibold">{order.shippingFullName}</div>
          <div>
            <Ltr>{order.shippingPhone}</Ltr>
          </div>
          <div className="text-[0.95em]">{address}</div>
        </div>
      </div>

      {/* The items. */}
      {isReceipt ? (
        <ul className="mt-3 border-y border-neutral-300 py-1">
          {order.items.map((item) => (
            <li
              key={item.id}
              className="border-b border-dashed border-neutral-200 py-1.5 last:border-b-0"
            >
              <div className="font-semibold">{item.productNameSnapshot}</div>
              {settings.showSku && (
                <div className="text-[0.8em] text-neutral-500">
                  <Ltr>{item.skuSnapshot}</Ltr>
                </div>
              )}
              <div className="flex justify-between gap-2">
                {/* Read in the invoice's own direction: "2 × 12,500 د.ع." from the right in Arabic. */}
                <span>
                  {item.quantity} × {money(item.unitPrice)}
                </span>
                <span className="font-semibold">{money(item.lineTotal)}</span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <table className="mt-4 w-full border-collapse text-[0.95em]">
          <thead>
            <tr style={{ backgroundColor: tint(accent, 0.12) }}>
              <th className="w-[2.2em] px-2 py-1.5 text-start font-semibold">
                {t.number}
              </th>
              <th className="px-2 py-1.5 text-start font-semibold">{t.item}</th>
              {showSku && (
                <th className="px-2 py-1.5 text-start font-semibold">
                  {t.sku}
                </th>
              )}
              <th className="px-2 py-1.5 text-center font-semibold">
                {t.quantity}
              </th>
              <th className="px-2 py-1.5 text-end font-semibold">
                {t.unitPrice}
              </th>
              <th className="px-2 py-1.5 text-end font-semibold">
                {t.lineTotal}
              </th>
              {isStoreCopy && (
                <th className="w-[2.4em] px-1 py-1.5 text-center font-semibold">
                  {t.packed}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, index) => (
              <tr
                key={item.id}
                className="border-b border-neutral-200 align-top"
              >
                <td className="px-2 py-1.5 text-neutral-500">{index + 1}</td>
                <td className="px-2 py-1.5 font-medium">
                  {item.productNameSnapshot}
                </td>
                {showSku && (
                  <td className="px-2 py-1.5 text-[0.9em] text-neutral-600">
                    <Ltr>{item.skuSnapshot}</Ltr>
                  </td>
                )}
                <td className="px-2 py-1.5 text-center">{item.quantity}</td>
                <td className="whitespace-nowrap px-2 py-1.5 text-end">
                  {money(item.unitPrice)}
                </td>
                <td className="whitespace-nowrap px-2 py-1.5 text-end font-semibold">
                  {money(item.lineTotal)}
                </td>
                {isStoreCopy && (
                  <td className="px-1 py-1.5 text-center">
                    <span className="inline-block h-[1em] w-[1em] border border-neutral-500 align-middle" />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Totals. */}
      <div className={cn('mt-3 flex', !isReceipt && 'justify-end')}>
        <table
          className={cn(
            'border-collapse',
            isReceipt ? 'w-full' : 'w-[50%] min-w-[16em]',
          )}
        >
          <tbody>
            <tr>
              <td className="py-0.5 text-neutral-600">{t.subtotal}</td>
              <td className="py-0.5 text-end">{money(order.subtotal)}</td>
            </tr>
            {order.discountTotal > 0 && (
              <tr>
                <td className="py-0.5 text-neutral-600">{t.discount}</td>
                {/* A negative amount: Intl adds the marks that keep the minus with the number in Arabic. */}
                <td className="py-0.5 text-end">
                  {money(-order.discountTotal)}
                </td>
              </tr>
            )}
            <tr>
              <td className="py-0.5 text-neutral-600">{t.shipping}</td>
              <td className="py-0.5 text-end">{money(order.shippingFee)}</td>
            </tr>
            {order.taxTotal > 0 && (
              <tr>
                <td className="py-0.5 text-neutral-600">{t.tax}</td>
                <td className="py-0.5 text-end">{money(order.taxTotal)}</td>
              </tr>
            )}
            <tr className="border-t-2" style={{ borderColor: accent }}>
              <td className="pt-1.5 text-[1.15em] font-bold">{t.total}</td>
              <td className="pt-1.5 text-end text-[1.15em] font-bold">
                {money(order.total)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {collectOnDelivery && (
        <div
          className="mt-3 flex items-center justify-between gap-3 rounded-md border-2 px-3 py-2"
          style={{ borderColor: accent, backgroundColor: tint(accent, 0.08) }}
        >
          <span className="font-semibold">{t.amountToCollect}</span>
          <span className="whitespace-nowrap text-[1.3em] font-bold">
            {money(order.total)}
          </span>
        </div>
      )}
      {isPaid && (
        <div className="mt-3 text-end">
          <span
            className="inline-block rounded border-2 px-3 py-0.5 text-[1.1em] font-bold uppercase"
            style={{ borderColor: accent, color: accent }}
          >
            {t.paid}
          </span>
        </div>
      )}

      {/* Notes: typed for this print, from the order, and the copy's own. */}
      {(extraNote?.trim() || customerNotes.length > 0 || copyNote) && (
        <div className="mt-3 flex flex-col gap-2 text-[0.92em]">
          {extraNote?.trim() && (
            <div className="rounded-md border border-neutral-300 px-2.5 py-1.5">
              <span className="font-bold">{t.note}: </span>
              <span className="whitespace-pre-line">{extraNote.trim()}</span>
            </div>
          )}
          {customerNotes.length > 0 && (
            <div>
              <div className="font-bold">{t.orderNotes}</div>
              <ul className="list-disc ps-5">
                {customerNotes.map((note) => (
                  <li key={note.id} className="whitespace-pre-line">
                    {note.body}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {copyNote && <p className="whitespace-pre-line">{copyNote}</p>}
        </div>
      )}

      {!isStoreCopy && settings.policyText && (
        <div className="mt-3 text-[0.85em] text-neutral-700">
          <div className="font-bold">{t.policy}</div>
          <p className="whitespace-pre-line">{settings.policyText}</p>
        </div>
      )}

      {/* Pushed to the bottom of the sheet. */}
      <div className="mt-auto pt-4">
        {settings.showSignatures && (
          <div className={cn('mb-3 flex gap-6', isReceipt && 'flex-col gap-3')}>
            {isStoreCopy ? (
              <>
                <SignatureLine label={t.preparedBy} />
                <SignatureLine label={t.checkedBy} />
              </>
            ) : (
              <>
                <SignatureLine label={t.receivedBy} />
                <SignatureLine label={t.receivedOn} />
              </>
            )}
          </div>
        )}
        {settings.footerNote && (
          <p
            className="whitespace-pre-line text-center text-[0.95em] font-semibold"
            style={{ color: accent }}
          >
            {settings.footerNote}
          </p>
        )}
        <p className="mt-1 text-center text-[0.72em] text-neutral-400">
          <Ltr>{order.orderNumber}</Ltr> · {copyLabel}
        </p>
      </div>
    </section>
  );
}
