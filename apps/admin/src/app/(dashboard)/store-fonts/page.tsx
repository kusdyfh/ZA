'use client';

import { ErrorState, ForbiddenState, Spinner } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ApiError } from '@/lib/api/client';
import { useStoreFontsQuery } from '@/features/store-fonts/api';
import { StoreFontsForm } from '@/features/store-fonts/store-fonts-form';
import { storeFontsMessages } from '@/features/store-fonts/messages';
import { useApiErrorMessage, useMessages } from '@/lib/i18n';

/** Where staff pick the Arabic fonts the storefront sets its Arabic text in. */
export default function StoreFontsPage() {
  const m = useMessages(storeFontsMessages);
  const describeError = useApiErrorMessage();
  const { data, isLoading, isError, error } = useStoreFontsQuery();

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
        <StoreFontsForm initial={data.fonts} updatedAt={data.updatedAt} />
      )}
    </div>
  );
}
