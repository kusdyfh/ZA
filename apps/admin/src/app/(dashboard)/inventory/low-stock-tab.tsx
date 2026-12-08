'use client';

import { useState } from 'react';
import { Badge, DataTable, Select } from '@za/ui';
import {
  type VariantStock,
  useLowStockQuery,
  useWarehousesQuery,
} from '@/features/inventory/api';
import { commonMessages, useMessages } from '@/lib/i18n';
import { inventoryMessages } from './inventory-messages';

export function LowStockTab() {
  const [warehouseId, setWarehouseId] = useState('');
  const { data: warehouses } = useWarehousesQuery();
  const {
    data: lowStock,
    isLoading,
    isError,
  } = useLowStockQuery(warehouseId || undefined);
  const m = useMessages(inventoryMessages);
  const common = useMessages(commonMessages);

  return (
    <div className="flex flex-col gap-4">
      <Select
        aria-label={m.filterByWarehouse}
        className="max-w-xs"
        value={warehouseId}
        onChange={(event) => setWarehouseId(event.target.value)}
        placeholder={m.allWarehouses}
        options={(warehouses ?? []).map((warehouse) => ({
          value: warehouse.id,
          label: warehouse.name,
        }))}
      />
      <DataTable
        columns={[
          {
            key: 'variantId',
            header: m.variantId,
            render: (row: VariantStock) => (
              <span className="font-mono text-xs">{row.variantId}</span>
            ),
          },
          {
            key: 'quantity',
            header: m.onHand,
            align: 'right',
            render: (row: VariantStock) => row.quantity,
          },
          {
            key: 'available',
            header: m.available,
            align: 'right',
            render: (row: VariantStock) => row.available,
          },
          {
            key: 'lowStockThreshold',
            header: m.threshold,
            align: 'right',
            render: (row: VariantStock) => row.lowStockThreshold ?? '—',
          },
          {
            key: 'status',
            header: common.fields.status,
            render: () => <Badge tone="warning">{m.lowStock}</Badge>,
          },
        ]}
        rows={isError ? [] : (lowStock ?? [])}
        rowKey={(row) => `${row.variantId}:${row.warehouseId}`}
        isLoading={isLoading}
        emptyTitle={m.nothingLow}
        emptyDescription={m.nothingLowDescription}
      />
    </div>
  );
}
