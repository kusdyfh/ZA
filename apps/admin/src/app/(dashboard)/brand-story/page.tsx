'use client';

import { ErrorState, ForbiddenState, Spinner } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ApiError } from '@/lib/api/client';
import { useBrandStoryQuery } from '@/features/brand-story/api';
import { BrandStoryForm } from '@/features/brand-story/brand-story-form';
import { brandStoryMessages } from '@/features/brand-story/messages';
import { useApiErrorMessage, useMessages } from '@/lib/i18n';

/** Where staff write the brand story the homepage book tells, page by page. */
export default function BrandStoryPage() {
  const m = useMessages(brandStoryMessages);
  const describeError = useApiErrorMessage();
  const { data, isLoading, isError, error } = useBrandStoryQuery();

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
        <BrandStoryForm initial={data.story} updatedAt={data.updatedAt} />
      )}
    </div>
  );
}
