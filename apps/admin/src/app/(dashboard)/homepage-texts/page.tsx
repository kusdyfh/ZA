'use client';

import { ErrorState, ForbiddenState, Spinner } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ApiError } from '@/lib/api/client';
import { useHomepageTextsQuery } from '@/features/homepage-texts/api';
import { HomepageTextsForm } from '@/features/homepage-texts/homepage-texts-form';
import { homepageTextsMessages } from '@/features/homepage-texts/messages';
import { useApiErrorMessage, useMessages } from '@/lib/i18n';

/** Where staff change the words of the storefront homepage's sections. */
export default function HomepageTextsPage() {
  const m = useMessages(homepageTextsMessages);
  const describeError = useApiErrorMessage();
  const { data, isLoading, isError, error } = useHomepageTextsQuery();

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
        <HomepageTextsForm initial={data.texts} updatedAt={data.updatedAt} />
      )}
    </div>
  );
}
