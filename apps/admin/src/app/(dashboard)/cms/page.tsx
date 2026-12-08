'use client';

import { useRouter } from 'next/navigation';
import { Badge, DataTable, ErrorState, ForbiddenState } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ApiError } from '@/lib/api/client';
import { useCmsPagesQuery } from '@/features/cms/api';
import type { CmsPage } from '@/features/cms/types';
import { cmsMessages } from '@/features/cms/messages';
import { commonMessages, labelFor, useFormat, useMessages } from '@/lib/i18n';

export default function CmsPagesPage() {
  const router = useRouter();
  const { data: pages, isLoading, isError, error } = useCmsPagesQuery();
  const m = useMessages(cmsMessages);
  const common = useMessages(commonMessages);
  const format = useFormat();

  if (error instanceof ApiError && error.status === 403) {
    return (
      <div>
        <PageHeader title={m.title} />
        <ForbiddenState />
      </div>
    );
  }

  if (isError) {
    return <ErrorState />;
  }

  return (
    <div>
      <PageHeader title={m.title} description={m.description} />
      <DataTable
        columns={[
          { key: 'title', header: m.page, render: (row: CmsPage) => row.title },
          {
            key: 'slug',
            header: common.fields.slug,
            render: (row: CmsPage) => (
              <span className="font-mono text-xs">{row.slug}</span>
            ),
          },
          {
            key: 'status',
            header: common.fields.status,
            render: (row: CmsPage) => (
              <Badge tone={row.status === 'PUBLISHED' ? 'success' : 'neutral'}>
                {labelFor(m.status, row.status)}
              </Badge>
            ),
          },
          {
            key: 'updatedAt',
            header: m.lastUpdated,
            render: (row: CmsPage) => format.date(row.updatedAt),
          },
        ]}
        rows={pages ?? []}
        rowKey={(row) => row.slug}
        isLoading={isLoading}
        onRowClick={(row) => router.push(`/cms/${row.slug}`)}
        emptyTitle={m.noPages}
        emptyDescription={m.noPagesDescription}
      />
    </div>
  );
}
