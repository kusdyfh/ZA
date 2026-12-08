'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Dialog,
  ErrorState,
  Input,
  Spinner,
  Text,
  useToast,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import {
  useDispatchShipmentMutation,
  useMarkShipmentDeliveredMutation,
  useShipmentQuery,
} from '@/features/shipping/api';
import type {
  ShipmentStatus,
  ShipmentTrackingEvent,
} from '@/features/shipping/types';
import { shippingMessages } from '@/features/shipping/messages';
import {
  commonMessages,
  labelFor,
  useApiErrorMessage,
  useFormat,
  useMessages,
} from '@/lib/i18n';

const STATUS_TONE: Record<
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

function buildDispatchSchema(trackingNumberRequired: string) {
  return z.object({
    trackingNumber: z.string().min(1, trackingNumberRequired),
    carrierName: z.string().optional(),
  });
}

type DispatchFormValues = z.infer<ReturnType<typeof buildDispatchSchema>>;

export default function ShipmentDetailPage() {
  const params = useParams<{ id: string }>();
  const shipmentId = params.id;
  const { data: shipment, isLoading, isError } = useShipmentQuery(shipmentId);
  const dispatchMutation = useDispatchShipmentMutation();
  const deliverMutation = useMarkShipmentDeliveredMutation();
  const { showToast } = useToast();
  const m = useMessages(shippingMessages);
  const common = useMessages(commonMessages);
  const format = useFormat();
  const describeError = useApiErrorMessage();
  const dispatchSchema = useMemo(
    () => buildDispatchSchema(m.trackingNumberRequired),
    [m],
  );

  const [isDispatchOpen, setIsDispatchOpen] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DispatchFormValues>({ resolver: zodResolver(dispatchSchema) });

  const onDispatch = handleSubmit(async (values) => {
    try {
      await dispatchMutation.mutateAsync({ id: shipmentId, ...values });
      showToast({ tone: 'success', title: m.dispatched });
      setIsDispatchOpen(false);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotDispatch,
        description: describeError(error),
      });
    }
  });

  async function handleMarkDelivered() {
    try {
      await deliverMutation.mutateAsync(shipmentId);
      showToast({ tone: 'success', title: m.markedDelivered });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotMarkDelivered,
        description: describeError(error),
      });
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (isError || !shipment) {
    return <ErrorState title={m.shipmentNotFound} />;
  }

  const canDispatch = shipment.status === 'PENDING';
  const canMarkDelivered = shipment.status === 'IN_TRANSIT';

  return (
    <div>
      <PageHeader
        title={m.shipmentForOrder(shipment.orderId)}
        action={
          <div className="flex gap-2">
            {canDispatch && (
              <Button onClick={() => setIsDispatchOpen(true)}>
                {m.dispatch}
              </Button>
            )}
            {canMarkDelivered && (
              <Button
                isLoading={deliverMutation.isPending}
                onClick={handleMarkDelivered}
              >
                {m.markDelivered}
              </Button>
            )}
          </div>
        }
      />
      <Link
        href={`/orders/${shipment.orderId}`}
        className="mb-4 inline-block text-sm text-pink-600 hover:underline dark:text-pink-400"
      >
        {m.viewOrder}
      </Link>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <Text size="sm" muted>
            {common.fields.status}
          </Text>
          <div className="mt-1">
            <Badge tone={STATUS_TONE[shipment.status]}>
              {labelFor(common.shipmentStatus, shipment.status)}
            </Badge>
          </div>
        </Card>
        <Card>
          <Text size="sm" muted>
            {m.carrier}
          </Text>
          <p className="text-neutral-900 dark:text-neutral-50">
            {shipment.carrierName ?? '—'}
          </p>
        </Card>
        <Card>
          <Text size="sm" muted>
            {m.trackingNumber}
          </Text>
          <p className="text-neutral-900 dark:text-neutral-50">
            {shipment.trackingUrl && shipment.trackingNumber ? (
              <a
                href={shipment.trackingUrl}
                target="_blank"
                rel="noreferrer"
                className="text-pink-600 hover:underline dark:text-pink-400"
              >
                {shipment.trackingNumber}
              </a>
            ) : (
              (shipment.trackingNumber ?? '—')
            )}
          </p>
        </Card>
      </div>

      <Text size="sm" className="mb-2 font-medium">
        {m.trackingTimeline}
      </Text>
      <DataTable
        columns={[
          {
            key: 'status',
            header: common.fields.status,
            render: (row: ShipmentTrackingEvent) => (
              <Badge tone={STATUS_TONE[row.status]}>
                {labelFor(common.shipmentStatus, row.status)}
              </Badge>
            ),
          },
          {
            key: 'note',
            header: common.fields.note,
            render: (row: ShipmentTrackingEvent) => row.note ?? '—',
          },
          {
            key: 'location',
            header: m.location,
            render: (row: ShipmentTrackingEvent) => row.location ?? '—',
          },
          {
            key: 'createdAt',
            header: m.when,
            render: (row: ShipmentTrackingEvent) =>
              format.dateTime(row.createdAt),
          },
        ]}
        rows={shipment.trackingEvents}
        rowKey={(row) => row.id}
        emptyTitle={m.noTrackingEvents}
      />

      <Dialog
        open={isDispatchOpen}
        onClose={() => setIsDispatchOpen(false)}
        title={m.dispatchShipment}
      >
        <form className="flex flex-col gap-4" onSubmit={onDispatch} noValidate>
          <Input
            label={m.trackingNumber}
            dir="ltr"
            errorText={errors.trackingNumber?.message}
            {...register('trackingNumber')}
          />
          <Input label={m.carrierOptional} {...register('carrierName')} />
          <Button
            type="submit"
            isLoading={dispatchMutation.isPending}
            className="self-end"
          >
            {m.dispatch}
          </Button>
        </form>
      </Dialog>
    </div>
  );
}
