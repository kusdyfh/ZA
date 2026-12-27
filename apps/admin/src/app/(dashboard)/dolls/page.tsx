'use client';

import { ErrorState, ForbiddenState, Spinner } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ApiError } from '@/lib/api/client';
import { useDollSettingsQuery, useDollsQuery } from '@/features/dolls/api';
import { DollSettingsForm } from '@/features/dolls/doll-settings-form';
import { dollMessages } from '@/features/dolls/messages';
import { useApiErrorMessage, useMessages } from '@/lib/i18n';

/** Where staff set what a doll costs with a scrub, and write the words around the dolls. */
export default function DollsPage() {
  const m = useMessages(dollMessages);
  const describeError = useApiErrorMessage();
  const { data, isLoading, isError, error } = useDollSettingsQuery();
  const dolls = useDollsQuery();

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
      {isLoading || dolls.isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : isError || !data ? (
        <ErrorState title={m.couldNotLoad} description={describeError(error)} />
      ) : (
        <DollSettingsForm
          initial={data.settings}
          updatedAt={data.updatedAt}
          dolls={dolls.data}
        />
      )}
    </div>
  );
}
