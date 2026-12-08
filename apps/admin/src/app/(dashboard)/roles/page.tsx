'use client';

import { useState } from 'react';
import { Badge, DataTable, Dialog, ErrorState, ForbiddenState } from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ApiError } from '@/lib/api/client';
import {
  useRolePermissionsQuery,
  useRolesQuery,
} from '@/features/identity/api';
import type { Role } from '@/features/identity/types';
import { identityMessages } from '@/features/identity/messages';
import { commonMessages, defineMessages, useMessages } from '@/lib/i18n';

const messages = defineMessages(
  {
    title: 'Roles',
    description:
      "Roles are fixed by the platform — view each one's permission set here.",
    key: 'Key',
    systemRole: 'System role',
    system: 'System',
    noRoles: 'No roles',
    rolePermissions: (name: string) => `${name} permissions`,
    noPermissions: 'This role has no permissions.',
  },
  {
    title: 'الأدوار',
    description: 'الأدوار ثابتة في النظام — اضغط على أي دور لعرض صلاحياته.',
    key: 'المفتاح',
    systemRole: 'دور النظام',
    system: 'أساسي',
    noRoles: 'لا توجد أدوار',
    rolePermissions: (name: string) => `صلاحيات دور «${name}»`,
    noPermissions: 'لا توجد صلاحيات لهذا الدور.',
  },
);

export default function RolesPage() {
  const { data: roles, isLoading, isError, error } = useRolesQuery();
  const [viewingRole, setViewingRole] = useState<Role | null>(null);
  const permissionsQuery = useRolePermissionsQuery(
    viewingRole?.id ?? '',
    viewingRole !== null,
  );
  const m = useMessages(messages);
  const identity = useMessages(identityMessages);
  const common = useMessages(commonMessages);
  const roleName = (role: Role) => identity.roleName[role.key] ?? role.name;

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
            key: 'name',
            header: common.fields.name,
            render: (row: Role) => roleName(row),
          },
          {
            key: 'key',
            header: m.key,
            render: (row: Role) => (
              <span className="font-mono text-xs">{row.key}</span>
            ),
          },
          {
            key: 'description',
            header: common.fields.description,
            render: (row: Role) =>
              identity.roleDescription[row.key] ?? row.description ?? '—',
          },
          {
            key: 'isSystem',
            header: m.systemRole,
            render: (row: Role) =>
              row.isSystem ? <Badge tone="info">{m.system}</Badge> : null,
          },
        ]}
        rows={roles ?? []}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        onRowClick={(row) => setViewingRole(row)}
        emptyTitle={m.noRoles}
      />

      <Dialog
        open={viewingRole !== null}
        onClose={() => setViewingRole(null)}
        title={viewingRole ? m.rolePermissions(roleName(viewingRole)) : ''}
        size="lg"
      >
        <div className="flex flex-wrap gap-2">
          {(permissionsQuery.data?.permissionKeys ?? []).map((key) => (
            <Badge key={key} tone="neutral">
              <span title={key}>{identity.permission[key] ?? key}</span>
            </Badge>
          ))}
          {permissionsQuery.data?.permissionKeys.length === 0 && (
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              {m.noPermissions}
            </p>
          )}
        </div>
      </Dialog>
    </div>
  );
}
