'use client';

import { ErrorState, Spinner } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { useInvoiceSettingsQuery } from '@/features/invoices/api';
import { InvoiceDesignForm } from '@/features/invoices/invoice-design-form';
import { invoiceMessages } from '@/features/invoices/messages';
import { settingsOf } from '@/features/invoices/types';
import { useApiErrorMessage, useMessages } from '@/lib/i18n';

/** Where staff shape the printed order invoice: store details, look, wording and the two copies. */
export default function InvoiceDesignPage() {
  const m = useMessages(invoiceMessages);
  const describeError = useApiErrorMessage();
  const { data, isLoading, isError, error } = useInvoiceSettingsQuery();

  return (
    <div>
      <PageHeader title={m.designTitle} description={m.designDescription} />
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : isError || !data ? (
        <ErrorState title={m.couldNotLoad} description={describeError(error)} />
      ) : (
        <InvoiceDesignForm
          initial={settingsOf(data)}
          updatedAt={data.updatedAt}
        />
      )}
    </div>
  );
}
