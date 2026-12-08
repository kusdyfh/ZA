'use client';

import { useState } from 'react';
import { Tabs } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { WarehousesTab } from './warehouses-tab';
import { StockTab } from './stock-tab';
import { LowStockTab } from './low-stock-tab';
import { ReservationsTab } from './reservations-tab';
import { defineMessages, useMessages } from '@/lib/i18n';

const messages = defineMessages(
  {
    title: 'Inventory',
    description: 'Warehouses, stock levels, and checkout reservations.',
    warehouses: 'Warehouses',
    stock: 'Stock',
    lowStock: 'Low Stock',
    reservations: 'Reservations',
  },
  {
    title: 'المخزون',
    description: 'المستودعات وكميات المخزون والكميات المحجوزة للطلبات.',
    warehouses: 'المستودعات',
    stock: 'المخزون',
    lowStock: 'مخزون منخفض',
    reservations: 'الحجوزات',
  },
);

export default function InventoryPage() {
  const [activeTab, setActiveTab] = useState('warehouses');
  const m = useMessages(messages);
  const tabItems = [
    { key: 'warehouses', label: m.warehouses },
    { key: 'stock', label: m.stock },
    { key: 'low-stock', label: m.lowStock },
    { key: 'reservations', label: m.reservations },
  ];

  return (
    <div>
      <PageHeader title={m.title} description={m.description} />
      <Tabs
        items={tabItems}
        activeKey={activeTab}
        onChange={setActiveTab}
        className="mb-6"
      />
      {activeTab === 'warehouses' && <WarehousesTab />}
      {activeTab === 'stock' && <StockTab />}
      {activeTab === 'low-stock' && <LowStockTab />}
      {activeTab === 'reservations' && <ReservationsTab />}
    </div>
  );
}
