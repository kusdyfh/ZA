'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { DEFAULT_HOMEPAGE_TEXTS, normalizeContactPhone } from '@za/shared';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  DataTable,
  Dialog,
  ErrorState,
  Input,
  Select,
  Spinner,
  Text,
  Textarea,
  useToast,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { greetingCardMessages } from '@/features/greeting-card/messages';
import {
  StaffGreetingCard,
  useStoreCardTexts,
} from '@/features/greeting-card/staff-greeting-card';
import { invoiceMessages } from '@/features/invoices/messages';
import { orderMessages } from '@/features/orders/messages';
import { WhatsAppCustomerLink } from '@/features/orders/whatsapp-customer-link';
import {
  commonMessages,
  labelFor,
  useApiErrorMessage,
  useFormat,
  useMessages,
} from '@/lib/i18n';
import {
  useAddOrderNoteMutation,
  useAdvanceOrderStatusMutation,
  useCancelOrderMutation,
  useOrderQuery,
} from '@/features/orders/api';
import {
  ORDER_STATUSES,
  type OrderItem,
  type OrderNote,
  type OrderStatus,
  type OrderStatusHistoryEntry,
} from '@/features/orders/types';
import {
  useIssueRefundMutation,
  useOrderPaymentSummaryQuery,
  useVerifyManualPaymentMutation,
} from '@/features/payments/api';
import type {
  PaymentStatusHistoryEntry,
  PaymentTransaction,
  Refund,
} from '@/features/payments/types';
import { useShipmentsQuery } from '@/features/shipping/api';
import type { ShipmentStatus } from '@/features/shipping/types';

const STATUS_TONE: Record<
  OrderStatus,
  'neutral' | 'info' | 'warning' | 'success' | 'danger'
> = {
  PENDING: 'neutral',
  CONFIRMED: 'info',
  PREPARING: 'info',
  PACKED: 'info',
  SHIPPED: 'warning',
  DELIVERED: 'success',
  CANCELLED: 'danger',
  RETURNED: 'danger',
};

const SHIPMENT_STATUS_TONE: Record<
  ShipmentStatus,
  'neutral' | 'warning' | 'success' | 'danger'
> = {
  PENDING: 'neutral',
  LABEL_CREATED: 'neutral',
  IN_TRANSIT: 'warning',
  DELIVERED: 'success',
  FAILED: 'danger',
  RETURNED: 'danger',
};

const ADVANCE_TARGETS: OrderStatus[] = [
  'CONFIRMED',
  'PREPARING',
  'PACKED',
  'SHIPPED',
  'DELIVERED',
  'RETURNED',
];

const advanceSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().optional(),
});

/** Whether two phone numbers, written any usual way, are the same number. */
function samePhone(a: string, b: string): boolean {
  const first = normalizeContactPhone(a);
  return first === null
    ? a.trim() === b.trim()
    : first === normalizeContactPhone(b);
}

function buildSchemas(m: (typeof orderMessages)['en']) {
  return {
    cancelSchema: z.object({
      reason: z.string().min(1, m.reasonRequired),
    }),
    noteSchema: z.object({
      body: z.string().min(1, m.noteEmpty),
      isInternal: z.boolean().optional(),
    }),
    refundSchema: z.object({
      amount: z.coerce.number().positive(m.amountPositive),
      reason: z.string().min(1, m.reasonRequired),
    }),
  };
}

type Schemas = ReturnType<typeof buildSchemas>;

