import type { InvoiceOrder } from './invoice-document';
import type { InvoiceLanguage } from './types';

const SHARED = {
  orderNumber: 'ORD-20261208-7F3A9C21',
  createdAt: '2026-12-08T10:30:00.000Z',
  customerEmailSnapshot: 'sara@example.com',
  customerPhoneSnapshot: '07701234567',
  shippingPhone: '07701234567',
  shippingGovernorate: 'Baghdad',
  shippingCountry: 'Iraq',
  subtotal: 70000,
  discountTotal: 5000,
  shippingFee: 5000,
  taxTotal: 0,
  total: 70000,
  currencyCode: 'IQD',
  paymentMethod: 'COD',
  paymentStatus: 'AWAITING_COLLECTION',
} satisfies Partial<InvoiceOrder>;

/** The made-up order the invoice design page previews, in the invoice's language. */
export const SAMPLE_INVOICE_ORDER: Record<InvoiceLanguage, InvoiceOrder> = {
  ar: {
    ...SHARED,
    customerNameSnapshot: 'سارة أحمد',
    shippingFullName: 'سارة أحمد',
    shippingLine1: 'شارع فلسطين، قرب ساحة بيروت',
    shippingLine2: 'بناية 12، الطابق الثاني',
    shippingCity: 'الرصافة',
    items: [
      {
        id: 'sample-1',
        productNameSnapshot: 'فستان سهرة ستان — وردي / M',
        skuSnapshot: 'ZA-DRS-PNK-M',
        unitPrice: 45000,
        quantity: 1,
        lineTotal: 45000,
      },
      {
        id: 'sample-2',
        productNameSnapshot: 'حجاب شيفون — أسود',
        skuSnapshot: 'ZA-HJB-BLK',
        unitPrice: 12500,
        quantity: 2,
        lineTotal: 25000,
      },
    ],
    notes: [
      {
        id: 'sample-note',
        body: 'يرجى الاتصال قبل التوصيل.',
        isInternal: false,
      },
    ],
  },
  en: {
    ...SHARED,
    customerNameSnapshot: 'Sara Ahmed',
    shippingFullName: 'Sara Ahmed',
    shippingLine1: 'Palestine Street, near Beirut Square',
    shippingLine2: 'Building 12, 2nd floor',
    shippingCity: 'Rusafa',
    items: [
      {
        id: 'sample-1',
        productNameSnapshot: 'Satin evening dress — Pink / M',
        skuSnapshot: 'ZA-DRS-PNK-M',
        unitPrice: 45000,
        quantity: 1,
        lineTotal: 45000,
      },
      {
        id: 'sample-2',
        productNameSnapshot: 'Chiffon hijab — Black',
        skuSnapshot: 'ZA-HJB-BLK',
        unitPrice: 12500,
        quantity: 2,
        lineTotal: 25000,
      },
    ],
    notes: [
      {
        id: 'sample-note',
        body: 'Please call before delivery.',
        isInternal: false,
      },
    ],
  },
};

export const SAMPLE_DELIVERY_METHOD: Record<InvoiceLanguage, string> = {
  ar: 'توصيل عادي',
  en: 'Standard delivery',
};
