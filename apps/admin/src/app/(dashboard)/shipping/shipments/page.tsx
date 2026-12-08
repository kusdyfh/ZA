'use client';

import Link from 'next/link';
import { Badge, DataTable, ErrorState } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { useShipmentsQuery } from '@/features/shipping/api';
import type { Shipment, ShipmentStatus } from '@/features/shipping/types';
import { shippingMessages } from '@/features/shipping/messages';
import { commonMessages, labelFor, useMessages } from '@/lib/i18n';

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

export default function ShipmentsPage() {
  const { data: shipments, isLoading, isError } = useShipmentsQuery();
  const m = useMessages(shippingMessages);
  const common = useMessages(commonMessages);

  if (isError) {
    return <ErrorState />;
  }

  return (
    <div>
      <PageHeader
        title={m.shipmentsTitle}
        description={m.shipmentsDescription}
      />
      <DataTable
        columns={[
          {
            key: 'orderId',
            header: m.order,
            render: (row: Shipment) => (
              <Link
                href={`/orders/${row.orderId}`}
                className="text-pink-600 hover:underline dark:text-pink-400"
              >
                {row.orderId}
              </Link>
            ),
          },
          {
            key: 'status',
            header: common.fields.status,
            render: (row: Shipment) => (
              <Badge tone={STATUS_TONE[row.status]}>
                {labelFor(common.shipmentStatus, row.status)}
              </Badge>
            ),
          },
          {
            key: 'carrierName',
            header: m.carrier,
            render: (row: Shipment) => row.carrierName ?? '—',
          },
          {
            key: 'trackingNumber',
            header: m.trackingNumberShort,
            render: (row: Shipment) => row.trackingNumber ?? '—',
          },
          {
            key: 'actions',
            header: '',
            align: 'right',
            render: (row: Shipment) => (
              <Link
                href={`/shipping/shipments/${row.id}`}
                className="text-sm font-medium text-pink-600 hover:underline dark:text-pink-400"
              >
                {common.actions.view}
              </Link>
            ),
          },
        ]}
        rows={shipments ?? []}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        emptyTitle={m.noShipments}
        emptyDescription={m.noShipmentsDescription}
      />
    </div>
  );
}
