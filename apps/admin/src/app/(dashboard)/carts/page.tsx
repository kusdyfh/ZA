'use client';

import { useEffect, useState } from 'react';
import {
  EmptyState,
  ErrorState,
  ForbiddenState,
  Input,
  Pagination,
  Spinner,
  Tabs,
  Text,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ApiError } from '@/lib/api/client';
import { useDebouncedValue } from '@/lib/hooks/use-debounced-value';
import { useTableState } from '@/lib/hooks/use-table-state';
import {
  useCustomerCartCountsQuery,
  useCustomerCartsQuery,
  type CartOwner,
} from '@/features/carts/api';
import { CartCard } from '@/features/carts/cart-card';
import { cartMessages } from '@/features/carts/messages';
import { useApiErrorMessage, useMessages } from '@/lib/i18n';

const OWNERS: readonly CartOwner[] = ['customers', 'guests'];

/** Where staff see what people left in their carts, and remind those they can reach. */
export default function CartsPage() {
  const m = useMessages(cartMessages);
  const describeError = useApiErrorMessage();
  const { page, limit, search, setPage, setLimit, setSearch } = useTableState();
  const [owner, setOwner] = useState<CartOwner>('customers');
  const searchTerm = useDebouncedValue(search.trim());
  const isSearching = owner === 'customers' && searchTerm !== '';

  const { data: counts } = useCustomerCartCountsQuery();
  const { data, isLoading, isPlaceholderData, error } = useCustomerCartsQuery({
    owner,
    search: isSearching ? searchTerm : undefined,
    page,
    limit,
  });

  // The last carts of the last page were ordered or emptied.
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

  return (
    <div>
      <PageHeader title={m.title} description={m.description} />
      <Tabs
        className="mb-4 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&>button]:mb-0 [&>button]:shrink-0 [&>button]:whitespace-nowrap"
        items={OWNERS.map((key) => ({
          key,
          label: counts ? `${m.owner[key]} (${counts[key]})` : m.owner[key],
        }))}
        activeKey={owner}
        onChange={(key) => {
          setOwner(key as CartOwner);
          setPage(1);
        }}
      />
      {owner === 'customers' ? (
        <Input
          type="search"
          placeholder={m.searchPlaceholder}
          aria-label={m.searchLabel}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="mb-4 w-full sm:w-72"
        />
      ) : (
        <Text size="sm" muted className="mb-4">
          {m.guestsHint}
        </Text>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : error || !data ? (
        <ErrorState title={m.couldNotLoad} description={describeError(error)} />
      ) : data.data.length === 0 ? (
        <EmptyState
          title={isSearching ? m.noMatches : m.empty}
          description={isSearching ? m.noMatchesHint : m.emptyHint}
        />
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {data.data.map((cart) => (
              <li key={cart.id}>
                <CartCard cart={cart} />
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
    </div>
  );
}
