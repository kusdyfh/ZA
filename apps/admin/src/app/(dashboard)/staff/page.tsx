'use client';

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Plus, ShieldCheck, ShieldOff } from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  Dialog,
  ErrorState,
  ForbiddenState,
  Input,
  Pagination,
  Select,
  useToast,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { useTableState } from '@/lib/hooks/use-table-state';
import { ApiError } from '@/lib/api/client';
import {
  useActivateAdminUserMutation,
  useAdminUsersQuery,
  useCreateAdminUserMutation,
  useDeactivateAdminUserMutation,
  useRolesQuery,
  useUpdateAdminUserRoleMutation,
} from '@/features/identity/api';
import type { AdminUser } from '@/features/identity/types';
import { useResetStaffTwoFactorMutation } from '@/features/two-factor/api';
import { useAuth } from '@/lib/auth/auth-context';
import { identityMessages } from '@/features/identity/messages';
import {
  commonMessages,
  defineMessages,
  useApiErrorMessage,
  useMessages,
} from '@/lib/i18n';

const messages = defineMessages(
  {
    title: 'Staff',
    description: 'Admin accounts and the role each one is assigned.',
    addStaff: 'Add staff account',
    searchPlaceholder: 'Search by name or email...',
    searchLabel: 'Search staff',
    role: 'Role',
    active: 'Active',
    inactive: 'Inactive',
    changeRole: 'Change role',
    activate: 'Activate',
    deactivate: 'Deactivate',
    noStaff: 'No staff accounts yet',
    temporaryPassword: 'Temporary password',
    passwordHelper: 'At least 10 characters',
    chooseRole: 'Choose a role',
    createAccount: 'Create account',
    changeRoleOf: (name: string) => `Change ${name}'s role`,
    newRole: 'New role',
    nameRequired: 'Name is required',
    emailInvalid: 'Enter a valid email',
    passwordTooShort: 'Must be at least 10 characters',
    accountCreated: 'Staff account created',
    couldNotCreate: 'Could not create account',
    deactivated: (name: string) => `${name} deactivated`,
    activated: (name: string) => `${name} activated`,
    couldNotUpdateAccount: 'Could not update account',
    roleUpdated: 'Role updated',
    couldNotUpdateRole: 'Could not update role',
    twoFactorOn: 'Two-step on',
    resetTwoFactor: 'Reset two-step',
    resetTwoFactorOf: (name: string) =>
      `Reset two-step verification for ${name}?`,
    resetTwoFactorExplainer:
      'Use this when they lost the phone with their authenticator app. Their two-step verification is turned off and they are signed out everywhere; they can sign in with their password and set it up again from Settings → Security.',
    confirmReset: 'Turn it off and sign them out',
    cancel: 'Cancel',
    twoFactorReset: (name: string) =>
      `Two-step verification turned off for ${name}`,
    couldNotResetTwoFactor: 'Could not reset two-step verification',
  },
  {
    title: 'الموظفون',
    description: 'حسابات فريق العمل والدور المعيَّن لكل منهم.',
    addStaff: 'إضافة موظف',
    searchPlaceholder: 'ابحث بالاسم أو البريد الإلكتروني...',
    searchLabel: 'البحث في الموظفين',
    role: 'الدور',
    active: 'نشط',
    inactive: 'موقوف',
    changeRole: 'تغيير الدور',
    activate: 'تفعيل',
    deactivate: 'إيقاف',
    noStaff: 'لا توجد حسابات موظفين بعد',
    temporaryPassword: 'كلمة مرور مؤقتة',
    passwordHelper: '10 أحرف على الأقل',
    chooseRole: 'اختر الدور',
    createAccount: 'إنشاء الحساب',
    changeRoleOf: (name: string) => `تغيير دور ${name}`,
    newRole: 'الدور الجديد',
    nameRequired: 'أدخل الاسم',
    emailInvalid: 'أدخل بريدًا إلكترونيًا صحيحًا',
    passwordTooShort: 'يجب ألا تقل عن 10 أحرف',
    accountCreated: 'تم إنشاء حساب الموظف',
    couldNotCreate: 'تعذّر إنشاء الحساب',
    deactivated: (name: string) => `تم إيقاف حساب ${name}`,
    activated: (name: string) => `تم تفعيل حساب ${name}`,
    couldNotUpdateAccount: 'تعذّر تحديث الحساب',
    roleUpdated: 'تم تغيير الدور',
    couldNotUpdateRole: 'تعذّر تغيير الدور',
    twoFactorOn: 'التحقق بخطوتين مفعّل',
    resetTwoFactor: 'إعادة ضبط التحقق',
    resetTwoFactorOf: (name: string) => `إعادة ضبط التحقق بخطوتين لـ ${name}؟`,
    resetTwoFactorExplainer:
      'استخدم هذا عندما يفقد الموظف الهاتف الذي عليه تطبيق المصادقة. سيُوقف التحقق بخطوتين لحسابه ويُسجَّل خروجه من كل الأجهزة، ثم يمكنه الدخول بكلمة المرور وإعداده من جديد من الإعدادات ← الأمان.',
    confirmReset: 'أوقفه وسجّل خروجه',
    cancel: 'إلغاء',
    twoFactorReset: (name: string) => `أُوقف التحقق بخطوتين لـ ${name}`,
    couldNotResetTwoFactor: 'تعذّرت إعادة ضبط التحقق بخطوتين',
  },
);

