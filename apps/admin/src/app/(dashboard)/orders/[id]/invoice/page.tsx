'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Printer } from 'lucide-react';
import {
  Button,
  Callout,
  Card,
  Checkbox,
  ErrorState,
  Spinner,
  Text,
  Textarea,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { useInvoiceSettingsQuery } from '@/features/invoices/api';
import {
  InvoiceDocument,
  invoicePageCss,
} from '@/features/invoices/invoice-document';
import { invoiceMessages } from '@/features/invoices/messages';
import {
  DEFAULT_INVOICE_SETTINGS,
  settingsOf,
  type InvoiceCopyKind,
} from '@/features/invoices/types';
import { useOrderQuery } from '@/features/orders/api';
import {
  useShipmentsQuery,
  useShippingMethodsQuery,
} from '@/features/shipping/api';
import { labelFor, useLocale, useMessages } from '@/lib/i18n';

const COPY_ORDER: InvoiceCopyKind[] = ['store', 'customer'];

/**
 * The order's invoice, ready to print: the store keeps one copy and the
 * other goes in the parcel. Everything except the sheets is hidden when
 * printing (the dashboard shell has `print:hidden` too).
 */
export default function OrderInvoicePage() {
  const params = useParams<{ id: string }>();
  const orderId = params.id;
  const m = useMessages(invoiceMessages);
  const { locale } = useLocale();
  const BackIcon = locale === 'ar' ? ArrowRight : ArrowLeft;

  const { data: order, isLoading, isError } = useOrderQuery(orderId);
  const settingsQuery = useInvoiceSettingsQuery();
  const { data: shipments } = useShipmentsQuery();
  // Only staff who manage settings may list the methods; without it the
  // invoice simply leaves the delivery method out.
  const { data: methods } = useShippingMethodsQuery();

  const [chosenCopies, setChosenCopies] = useState<Record<
    InvoiceCopyKind,
    boolean
  > | null>(null);
  const [extraNote, setExtraNote] = useState('');

  if (isLoading || settingsQuery.isLoading) {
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

  const settings = settingsQuery.data
    ? settingsOf(settingsQuery.data)
    : DEFAULT_INVOICE_SETTINGS;
  // Start from the design's copies; if both are off there, offer both.
  const designCopies =
    settings.storeCopyEnabled || settings.customerCopyEnabled
      ? {
          store: settings.storeCopyEnabled,
          customer: settings.customerCopyEnabled,
        }
      : { store: true, customer: true };
  const copies = chosenCopies ?? designCopies;
  const selected = COPY_ORDER.filter((copy) => copies[copy]);

  const shipment = shipments?.find(
    (candidate) => candidate.orderId === order.id,
  );
  const methodId = shipment?.shippingMethodId ?? order.shippingMethodId;
  const methodName = methods?.find((method) => method.id === methodId)?.name;
  const deliveryMethod = methodName ?? shipment?.carrierName ?? null;

  function toggle(copy: InvoiceCopyKind, value: boolean) {
    setChosenCopies({ ...copies, [copy]: value });
  }

  return (
    <div>
      {/* The page setup for the chosen paper; only applies while printing. */}
      <style>{invoicePageCss(settings.paperSize)}</style>

      <div className="print:hidden">
        <PageHeader
          title={
            <>
              {m.invoiceFor}{' '}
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
                disabled={selected.length === 0}
                leadingIcon={<Printer className="h-4 w-4" aria-hidden="true" />}
              >
                {m.print}
              </Button>
            </div>
          }
        />

        {settingsQuery.isError && (
          <Callout tone="warning" className="mb-4">
            {m.settingsUnavailable}
          </Callout>
        )}

        <Card className="mb-6 grid gap-5 md:grid-cols-2">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium text-neutral-800 dark:text-neutral-200">
              {m.copiesToPrint}
            </legend>
            <Checkbox
              label={m.storeCopyOption}
              checked={copies.store}
              onChange={(event) => toggle('store', event.target.checked)}
            />
            <Checkbox
              label={m.customerCopyOption}
              checked={copies.customer}
              onChange={(event) => toggle('customer', event.target.checked)}
            />
            {selected.length === 0 && (
              <Text size="sm" className="text-danger-500">
                {m.chooseACopy}
              </Text>
            )}
            <Text size="sm" muted className="mt-2">
              {m.paperInUse(labelFor(m.paperSizes, settings.paperSize))} ·{' '}
              <Link
                href="/settings/invoice"
                className="font-medium text-pink-700 underline-offset-2 hover:underline dark:text-pink-300"
              >
                {m.editDesign}
              </Link>
            </Text>
          </fieldset>
          <div>
            <Textarea
              label={m.extraNote}
              helperText={m.extraNoteHint}
              rows={3}
              maxLength={500}
              value={extraNote}
              onChange={(event) => setExtraNote(event.target.value)}
            />
          </div>
          <Text size="sm" muted className="md:col-span-2">
            {m.printTip}
          </Text>
        </Card>
      </div>

      {/* On screen: the sheets, centred and scrollable on small screens. */}
      <div className="za-invoice-print -mx-4 overflow-x-auto bg-neutral-200/70 px-4 py-6 sm:-mx-6 sm:px-6 dark:bg-neutral-950/60 print:m-0 print:overflow-visible print:bg-transparent print:p-0">
        <div className="flex w-max min-w-full flex-col items-center gap-6 print:block print:w-auto">
          <InvoiceDocument
            order={order}
            settings={settings}
            copies={selected}
            extraNote={extraNote}
            deliveryMethod={deliveryMethod}
            trackingNumber={shipment?.trackingNumber ?? null}
          />
        </div>
      </div>
    </div>
  );
}
