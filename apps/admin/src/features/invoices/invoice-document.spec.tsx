import { render, screen, within } from '@testing-library/react';
import { invoiceMessages } from './messages';
import {
  InvoiceDocument,
  invoicePageCss,
  type InvoiceOrder,
} from './invoice-document';
import { buildInvoiceSettingsSchema } from './invoice-design-form';
import { invoiceMoney, invoiceText } from './invoice-text';
import { SAMPLE_INVOICE_ORDER } from './sample-order';
import { DEFAULT_INVOICE_SETTINGS, type InvoiceSettings } from './types';

const ar = invoiceText.ar;
const en = invoiceText.en;

function renderInvoice({
  order = SAMPLE_INVOICE_ORDER.ar,
  settings = {},
  copies = ['store', 'customer'],
  extraNote,
}: {
  order?: InvoiceOrder;
  settings?: Partial<InvoiceSettings>;
  copies?: Array<'store' | 'customer'>;
  extraNote?: string;
} = {}) {
  const { container } = render(
    <InvoiceDocument
      order={order}
      settings={{ ...DEFAULT_INVOICE_SETTINGS, ...settings }}
      copies={copies}
      extraNote={extraNote}
      deliveryMethod="توصيل عادي"
    />,
  );
  return Array.from(
    container.querySelectorAll<HTMLElement>('.za-invoice-sheet'),
  );
}

describe('InvoiceDocument', () => {
  it('prints a store copy and a customer copy, in Arabic and right to left by default', () => {
    const [storeCopy, customerCopy] = renderInvoice();

    expect(storeCopy).toHaveAttribute('dir', 'rtl');
    expect(storeCopy).toHaveAttribute('lang', 'ar');
    // The copy name shows in the header and again in the small footer line.
    expect(
      within(storeCopy!).getAllByText(ar.storeCopy, { exact: false }).length,
    ).toBeGreaterThan(0);
    expect(
      within(customerCopy!).getAllByText(ar.customerCopy, { exact: false })
        .length,
    ).toBeGreaterThan(0);
    expect(
      within(storeCopy!).getByText('ORD-20261208-7F3A9C21', {
        selector: 'dd span',
      }),
    ).toBeInTheDocument();
    expect(
      within(storeCopy!).getByText('بغداد', { exact: false }),
    ).toBeInTheDocument();
  });

  it('gives the store copy a packing column and staff signatures, and the customer copy a received-by line', () => {
    const [storeCopy, customerCopy] = renderInvoice();

    expect(
      within(storeCopy!).getByRole('columnheader', { name: ar.packed }),
    ).toBeInTheDocument();
    expect(within(storeCopy!).getByText(ar.preparedBy)).toBeInTheDocument();
    expect(
      within(storeCopy!).queryByText(ar.receivedBy),
    ).not.toBeInTheDocument();

    expect(
      within(customerCopy!).queryByRole('columnheader', { name: ar.packed }),
    ).not.toBeInTheDocument();
    expect(within(customerCopy!).getByText(ar.receivedBy)).toBeInTheDocument();
    expect(
      within(customerCopy!).queryByText(ar.preparedBy),
    ).not.toBeInTheDocument();
  });

  it('asks the courier to collect the total while cash on delivery is unpaid', () => {
    const sheets = renderInvoice();
    for (const sheet of sheets) {
      expect(within(sheet).getByText(ar.amountToCollect)).toBeInTheDocument();
    }
    expect(invoiceMoney('ar', 70000, 'IQD')).toContain('70,000');
  });

  it('marks a paid order as paid instead of asking for cash', () => {
    const [customerCopy] = renderInvoice({
      order: { ...SAMPLE_INVOICE_ORDER.ar, paymentStatus: 'PAID' },
      copies: ['customer'],
    });
    expect(
      within(customerCopy!).queryByText(ar.amountToCollect),
    ).not.toBeInTheDocument();
    // Once as the payment status, once as the stamp.
    expect(within(customerCopy!).getAllByText(ar.paid)).toHaveLength(2);
  });

  it('prints the written text: title, copy labels, policy (customer copy only) and the note for this print', () => {
    const [storeCopy, customerCopy] = renderInvoice({
      settings: {
        title: 'فاتورة مبيعات',
        storeCopyLabel: 'نسخة المخزن',
        policyText: 'الاستبدال خلال 3 أيام.',
        footerNote: 'نتمنى لكم يومًا سعيدًا',
      },
      extraNote: 'تغليف هدية',
    });

    expect(within(storeCopy!).getByText('فاتورة مبيعات')).toBeInTheDocument();
    expect(
      within(storeCopy!).getAllByText('نسخة المخزن', { exact: false }).length,
    ).toBeGreaterThan(0);
    expect(
      within(storeCopy!).queryByText('الاستبدال خلال 3 أيام.'),
    ).not.toBeInTheDocument();
    expect(
      within(customerCopy!).getByText('الاستبدال خلال 3 أيام.'),
    ).toBeInTheDocument();
    for (const sheet of [storeCopy!, customerCopy!]) {
      expect(within(sheet).getByText('تغليف هدية')).toBeInTheDocument();
      expect(
        within(sheet).getByText('نتمنى لكم يومًا سعيدًا'),
      ).toBeInTheDocument();
    }
  });

  it('keeps internal order notes off the invoice', () => {
    const [sheet] = renderInvoice({
      order: {
        ...SAMPLE_INVOICE_ORDER.ar,
        notes: [
          { id: 'a', body: 'يرجى الاتصال قبل التوصيل.', isInternal: false },
          { id: 'b', body: 'زبون كثير الإرجاع', isInternal: true },
        ],
      },
      copies: ['store'],
    });
    expect(
      within(sheet!).getByText('يرجى الاتصال قبل التوصيل.'),
    ).toBeInTheDocument();
    expect(
      within(sheet!).queryByText('زبون كثير الإرجاع'),
    ).not.toBeInTheDocument();
  });

  it('hides what the design switches off', () => {
    const [sheet] = renderInvoice({
      settings: {
        showSku: false,
        showSignatures: false,
        showCollectBox: false,
        showCustomerEmail: false,
      },
      copies: ['store'],
    });
    expect(within(sheet!).queryByText('ZA-DRS-PNK-M')).not.toBeInTheDocument();
    expect(within(sheet!).queryByText(ar.preparedBy)).not.toBeInTheDocument();
    expect(
      within(sheet!).queryByText(ar.amountToCollect),
    ).not.toBeInTheDocument();
    expect(
      within(sheet!).queryByText('sara@example.com'),
    ).not.toBeInTheDocument();
  });

  it('prints in English, left to right, when the invoice language is English', () => {
    const [customerCopy] = renderInvoice({
      order: SAMPLE_INVOICE_ORDER.en,
      settings: { language: 'en', footerNote: '' },
      copies: ['customer'],
    });
    expect(customerCopy).toHaveAttribute('dir', 'ltr');
    expect(within(customerCopy!).getByText(en.title)).toBeInTheDocument();
    expect(
      within(customerCopy!).getByText(en.amountToCollect),
    ).toBeInTheDocument();
    expect(within(customerCopy!).getByText(/Baghdad/)).toBeInTheDocument();
    expect(
      within(customerCopy!).getAllByText('IQD 70,000').length,
    ).toBeGreaterThan(0);
  });

  it('draws only the copies asked for', () => {
    expect(renderInvoice({ copies: ['customer'] })).toHaveLength(1);
    expect(screen.queryByText(ar.storeCopy)).not.toBeInTheDocument();
  });

  it('sets up the page for the chosen paper', () => {
    expect(invoicePageCss('A4')).toContain('size: A4');
    expect(invoicePageCss('A5')).toContain('size: A5');
    expect(invoicePageCss('RECEIPT_80MM')).toBe('@page { margin: 0; }');
  });
});

