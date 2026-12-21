'use client';

import { ErrorState, ForbiddenState, Spinner } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ApiError } from '@/lib/api/client';
import { useStoreContactQuery } from '@/features/store-contact/api';
import { StoreContactForm } from '@/features/store-contact/store-contact-form';
import { storeContactMessages } from '@/features/store-contact/messages';
import { useApiErrorMessage, useMessages } from '@/lib/i18n';

/** Where staff set how customers reach the store: email, phone, WhatsApp, address and social links. */
export default function StoreContactPage() {
  const m = useMessages(storeContactMessages);
  const describeError = useApiErrorMessage();
  const { data, isLoading, isError, error } = useStoreContactQuery();

  if (error instanceof ApiError && error.status === 403) {
    return (
      <div>
        <PageHeader title={m.title} />
        <ForbiddenState />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title={m.title} description={m.description} />
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : isError || !data ? (
        <ErrorState title={m.couldNotLoad} description={describeError(error)} />
      ) : (
        <StoreContactForm initial={data.contact} updatedAt={data.updatedAt} />
      )}
    </div>
  );
}