function buildCreateSchema(m: (typeof messages)['en']) {
  return z.object({
    name: z.string().min(1, m.nameRequired),
    email: z.string().email(m.emailInvalid),
    password: z.string().min(10, m.passwordTooShort),
    roleId: z.string().min(1, m.chooseRole),
  });
}

export default function StaffPage() {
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
  const { data, isLoading, isError, error } = useAdminUsersQuery({
    page,
    limit,
    search,
    sort: sortParam,
  });
  const { data: roles } = useRolesQuery();
  const { showToast } = useToast();
  const m = useMessages(messages);
  const identity = useMessages(identityMessages);
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();
  const createSchema = useMemo(() => buildCreateSchema(m), [m]);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [reassigningUser, setReassigningUser] = useState<AdminUser | null>(
    null,
  );
  const [resettingUser, setResettingUser] = useState<AdminUser | null>(null);
  const { adminUser: currentUser } = useAuth();
  const resetTwoFactorMutation = useResetStaffTwoFactorMutation();

  const createMutation = useCreateAdminUserMutation();
  const activateMutation = useActivateAdminUserMutation();
  const deactivateMutation = useDeactivateAdminUserMutation();
  const roleMutation = useUpdateAdminUserRoleMutation();

  const createForm = useForm<z.infer<ReturnType<typeof buildCreateSchema>>>({
    resolver: zodResolver(createSchema),
  });

  const onCreate = createForm.handleSubmit(async (values) => {
    try {
      await createMutation.mutateAsync(values);
      showToast({ tone: 'success', title: m.accountCreated });
      setIsCreateOpen(false);
      createForm.reset();
    } catch (createError) {
      showToast({
        tone: 'danger',
        title: m.couldNotCreate,
        description: describeError(createError),
      });
    }
  });

  async function toggleActive(user: AdminUser) {
    try {
      if (user.isActive) {
        await deactivateMutation.mutateAsync(user.id);
        showToast({ tone: 'success', title: m.deactivated(user.name) });
      } else {
        await activateMutation.mutateAsync(user.id);
        showToast({ tone: 'success', title: m.activated(user.name) });
      }
    } catch (toggleError) {
      showToast({
        tone: 'danger',
        title: m.couldNotUpdateAccount,
        description: describeError(toggleError),
      });
    }
  }

  async function handleReassign(roleId: string) {
    if (!reassigningUser) return;
    try {
      await roleMutation.mutateAsync({ id: reassigningUser.id, roleId });
      showToast({ tone: 'success', title: m.roleUpdated });
      setReassigningUser(null);
    } catch (reassignError) {
      showToast({
        tone: 'danger',
        title: m.couldNotUpdateRole,
        description: describeError(reassignError),
      });
    }
  }

  async function handleResetTwoFactor() {
    if (!resettingUser) return;
    try {
      await resetTwoFactorMutation.mutateAsync(resettingUser.id);
      showToast({
        tone: 'success',
        title: m.twoFactorReset(resettingUser.name),
      });
      setResettingUser(null);
    } catch (resetError) {
      showToast({
        tone: 'danger',
        title: m.couldNotResetTwoFactor,
        description: describeError(resetError),
      });
    }
  }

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

  const roleLabel = (role: { key: string; name: string }) =>
    identity.roleName[role.key] ?? role.name;
  const roleName = (roleId: string) => {
    const role = roles?.find((candidate) => candidate.id === roleId);
    return role ? roleLabel(role) : roleId;
  };
  const roleOptions = (roles ?? []).map((role) => ({
    value: role.id,
    label: roleLabel(role),
  }));

  return (
    <div>
      <PageHeader
        title={m.title}
        description={m.description}
        action={
          <Button
            leadingIcon={<Plus className="h-4 w-4" />}
            onClick={() => setIsCreateOpen(true)}
          >
            {m.addStaff}
          </Button>
        }
      />
      <div className="mb-4">
        <Input
          placeholder={m.searchPlaceholder}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label={m.searchLabel}
          className="max-w-xs"
        />
      </div>
      <DataTable
        columns={[
          {
            key: 'name',
            header: common.fields.name,
            sortable: true,
            render: (row: AdminUser) => row.name,
          },
          {
            key: 'email',
            header: common.fields.email,
            sortable: true,
            render: (row: AdminUser) => row.email,
          },
          {
            key: 'roleId',
            header: m.role,
            render: (row: AdminUser) => roleName(row.roleId),
          },
          {
            key: 'isActive',
            header: common.fields.status,
            sortable: true,
            render: (row: AdminUser) => (
              <div className="flex flex-wrap gap-1">
                <Badge tone={row.isActive ? 'success' : 'neutral'}>
                  {row.isActive ? m.active : m.inactive}
                </Badge>
                {row.twoFactorEnabled && (
                  <Badge tone="info">{m.twoFactorOn}</Badge>
                )}
              </div>
            ),
          },
          {
            key: 'actions',
            header: '',
            align: 'right',
            render: (row: AdminUser) => (
              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  leadingIcon={<ShieldCheck className="h-4 w-4" />}
                  onClick={() => setReassigningUser(row)}
                >
                  {m.changeRole}
                </Button>
                {row.twoFactorEnabled && row.id !== currentUser?.id && (
                  <Button
                    size="sm"
                    variant="outline"
                    leadingIcon={<ShieldOff className="h-4 w-4" />}
                    onClick={() => setResettingUser(row)}
                  >
                    {m.resetTwoFactor}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant={row.isActive ? 'destructive' : 'outline'}
                  onClick={() => toggleActive(row)}
                >
                  {row.isActive ? m.deactivate : m.activate}
                </Button>
              </div>
            ),
          },
        ]}
        rows={data?.data ?? []}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        sort={sort}
        onSortChange={toggleSort}
        emptyTitle={m.noStaff}
        emptyAction={
          <Button onClick={() => setIsCreateOpen(true)}>{m.addStaff}</Button>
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

      <Dialog
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title={m.addStaff}
      >
        <form className="flex flex-col gap-4" onSubmit={onCreate} noValidate>
          <Input
            label={common.fields.name}
            errorText={createForm.formState.errors.name?.message}
            {...createForm.register('name')}
          />
          <Input
            label={common.fields.email}
            type="email"
            dir="ltr"
            errorText={createForm.formState.errors.email?.message}
            {...createForm.register('email')}
          />
          <Input
            label={m.temporaryPassword}
            type="password"
            helperText={m.passwordHelper}
            errorText={createForm.formState.errors.password?.message}
            {...createForm.register('password')}
          />
          <Select
            label={m.role}
            placeholder={m.chooseRole}
            options={roleOptions}
            errorText={createForm.formState.errors.roleId?.message}
            {...createForm.register('roleId')}
          />
          <Button
            type="submit"
            isLoading={createMutation.isPending}
            className="self-end"
          >
            {m.createAccount}
          </Button>
        </form>
      </Dialog>

      <Dialog
        open={reassigningUser !== null}
        onClose={() => setReassigningUser(null)}
        title={reassigningUser ? m.changeRoleOf(reassigningUser.name) : ''}
      >
        <div className="flex flex-col gap-4">
          <Select
            label={m.newRole}
            placeholder={m.chooseRole}
            defaultValue={reassigningUser?.roleId}
            options={roleOptions}
            onChange={(event) => handleReassign(event.target.value)}
          />
        </div>
      </Dialog>

      <Dialog
        open={resettingUser !== null}
        onClose={() => setResettingUser(null)}
        title={resettingUser ? m.resetTwoFactorOf(resettingUser.name) : ''}
        description={m.resetTwoFactorExplainer}
        footer={
          <>
            <Button variant="outline" onClick={() => setResettingUser(null)}>
              {m.cancel}
            </Button>
            <Button
              variant="destructive"
              isLoading={resetTwoFactorMutation.isPending}
              onClick={handleResetTwoFactor}
            >
              {m.confirmReset}
            </Button>
          </>
        }
      />
    </div>
  );
}
