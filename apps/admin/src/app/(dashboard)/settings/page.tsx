'use client';

import Link from 'next/link';
import { ReceiptText } from 'lucide-react';
import { Card, CardDescription, CardHeader, CardTitle } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { defineMessages, useMessages } from '@/lib/i18n';

const messages = defineMessages(
  {
    title: 'Store Settings',
    invoiceTitle: 'Invoice design',
    invoiceDescription:
      'Logo, colours, paper size and the text printed on every order invoice.',
    openInvoiceDesign: 'Edit invoice design',
    storeTitle: 'Store name, domain and currency',
    storeDescription:
      "These are set when the store is created and can't be changed here yet.",
  },
  {
    title: 'إعدادات المتجر',
    invoiceTitle: 'تصميم الفاتورة',
    invoiceDescription:
      'الشعار والألوان وحجم الورق والنصوص المطبوعة على فاتورة كل طلب.',
    openInvoiceDesign: 'تعديل تصميم الفاتورة',
    storeTitle: 'اسم المتجر ونطاقه وعملته',
    storeDescription: 'تُضبط عند إنشاء المتجر، ولا يمكن تغييرها من هنا بعد.',
  },
);

/**
 * Store-wide settings. The invoice design is editable (its own page);
 * the store's name, domain and currency are still resolved server-side
 * from a single seeded row with no edit endpoint, so that card only says so.
 */
export default function SettingsPage() {
  const m = useMessages(messages);
  return (
    <div>
      <PageHeader title={m.title} />
      <div className="grid max-w-4xl gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-pink-50 text-pink-700 dark:bg-pink-900/30 dark:text-pink-200">
              <ReceiptText className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle>{m.invoiceTitle}</CardTitle>
            <CardDescription>{m.invoiceDescription}</CardDescription>
          </CardHeader>
          <Link
            href="/settings/invoice"
            className="focus-visible:shadow-focus inline-flex h-10 items-center justify-center rounded-md bg-pink-500 px-4 text-base font-medium text-white shadow-sm transition-colors hover:bg-pink-600 focus-visible:outline-none dark:bg-pink-600 dark:hover:bg-pink-500"
          >
            {m.openInvoiceDesign}
          </Link>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{m.storeTitle}</CardTitle>
            <CardDescription>{m.storeDescription}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