describe('invoice design rules', () => {
  const schema = buildInvoiceSettingsSchema(invoiceMessages.en);

  it('accepts the default design', () => {
    expect(schema.safeParse({ ...DEFAULT_INVOICE_SETTINGS }).success).toBe(
      true,
    );
  });

  it('turns away a bad colour, a script address for the logo, and no copies at all', () => {
    const result = schema.safeParse({
      ...DEFAULT_INVOICE_SETTINGS,
      accentColor: 'pink',
      logoUrl: 'javascript:alert(1)',
      storeCopyEnabled: false,
      customerCopyEnabled: false,
    });
    expect(result.success).toBe(false);
    const paths = result.success
      ? []
      : result.error.issues.map((issue) => issue.path.join('.'));
    expect(paths).toEqual(expect.arrayContaining(['accentColor', 'logoUrl']));
  });

  it('needs at least one copy switched on', () => {
    const result = schema.safeParse({
      ...DEFAULT_INVOICE_SETTINGS,
      storeCopyEnabled: false,
      customerCopyEnabled: false,
    });
    expect(result.success).toBe(false);
    expect(
      result.success ? [] : result.error.issues.map((issue) => issue.message),
    ).toEqual([invoiceMessages.en.keepOneCopy]);
  });

  it('keeps text within what the API accepts', () => {
    const result = schema.safeParse({
      ...DEFAULT_INVOICE_SETTINGS,
      storeName: 'x'.repeat(121),
    });
    expect(result.success).toBe(false);
  });
});
