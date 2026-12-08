'use client';

import { Badge, DataTable, ErrorState, ForbiddenState } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ApiError } from '@/lib/api/client';
import { usePermissionsQuery } from '@/features/identity/api';
import type { Permission } from '@/features/identity/types';
import { identityMessages } from '@/features/identity/messages';
import { commonMessages, defineMessages, useMessages } from '@/lib/i18n';

const messages = defineMessages(
  {
    title: 'Permissions',
    description:
      'The full permission catalog — assigned to roles, not editable here.',
    key: 'Key',
    module: 'Module',
    action: 'Action',
    meaning: 'What it allows',
    noBackingFeature: 'No backing feature yet',
    active: 'Active',
    noPermissions: 'No permissions',
  },
  {
    title: 'الصلاحيات',
    description:
      'قائمة كل الصلاحيات في النظام — تُمنح عبر الأدوار ولا تُعدَّل من هنا.',
    key: 'المفتاح',
    module: 'القسم',
    action: 'الإجراء',
    meaning: 'ما تسمح به',
    noBackingFeature: 'غير مفعّلة بعد',
    active: 'مفعّلة',
    noPermissions: 'لا توجد صلاحيات',
  },
);

/**
 * A handful of seeded permission keys (coupons.*, analytics.view,
 * audit_log.view) have no backing route in this API version yet
 * (ADR 0019 §4) — flagged rather than silently offered as if they gated
 * a real feature. (content.manage gates the CMS; settings.manage gates
 * shipping, notification preferences and the invoice design.)
 */
const UNENFORCED_KEYS = new Set([
  'coupons.view',
  'coupons.manage',
  'analytics.view',
  'audit_log.view',
]);

export default function PermissionsPage() {
  const {
    data: permissions,
    isLoading,
    isError,
    error,
  } = usePermissionsQuery();
  const m = useMessages(messages);
  const identity = useMessages(identityMessages);
  const common = useMessages(commonMessages);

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
          {
            key: 'key',
            header: m.key,
            render: (row: Permission) => (
              <span className="font-mono text-xs">{row.key}</span>
            ),
          },
          ...(identity.permission['products.view']
            ? [
                {
                  key: 'meaning',
                  header: m.meaning,
                  render: (row: Permission) =>
                    identity.permission[row.key] ?? '—',
                },
              ]
            : [
                {
                  key: 'module',
                  header: m.module,
                  render: (row: Permission) => row.module,
                },
                {
                  key: 'action',
                  header: m.action,
                  render: (row: Permission) => row.action,
                },
              ]),
          {
            key: 'status',
            header: common.fields.status,
            render: (row: Permission) =>
              UNENFORCED_KEYS.has(row.key) ? (
                <Badge tone="neutral">{m.noBackingFeature}</Badge>
              ) : (
                <Badge tone="success">{m.active}</Badge>
              ),
          },
        ]}
        rows={permissions ?? []}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        emptyTitle={m.noPermissions}
      />
    </div>
  );
}
