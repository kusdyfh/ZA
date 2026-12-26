'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  ForbiddenState,
  Input,
  Pagination,
  Select,
  Spinner,
  Tabs,
  useToast,
} from '@za/ui';
import { COLLABORATION_STATUSES } from '@za/shared';
import { PageHeader } from '@/components/page-header';
import { ApiError } from '@/lib/api/client';
import { useDebouncedValue } from '@/lib/hooks/use-debounced-value';
import { useTableState } from '@/lib/hooks/use-table-state';
import {
  useCollaborationCountsQuery,
  useCollaborationsQuery,
  useDeleteCollaborationMutation,
  type Collaboration,
} from '@/features/collaborations/api';
import { CollaborationCard } from '@/features/collaborations/collaboration-card';
import { InvitationLink } from '@/features/collaborations/invitation-link';
import { collaborationMessages } from '@/features/collaborations/messages';
import { commonMessages, useApiErrorMessage, useMessages } from '@/lib/i18n';

const TABS = ['ALL', ...COLLABORATION_STATUSES] as const;
type Tab = (typeof TABS)[number];

const MOST_FOLLOWERS = 'followers:desc';

/** Where staff follow up the people who answered the store's invitation. */
export default function CollaborationsPage() {
  const m = useMessages(collaborationMessages);
  const describeError = useApiErrorMessage();
  const { page, limit, search, setPage, setLimit, setSearch } = useTableState();
  const [tab, setTab] = useState<Tab>('ALL');
  const [sort, setSort] = useState('');
  const [deleting, setDeleting] = useState<Collaboration | null>(null);
  const closeDeleting = useCallback(() => setDeleting(null), []);
  const searchTerm = useDebouncedValue(search.trim());

  const { data: counts } = useCollaborationCountsQuery();
  const { data, isLoading, isPlaceholderData, error } = useCollaborationsQuery({
    status: tab === 'ALL' ? undefined : tab,
    search: searchTerm,
    sort,
    page,
    limit,
  });

  // The last request of the last page was moved or deleted.
  const lastPage = isPlaceholderData ? undefined : data?.meta.totalPages;
  useEffect(() => {
    if (lastPage !== undefined && page > lastPage) setPage(lastPage);
  }, [lastPage, page, setPage]);

  if (error instanceof ApiError && error.status === 403) {
    return (
      <div>
        <PageHeader title={m.title} />
        <ForbiddenState />
      </div>
    );
  }

  const labelOf = (key: Tab) => (key === 'ALL' ? m.all : m.status[key]);
  const countOf = (key: Tab) =>
    counts &&
    (key === 'ALL'
      ? COLLABORATION_STATUSES.reduce((sum, status) => sum + counts[status], 0)
      : counts[key]);

  return (
    <div>
      <PageHeader title={m.title} description={m.description} />
      <InvitationLink />
      <Tabs
        // On a phone they scroll sideways, and only sideways.
        className="mb-4 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&>button]:mb-0 [&>button]:shrink-0 [&>button]:whitespace-nowrap"
        items={TABS.map((key) => ({
          key,
          label:
            countOf(key) === undefined
              ? labelOf(key)
              : `${labelOf(key)} (${countOf(key)})`,
        }))}
        activeKey={tab}
        onChange={(key) => {
          setTab(key as Tab);
          setPage(1);
        }}
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:justify-between">
        <Input
          type="search"
          placeholder={m.searchPlaceholder}
          aria-label={m.searchLabel}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-full sm:w-72"
        />
        <Select
          aria-label={m.orderLabel}
          value={sort}
          onChange={(event) => {
            setSort(event.target.value);
            setPage(1);
          }}
          options={[
            { value: '', label: m.newestFirst },
            { value: MOST_FOLLOWERS, label: m.mostFollowersFirst },
          ]}
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : error || !data ? (
        <ErrorState title={m.couldNotLoad} description={describeError(error)} />
      ) : data.data.length === 0 ? (
        tab === 'ALL' && !searchTerm ? (
          <EmptyState title={m.noRequests} description={m.noRequestsHint} />
        ) : (
          <EmptyState title={m.noMatches} description={m.noMatchesHint} />
        )
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {data.data.map((collaboration) => (
              <li key={collaboration.id}>
                <CollaborationCard
                  collaboration={collaboration}
                  onDelete={() => setDeleting(collaboration)}
                />
              </li>
            ))}
          </ul>
          <Pagination
            page={page}
            totalPages={data.meta.totalPages}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={setLimit}
          />
        </>
      )}

      <DeleteDialog collaboration={deleting} onClose={closeDeleting} />
    </div>
  );
}

function DeleteDialog({
  collaboration,
  onClose,
}: {
  collaboration: Collaboration | null;
  onClose: () => void;
}) {
  const m = useMessages(collaborationMessages);
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();
  const { showToast } = useToast();
  const remove = useDeleteCollaborationMutation();

  async function onConfirm(id: string) {
    try {
      await remove.mutateAsync(id);
      showToast({ tone: 'success', title: common.toast.deleted });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: common.toast.couldNotDelete,
        description: describeError(error),
      });
    }
    onClose();
  }

  return (
    <Dialog
      open={collaboration !== null}
      onClose={onClose}
      title={m.deleteTitle}
      description={
        collaboration
          ? m.deleteConfirm(`@${collaboration.username}`)
          : undefined
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {common.actions.cancel}
          </Button>
          <Button
            variant="destructive"
            isLoading={remove.isPending}
            onClick={() => {
              if (collaboration) void onConfirm(collaboration.id);
            }}
          >
            {common.actions.delete}
          </Button>
        </>
      }
    />
  );
}