/** What the customer wrote for the card in her box: whoever packs the order prints it. */
function OwnCard({ orderId, message }: { orderId: string; message: string }) {
  const m = useMessages(greetingCardMessages);
  const { data: texts } = useStoreCardTexts();
  return (
    <Card className="mb-6 flex items-center gap-5">
      <StaffGreetingCard
        texts={texts ?? DEFAULT_HOMEPAGE_TEXTS}
        ownMessage={message}
        className="max-w-24 shrink-0 shadow-md"
      />
      <div className="min-w-0">
        <Text size="sm" muted>
          {m.title}
        </Text>
        <Text size="sm">{m.ownWords}</Text>
        <p
          dir="auto"
          className="my-2 whitespace-pre-line break-words text-lg font-medium text-neutral-900 dark:text-neutral-50"
        >
          {message}
        </p>
        <Link
          href={`/orders/${orderId}/card`}
          className="focus-visible:shadow-focus inline-flex h-10 items-center justify-center gap-2 rounded-md border border-neutral-300 px-4 text-base font-medium text-neutral-900 transition-colors hover:bg-neutral-50 focus-visible:outline-none dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          {m.printCard}
        </Link>
      </div>
    </Card>
  );
}

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const orderId = params.id;
  const { data: order, isLoading, isError } = useOrderQuery(orderId);
  const { showToast } = useToast();
  const m = useMessages(orderMessages);
  const common = useMessages(commonMessages);
  const invoice = useMessages(invoiceMessages);
  const format = useFormat();
  const describeError = useApiErrorMessage();
  const { cancelSchema, noteSchema, refundSchema } = useMemo(
    () => buildSchemas(m),
    [m],
  );

  const [isAdvanceOpen, setIsAdvanceOpen] = useState(false);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [isRefundOpen, setIsRefundOpen] = useState(false);

  const advanceMutation = useAdvanceOrderStatusMutation();
  const cancelMutation = useCancelOrderMutation();
  const noteMutation = useAddOrderNoteMutation();
  const { data: paymentSummary } = useOrderPaymentSummaryQuery(orderId);
  const { data: shipments } = useShipmentsQuery();
  const verifyManualPaymentMutation = useVerifyManualPaymentMutation();
  const issueRefundMutation = useIssueRefundMutation();

  const advanceForm = useForm<z.infer<typeof advanceSchema>>({
    resolver: zodResolver(advanceSchema),
  });
  const cancelForm = useForm<z.infer<Schemas['cancelSchema']>>({
    resolver: zodResolver(cancelSchema),
  });
  const noteForm = useForm<z.infer<Schemas['noteSchema']>>({
    resolver: zodResolver(noteSchema),
  });
  const refundForm = useForm<z.infer<Schemas['refundSchema']>>({
    resolver: zodResolver(refundSchema),
  });

  const onAdvance = advanceForm.handleSubmit(async (values) => {
    try {
      await advanceMutation.mutateAsync({ id: orderId, ...values });
      showToast({ tone: 'success', title: m.statusUpdated });
      setIsAdvanceOpen(false);
      advanceForm.reset();
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotUpdateStatus,
        description: describeError(error),
      });
    }
  });

  const onCancel = cancelForm.handleSubmit(async (values) => {
    try {
      await cancelMutation.mutateAsync({ id: orderId, ...values });
      showToast({ tone: 'success', title: m.orderCancelled });
      setIsCancelOpen(false);
      cancelForm.reset();
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotCancel,
        description: describeError(error),
      });
    }
  });

  const onAddNote = noteForm.handleSubmit(async (values) => {
    try {
      await noteMutation.mutateAsync({ id: orderId, ...values });
      showToast({ tone: 'success', title: m.noteAdded });
      setIsNoteOpen(false);
      noteForm.reset();
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotAddNote,
        description: describeError(error),
      });
    }
  });

  async function handleVerifyManualPayment() {
    try {
      await verifyManualPaymentMutation.mutateAsync(orderId);
      showToast({ tone: 'success', title: m.paymentVerified });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotVerifyPayment,
        description: describeError(error),
      });
    }
  }

  const onIssueRefund = refundForm.handleSubmit(async (values) => {
    try {
      await issueRefundMutation.mutateAsync({ orderId, ...values });
      showToast({ tone: 'success', title: m.refundIssued });
      setIsRefundOpen(false);
      refundForm.reset();
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotIssueRefund,
        description: describeError(error),
      });
    }
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <ErrorState title={m.notFound} description={m.notFoundDescription} />
    );
  }

  const canCancel = !['DELIVERED', 'CANCELLED', 'RETURNED', 'SHIPPED'].includes(
    order.status,
  );
  const canVerifyManualPayment =
    order.paymentMethod === 'COD' &&
    order.paymentStatus === 'AWAITING_COLLECTION';
  const shipment = shipments?.find(
    (candidate) => candidate.orderId === order.id,
  );

  return (
    <div>
      <PageHeader
        title={
          <>
            {m.orderTitle}{' '}
            {/* One unit, so the number never splits across lines or reorders next to Arabic. */}
            <span dir="ltr" className="inline-block">
              {order.orderNumber}
            </span>
          </>
        }
        description={m.placedAt(format.dateTime(order.createdAt))}
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/orders/${order.id}/invoice`}
              className="focus-visible:shadow-focus inline-flex h-10 items-center justify-center gap-2 rounded-md border border-neutral-300 px-4 text-base font-medium text-neutral-900 transition-colors hover:bg-neutral-50 focus-visible:outline-none dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              {invoice.printInvoice}
            </Link>
            <Button variant="outline" onClick={() => setIsNoteOpen(true)}>
              {m.addNote}
            </Button>
            {canVerifyManualPayment && (
              <Button
                variant="outline"
                isLoading={verifyManualPaymentMutation.isPending}
                onClick={handleVerifyManualPayment}
              >
                {m.verifyManualPayment}
              </Button>
            )}
            <Button variant="outline" onClick={() => setIsRefundOpen(true)}>
              {m.issueRefund}
            </Button>
            {canCancel && (
              <Button
                variant="destructive"
                onClick={() => setIsCancelOpen(true)}
              >
                {m.cancelOrder}
              </Button>
            )}
            <Button onClick={() => setIsAdvanceOpen(true)}>
              {m.advanceStatus}
            </Button>
          </div>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-4">
        <Card>
          <Text size="sm" muted>
            {common.fields.status}
          </Text>
          <div className="mt-1 flex flex-wrap gap-2">
            <Badge tone={STATUS_TONE[order.status]}>
              {labelFor(common.orderStatus, order.status)}
            </Badge>
            <Badge tone="neutral">
              {labelFor(common.paymentMethod, order.paymentMethod)} ·{' '}
              {labelFor(common.paymentStatus, order.paymentStatus)}
            </Badge>
          </div>
          {order.cancelReason && (
            <Text size="sm" className="text-danger-500 mt-2">
              {m.reasonLabel(order.cancelReason)}
            </Text>
          )}
        </Card>
        <Card>
          <Text size="sm" muted>
            {common.fields.customer}
          </Text>
          <p className="font-medium text-neutral-900 dark:text-neutral-50">
            {order.customerNameSnapshot}
          </p>
          <Text size="sm" muted>
            {order.customerEmailSnapshot ? (
              <span dir="ltr">{order.customerEmailSnapshot}</span>
            ) : (
              m.noEmail
            )}{' '}
            ·{' '}
            <span dir="ltr" className="inline-block">
              {order.customerPhoneSnapshot}
            </span>
          </Text>
          <div className="mt-3">
            <WhatsAppCustomerLink
              phone={order.customerPhoneSnapshot}
              name={order.customerNameSnapshot}
              orderNumber={order.orderNumber}
              label={m.whatsappCustomer}
            />
          </div>
        </Card>
        <Card>
          <Text size="sm" muted>
            {m.shipment}
          </Text>
          {shipment ? (
            <>
              <div className="mt-1">
                <Badge tone={SHIPMENT_STATUS_TONE[shipment.status]}>
                  {labelFor(common.shipmentStatus, shipment.status)}
                </Badge>
              </div>
              <Link
                href={`/shipping/shipments/${shipment.id}`}
                className="mt-1 inline-block text-sm text-pink-600 hover:underline dark:text-pink-400"
              >
                {m.viewShipment}
              </Link>
            </>
          ) : (
            <Text size="sm" muted className="mt-1">
              {m.notYetAvailable}
            </Text>
          )}
        </Card>
        <Card>
          <Text size="sm" muted>
            {m.shippingTo}
          </Text>
          <p className="text-neutral-900 dark:text-neutral-50">
            {[
              order.shippingFullName,
              order.shippingLine1,
              order.shippingLine2,
              order.shippingCity,
              labelFor(common.governorate, order.shippingGovernorate),
              labelFor(common.country, order.shippingCountry),
            ]
              .filter(Boolean)
              .join(common.listSeparator)}
          </p>
          {/* Someone else receiving the order gets their own chat. */}
          {order.shippingPhone.trim() !== '' &&
            !samePhone(order.shippingPhone, order.customerPhoneSnapshot) && (
              <div className="mt-2 flex flex-col items-start gap-2">
                <Text size="sm" muted>
                  <span dir="ltr" className="inline-block">
                    {order.shippingPhone}
                  </span>
                </Text>
                <WhatsAppCustomerLink
                  phone={order.shippingPhone}
                  name={order.shippingFullName}
                  orderNumber={order.orderNumber}
                  label={m.whatsappRecipient}
                />
              </div>
            )}
        </Card>
      </div>

      {order.greetingCardMessage && (
        <OwnCard orderId={order.id} message={order.greetingCardMessage} />
      )}

      <Text size="sm" className="mb-2 font-medium">
        {m.items}
      </Text>
      <DataTable
        columns={[
          {
            key: 'productNameSnapshot',
            header: m.product,
            render: (row: OrderItem) => row.productNameSnapshot,
          },
          {
            key: 'skuSnapshot',
            header: m.sku,
            render: (row: OrderItem) => row.skuSnapshot,
          },
          {
            key: 'quantity',
            header: m.qty,
            align: 'right',
            render: (row: OrderItem) => row.quantity,
          },
          {
            key: 'unitPrice',
            header: m.unitPrice,
            align: 'right',
            render: (row: OrderItem) =>
              format.money(row.unitPrice, order.currencyCode),
          },
          {
            key: 'lineTotal',
            header: m.lineTotal,
            align: 'right',
            render: (row: OrderItem) =>
              format.money(row.lineTotal, order.currencyCode),
          },
        ]}
        rows={order.items}
        rowKey={(row) => row.id}
      />

      <div className="mt-3 flex justify-end">
        <div className="w-full max-w-xs space-y-1 text-sm">
          <div className="flex justify-between">
            <Text size="sm" muted>
              {m.subtotal}
            </Text>
            <Text size="sm">
              {format.money(order.subtotal, order.currencyCode)}
            </Text>
          </div>
          <div className="flex justify-between">
            <Text size="sm" muted>
              {m.discount}
            </Text>
            <Text size="sm">
              -{format.money(order.discountTotal, order.currencyCode)}
            </Text>
          </div>
          <div className="flex justify-between">
            <Text size="sm" muted>
              {m.shipping}
            </Text>
            <Text size="sm">
              {format.money(order.shippingFee, order.currencyCode)}
            </Text>
          </div>
          <div className="flex justify-between">
            <Text size="sm" muted>
              {m.tax}
            </Text>
            <Text size="sm">
              {format.money(order.taxTotal, order.currencyCode)}
            </Text>
          </div>
          <div className="flex justify-between border-t border-neutral-200 pt-1 font-semibold dark:border-neutral-800">
            <Text>{common.fields.total}</Text>
            <Text>{format.money(order.total, order.currencyCode)}</Text>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div>
          <Text size="sm" className="mb-2 font-medium">
            {m.statusHistory}
          </Text>
          <DataTable
            columns={[
              {
                key: 'status',
                header: common.fields.status,
                render: (row: OrderStatusHistoryEntry) => (
                  <Badge tone={STATUS_TONE[row.status]}>
                    {labelFor(common.orderStatus, row.status)}
                  </Badge>
                ),
              },
              {
                key: 'note',
                header: common.fields.note,
                render: (row: OrderStatusHistoryEntry) => row.note ?? '—',
              },
              {
                key: 'createdAt',
                header: m.when,
                render: (row: OrderStatusHistoryEntry) =>
                  format.dateTime(row.createdAt),
              },
            ]}
            rows={order.statusHistory}
            rowKey={(row) => row.id}
            emptyTitle={m.noHistory}
          />
        </div>
        <div>
          <Text size="sm" className="mb-2 font-medium">
            {m.notes}
          </Text>
          <DataTable
            columns={[
              {
                key: 'body',
                header: common.fields.note,
                render: (row: OrderNote) => row.body,
              },
              {
                key: 'isInternal',
                header: m.visibility,
                render: (row: OrderNote) =>
                  row.isInternal ? (
                    <Badge tone="neutral">{m.internal}</Badge>
                  ) : (
                    <Badge tone="info">{m.customerVisible}</Badge>
                  ),
              },
              {
                key: 'createdAt',
                header: m.when,
                render: (row: OrderNote) => format.dateTime(row.createdAt),
              },
            ]}
            rows={order.notes}
            rowKey={(row) => row.id}
            emptyTitle={m.noNotes}
          />
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div>
          <Text size="sm" className="mb-2 font-medium">
            {m.paymentTransactions}
          </Text>
          <DataTable
            columns={[
              {
                key: 'type',
                header: m.type,
                render: (row: PaymentTransaction) =>
                  labelFor(m.transactionType, row.type),
              },
              {
                key: 'provider',
                header: m.provider,
                render: (row: PaymentTransaction) =>
                  labelFor(m.provider_, row.provider),
              },
              {
                key: 'status',
                header: common.fields.status,
                render: (row: PaymentTransaction) => (
                  <Badge tone="neutral">
                    {labelFor(m.transactionStatus, row.status)}
                  </Badge>
                ),
              },
              {
                key: 'amount',
                header: m.amount,
                align: 'right',
                render: (row: PaymentTransaction) =>
                  format.money(row.amount, row.currencyCode),
              },
              {
                key: 'createdAt',
                header: m.when,
                render: (row: PaymentTransaction) =>
                  format.dateTime(row.createdAt),
              },
            ]}
            rows={paymentSummary?.transactions ?? []}
            rowKey={(row) => row.id}
            emptyTitle={m.noTransactions}
          />
        </div>
        <div>
          <Text size="sm" className="mb-2 font-medium">
            {m.paymentStatusHistory}
          </Text>
          <DataTable
            columns={[
              {
                key: 'status',
                header: common.fields.status,
                render: (row: PaymentStatusHistoryEntry) => (
                  <Badge tone="neutral">
                    {labelFor(common.paymentStatus, row.status)}
                  </Badge>
                ),
              },
              {
                key: 'note',
                header: common.fields.note,
                render: (row: PaymentStatusHistoryEntry) => row.note ?? '—',
              },
              {
                key: 'createdAt',
                header: m.when,
                render: (row: PaymentStatusHistoryEntry) =>
                  format.dateTime(row.createdAt),
              },
            ]}
            rows={paymentSummary?.statusHistory ?? []}
            rowKey={(row) => row.id}
            emptyTitle={m.noPaymentHistory}
          />
        </div>
      </div>

      <div className="mt-8">
        <Text size="sm" className="mb-2 font-medium">
          {m.refunds}
        </Text>
        <DataTable
          columns={[
            {
              key: 'amount',
              header: m.amount,
              align: 'right',
              render: (row: Refund) =>
                format.money(row.amount, order.currencyCode),
            },
            {
              key: 'reason',
              header: common.fields.reason,
              render: (row: Refund) => row.reason,
            },
            {
              key: 'status',
              header: common.fields.status,
              render: (row: Refund) => (
                <Badge tone="neutral">
                  {labelFor(m.refundStatus, row.status)}
                </Badge>
              ),
            },
            {
              key: 'method',
              header: m.method,
              render: (row: Refund) => labelFor(m.refundMethod, row.method),
            },
            {
              key: 'createdAt',
              header: m.when,
              render: (row: Refund) => format.dateTime(row.createdAt),
            },
          ]}
          rows={paymentSummary?.refunds ?? []}
          rowKey={(row) => row.id}
          emptyTitle={m.noRefunds}
        />
      </div>

      <Dialog
        open={isAdvanceOpen}
        onClose={() => setIsAdvanceOpen(false)}
        title={m.advanceOrderStatus}
      >
        <form className="flex flex-col gap-4" onSubmit={onAdvance} noValidate>
          <Select
            label={m.newStatus}
            placeholder={m.chooseStatus}
            options={ADVANCE_TARGETS.map((value) => ({
              value,
              label: labelFor(common.orderStatus, value),
            }))}
            {...advanceForm.register('status')}
          />
          <Input
            label={m.noteOptional}
            helperText={m.customerSeesNote}
            {...advanceForm.register('note')}
          />
          <Button
            type="submit"
            isLoading={advanceMutation.isPending}
            className="self-end"
          >
            {m.updateStatus}
          </Button>
        </form>
      </Dialog>

      <Dialog
        open={isCancelOpen}
        onClose={() => setIsCancelOpen(false)}
        title={m.cancelOrder}
      >
        <form className="flex flex-col gap-4" onSubmit={onCancel} noValidate>
          <Textarea
            label={common.fields.reason}
            errorText={cancelForm.formState.errors.reason?.message}
            {...cancelForm.register('reason')}
          />
          <Button
            type="submit"
            variant="destructive"
            isLoading={cancelMutation.isPending}
            className="self-end"
          >
            {m.cancelOrder}
          </Button>
        </form>
      </Dialog>

      <Dialog
        open={isRefundOpen}
        onClose={() => setIsRefundOpen(false)}
        title={m.issueRefund}
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={onIssueRefund}
          noValidate
        >
          <Input
            label={m.amount}
            type="number"
            errorText={refundForm.formState.errors.amount?.message}
            {...refundForm.register('amount')}
          />
          <Textarea
            label={common.fields.reason}
            errorText={refundForm.formState.errors.reason?.message}
            {...refundForm.register('reason')}
          />
          <Button
            type="submit"
            isLoading={issueRefundMutation.isPending}
            className="self-end"
          >
            {m.issueRefund}
          </Button>
        </form>
      </Dialog>

      <Dialog
        open={isNoteOpen}
        onClose={() => setIsNoteOpen(false)}
        title={m.addANote}
      >
        <form className="flex flex-col gap-4" onSubmit={onAddNote} noValidate>
          <Textarea
            label={common.fields.note}
            errorText={noteForm.formState.errors.body?.message}
            {...noteForm.register('body')}
          />
          <Checkbox
            label={m.internalNote}
            {...noteForm.register('isInternal')}
          />
          <Button
            type="submit"
            isLoading={noteMutation.isPending}
            className="self-end"
          >
            {m.addNote}
          </Button>
        </form>
      </Dialog>
    </div>
  );
}
