'use client';

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Plus, Pencil } from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  Dialog,
  ErrorState,
  Input,
  Switch,
  useToast,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import {
  useCreateShippingMethodMutation,
  useShippingMethodsQuery,
  useUpdateShippingMethodMutation,
} from '@/features/shipping/api';
import type { ShippingMethod } from '@/features/shipping/types';
import { shippingMessages } from '@/features/shipping/messages';
import { commonMessages, useApiErrorMessage, useMessages } from '@/lib/i18n';

function buildMethodSchema(m: (typeof shippingMessages)['en']) {
  return z.object({
    name: z.string().min(1, m.nameRequired),
    minDays: z.coerce.number().int().min(0, m.zeroOrMore),
    maxDays: z.coerce.number().int().min(0, m.zeroOrMore),
    isActive: z.boolean().optional(),
  });
}

type MethodFormValues = z.infer<ReturnType<typeof buildMethodSchema>>;

function MethodForm({
  defaultValues,
  showActiveToggle,
  onSubmit,
  isSubmitting,
}: {
  defaultValues?: Partial<MethodFormValues>;
  showActiveToggle?: boolean;
  onSubmit: (values: MethodFormValues) => Promise<void>;
  isSubmitting: boolean;
}) {
  const m = useMessages(shippingMessages);
  const common = useMessages(commonMessages);
  const methodSchema = useMemo(() => buildMethodSchema(m), [m]);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<MethodFormValues>({
    resolver: zodResolver(methodSchema),
    defaultValues,
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
    >
      <Input
        label={common.fields.name}
        placeholder={m.methodPlaceholder}
        errorText={errors.name?.message}
        {...register('name')}
      />
      <div className="grid grid-cols-2 gap-4">
        <Input
          label={m.minDays}
          type="number"
          errorText={errors.minDays?.message}
          {...register('minDays')}
        />
        <Input
          label={m.maxDays}
          type="number"
          errorText={errors.maxDays?.message}
          {...register('maxDays')}
        />
      </div>
      {showActiveToggle && (
        <Switch
          label={m.active}
          checked={watch('isActive') ?? true}
          onChange={(checked) => setValue('isActive', checked)}
        />
      )}
      <Button type="submit" isLoading={isSubmitting} className="self-end">
        {common.actions.save}
      </Button>
    </form>
  );
}

export default function ShippingMethodsPage() {
  const { data: methods, isLoading, isError } = useShippingMethodsQuery();
  const createMutation = useCreateShippingMethodMutation();
  const updateMutation = useUpdateShippingMethodMutation();
  const { showToast } = useToast();
  const m = useMessages(shippingMessages);
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState<ShippingMethod | null>(
    null,
  );

  async function handleCreate(values: MethodFormValues) {
    try {
      await createMutation.mutateAsync(values);
      showToast({ tone: 'success', title: m.methodCreated });
      setIsCreateOpen(false);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotCreateMethod,
        description: describeError(error),
      });
    }
  }

  async function handleUpdate(values: MethodFormValues) {
    if (!editingMethod) return;
    try {
      await updateMutation.mutateAsync({ id: editingMethod.id, values });
      showToast({ tone: 'success', title: m.methodUpdated });
      setEditingMethod(null);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotUpdateMethod,
        description: describeError(error),
      });
    }
  }

  if (isError) {
    return <ErrorState />;
  }

  return (
    <div>
      <PageHeader
        title={m.methodsTitle}
        description={m.methodsDescription}
        action={
          <Button
            leadingIcon={<Plus className="h-4 w-4" />}
            onClick={() => setIsCreateOpen(true)}
          >
            {m.addMethod}
          </Button>
        }
      />
      <DataTable
        columns={[
          {
            key: 'name',
            header: common.fields.name,
            render: (row: ShippingMethod) => row.name,
          },
          {
            key: 'days',
            header: m.estimatedDelivery,
            render: (row: ShippingMethod) =>
              m.businessDays(row.minDays, row.maxDays),
          },
          {
            key: 'isActive',
            header: common.fields.status,
            render: (row: ShippingMethod) => (
              <Badge tone={row.isActive ? 'success' : 'neutral'}>
                {row.isActive ? m.active : m.inactive}
              </Badge>
            ),
          },
          {
            key: 'actions',
            header: '',
            align: 'right',
            render: (row: ShippingMethod) => (
              <button
                type="button"
                aria-label={m.editNamed(row.name)}
                onClick={() => setEditingMethod(row)}
                className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
            ),
          },
        ]}
        rows={methods ?? []}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        emptyTitle={m.noMethods}
        emptyDescription={m.noMethodsDescription}
        emptyAction={
          <Button onClick={() => setIsCreateOpen(true)}>{m.addMethod}</Button>
        }
      />

      <Dialog
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title={m.addShippingMethod}
      >
        <MethodForm
          onSubmit={handleCreate}
          isSubmitting={createMutation.isPending}
        />
      </Dialog>

      <Dialog
        open={editingMethod !== null}
        onClose={() => setEditingMethod(null)}
        title={m.editShippingMethod}
      >
        {editingMethod && (
          <MethodForm
            defaultValues={{
              name: editingMethod.name,
              minDays: editingMethod.minDays,
              maxDays: editingMethod.maxDays,
              isActive: editingMethod.isActive,
            }}
            showActiveToggle
            onSubmit={handleUpdate}
            isSubmitting={updateMutation.isPending}
          />
        )}
      </Dialog>
    </div>
  );
}
