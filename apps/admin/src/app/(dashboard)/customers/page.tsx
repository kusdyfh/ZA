'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatContactPhone } from '@za/shared';
import {
  DataTable,
  ErrorState,
  ForbiddenState,
  Input,
  Pagination,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ApiError } from '@/lib/api/client';
import { useDebouncedValue } from '@/lib/hooks/use-debounced-value';
import { useTableState } from '@/lib/hooks/use-table-state';
import { useCustomersQuery } from '@/features/customers/api';
import { customerMessages } from '@/features/customers/messages';
import type { CustomerListItem } from '@/features/customers/types';
import { commonMessages, useFormat, useMessages } from '@/lib/i18n';

export default function CustomersPage() {
  const router = useRouter();
  const {
    page,
    limit,
    search,
    sort,
    setPage,
    setLimit,
    setSearch,
    toggleSort,
    sortParam,
  } = useTableState();
  const m = useMessages(customerMessages);
  const common = useMessages(commonMessages);
  const format = useFormat();
  const searchTerm = useDebouncedValue(search.trim());
  const { data, isLoading, error } = useCustomersQuery({
    page,
    limit,
    search: searchTerm,
    sort: sortParam,
  });

  if (error instanceof ApiError && error.status === 403) {
    return <ForbiddenState />;
  }
  if (error) {
    return <ErrorState />;
  }

  return (
    <div>
      <PageHeader
        title={m.title}
        description={
          data
            ? `${m.description} ${m.total(format.number(data.meta.total))}`
            : m.description
        }
      />
      <div className="mb-4">
        <Input
          type="search"
          placeholder={m.searchPlaceholder}
          aria-label={m.searchLabel}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="max-w-sm"
        />
      </div>
      <DataTable
        columns={[
          {
            key: 'name',
            header: common.fields.name,
            sortable: true,
            render: (row: CustomerListItem) => (
              <Link
                href={`/customers/${row.id}`}
                // The row opens the customer too; the link is for the keyboard and new tabs.
                onClick={(event) => event.stopPropagation()}
                className="font-medium text-pink-700 hover:underline dark:text-pink-300"
              >
                {row.firstName} {row.lastName}
              </Link>
            ),
          },
          {
            key: 'email',
            header: common.fields.email,
            sortable: true,
            render: (row: CustomerListItem) => (
              <span dir="ltr">{row.email}</span>
            ),
          },
          {
            key: 'phone',
            header: common.fields.phone,
            render: (row: CustomerListItem) =>
              row.phone ? (
                <span dir="ltr" className="whitespace-nowrap">
                  {formatContactPhone(row.phone)}
                </span>
              ) : (
                common.none
              ),
          },
          {
            key: 'orderCount',
            header: m.orders,
            sortable: true,
            align: 'right',
            render: (row: CustomerListItem) => format.number(row.orderCount),
          },
          {
            key: 'createdAt',
            header: m.joined,
            sortable: true,
            render: (row: CustomerListItem) => (
              <span className="whitespace-nowrap">
                {format.date(row.createdAt)}
              </span>
            ),
          },
        ]}
        rows={data?.data ?? []}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        sort={sort}
        onSortChange={toggleSort}
        onRowClick={(row) => router.push(`/customers/${row.id}`)}
        emptyTitle={searchTerm ? m.noMatches(searchTerm) : m.noCustomers}
        emptyDescription={
          searchTerm ? m.noMatchesDescription : m.noCustomersDescription
        }
      />
      {data && (
        <Pagination
          page={page}
          totalPages={data.meta.totalPages}
          limit={limit}
          onPageChange={setPage}
          onLimitChange={setLimit}
        />
      )}
    </div>
  );
}
