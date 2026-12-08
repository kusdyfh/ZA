import {
  commonMessages,
  createFormatters,
  defineMessages,
  labelMap,
  type Locale,
} from '@/lib/i18n';

/**
 * The words printed on the invoice itself. They follow the invoice's own
 * language (a design setting), not the dashboard's, so an English-speaking
 * manager can still print the Arabic invoice customers receive.
 */
export const invoiceText = defineMessages(
  {
    title: 'Invoice',
    storeCopy: 'Store copy',
    customerCopy: 'Customer copy',
    invoiceNumber: 'Invoice no.',
    date: 'Date',
    paymentMethod: 'Payment',
    paymentStatus: 'Payment status',
    deliveryMethod: 'Delivery',
    trackingNumber: 'Tracking no.',
    pieces: 'Pieces',
    customer: 'Customer',
    deliverTo: 'Deliver to',
    number: '#',
    item: 'Item',
    sku: 'SKU',
    quantity: 'Qty',
    unitPrice: 'Unit price',
    lineTotal: 'Amount',
    packed: '✓',
    subtotal: 'Subtotal',
    discount: 'Discount',
    shipping: 'Delivery',
    tax: 'Tax',
    total: 'Total',
    amountToCollect: 'Amount to collect on delivery',
    paid: 'Paid',
    note: 'Note',
    orderNotes: 'Order notes',
    policy: 'Returns & exchanges',
    preparedBy: 'Prepared by',
    checkedBy: 'Checked by',
    receivedBy: 'Received by (name & signature)',
    receivedOn: 'Date received',
    paymentMethods: labelMap({ COD: 'Cash on delivery', CARD: 'Card' }),
    paymentStatuses: labelMap({
      PENDING: 'Pending',
      AWAITING_COLLECTION: 'To be collected',
      PAID: 'Paid',
      PARTIALLY_REFUNDED: 'Partly refunded',
      REFUNDED: 'Refunded',
      FAILED: 'Failed',
    }),
    listSeparator: ', ',
  },
  {
    title: 'فاتورة',
    storeCopy: 'نسخة المتجر',
    customerCopy: 'نسخة الزبون',
    invoiceNumber: 'رقم الفاتورة',
    date: 'التاريخ',
    paymentMethod: 'طريقة الدفع',
    paymentStatus: 'حالة الدفع',
    deliveryMethod: 'التوصيل',
    trackingNumber: 'رقم التتبع',
    pieces: 'عدد القطع',
    customer: 'الزبون',
    deliverTo: 'التوصيل إلى',
    number: '#',
    item: 'المنتج',
    sku: 'الرمز',
    quantity: 'الكمية',
    unitPrice: 'سعر القطعة',
    lineTotal: 'المبلغ',
    packed: '✓',
    subtotal: 'المجموع الفرعي',
    discount: 'الخصم',
    shipping: 'التوصيل',
    tax: 'الضريبة',
    total: 'الإجمالي',
    amountToCollect: 'المبلغ المطلوب تحصيله عند الاستلام',
    paid: 'مدفوع',
    note: 'ملاحظة',
    orderNotes: 'ملاحظات الطلب',
    policy: 'الاسترجاع والاستبدال',
    preparedBy: 'جهّزه',
    checkedBy: 'دقّقه',
    receivedBy: 'المستلم (الاسم والتوقيع)',
    receivedOn: 'تاريخ الاستلام',
    paymentMethods: { COD: 'الدفع عند الاستلام', CARD: 'بطاقة' },
    paymentStatuses: {
      PENDING: 'قيد الانتظار',
      AWAITING_COLLECTION: 'يُدفع عند الاستلام',
      PAID: 'مدفوع',
      PARTIALLY_REFUNDED: 'مُسترد جزئيًا',
      REFUNDED: 'مُسترد',
      FAILED: 'فشل الدفع',
    },
    listSeparator: '، ',
  },
);

export type InvoiceText = (typeof invoiceText)['en'];

/** Money as printed: "70,000 د.ع." in Arabic, "IQD 70,000" in English — always with grouped digits. */
export function invoiceMoney(
  language: Locale,
  amount: number | string,
  currency: string,
): string {
  const value = Number(amount);
  if (Number.isNaN(value)) return `${amount} ${currency}`;
  const fractionDigits = currency === 'IQD' ? 0 : 2;
  if (language === 'ar') {
    return new Intl.NumberFormat('ar-IQ-u-nu-latn', {
      style: 'currency',
      currency,
      maximumFractionDigits: fractionDigits,
    }).format(value);
  }
  return `${currency} ${new Intl.NumberFormat('en-GB', { maximumFractionDigits: fractionDigits }).format(value)}`;
}

export function invoiceDateTime(language: Locale, value: string): string {
  return createFormatters(language).dateTime(value);
}

/** Governorate and country names as printed (stored in English; Arabic invoices translate them). */
export function placeName(
  language: Locale,
  kind: 'governorate' | 'country',
  value: string,
): string {
  return commonMessages[language][kind][value] ?? value;
}
