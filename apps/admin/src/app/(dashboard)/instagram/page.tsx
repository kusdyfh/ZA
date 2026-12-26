'use client';

import { ErrorState, ForbiddenState, Spinner } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ApiError } from '@/lib/api/client';
import { useInstagramPostsQuery } from '@/features/instagram/api';
import { InstagramPostsEditor } from '@/features/instagram/instagram-posts-editor';
import { instagramMessages } from '@/features/instagram/messages';
import { useApiErrorMessage, useMessages } from '@/lib/i18n';

/** Where staff pick the posts of the homepage's Instagram section. */
export default function InstagramPage() {
  const m = useMessages(instagramMessages);
  const describeError = useApiErrorMessage();
  const { data, isLoading, isError, error } = useInstagramPostsQuery();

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
        <InstagramPostsEditor posts={data.posts} />
      )}
    </div>
  );
}
