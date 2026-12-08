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
  useCreateShippingZoneMutation,
  useShippingZonesQuery,
  useUpdateShippingZoneMutation,
} from '@/features/shipping/api';
import type { ShippingZone } from '@/features/shipping/types';
import { shippingMessages } from '@/features/shipping/messages';
import {
  commonMessages,
  labelFor,
  useApiErrorMessage,
  useMessages,
} from '@/lib/i18n';

function buildZoneSchema(m: (typeof shippingMessages)['en']) {
  return z.object({
    name: z.string().min(1, m.nameRequired),
    governorates: z.string().min(1, m.governoratesRequired),
    isActive: z.boolean().optional(),
  });
}

type ZoneFormValues = z.infer<ReturnType<typeof buildZoneSchema>>;

function toGovernoratesArray(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function ZoneForm({
  defaultValues,
  showActiveToggle,
  onSubmit,
  isSubmitting,
}: {
  defaultValues?: Partial<ZoneFormValues>;
  showActiveToggle?: boolean;
  onSubmit: (values: ZoneFormValues) => Promise<void>;
  isSubmitting: boolean;
}) {
  const m = useMessages(shippingMessages);
  const common = useMessages(commonMessages);
  const zoneSchema = useMemo(() => buildZoneSchema(m), [m]);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ZoneFormValues>({
    resolver: zodResolver(zoneSchema),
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
        errorText={errors.name?.message}
        {...register('name')}
      />
      <Input
        label={m.governorates}
        dir="ltr"
        placeholder={m.governoratesPlaceholder}
        helperText={m.governoratesHelper}
        errorText={errors.governorates?.message}
        {...register('governorates')}
      />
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

export default function ShippingZonesPage() {
  const { data: zones, isLoading, isError } = useShippingZonesQuery();
  const createMutation = useCreateShippingZoneMutation();
  const updateMutation = useUpdateShippingZoneMutation();
  const { showToast } = useToast();
  const m = useMessages(shippingMessages);
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<ShippingZone | null>(null);

  async function handleCreate(values: ZoneFormValues) {
    try {
      await createMutation.mutateAsync({
        name: values.name,
        governorates: toGovernoratesArray(values.governorates),
      });
      showToast({ tone: 'success', title: m.zoneCreated });
      setIsCreateOpen(false);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotCreateZone,
        description: describeError(error),
      });
    }
  }

  async function handleUpdate(values: ZoneFormValues) {
    if (!editingZone) return;
    try {
      await updateMutation.mutateAsync({
        id: editingZone.id,
        values: {
          name: values.name,
          governorates: toGovernoratesArray(values.governorates),
          isActive: values.isActive,
        },
      });
      showToast({ tone: 'success', title: m.zoneUpdated });
      setEditingZone(null);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotUpdateZone,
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
        title={m.zonesTitle}
        description={m.zonesDescription}
        action={
          <Button
            leadingIcon={<Plus className="h-4 w-4" />}
            onClick={() => setIsCreateOpen(true)}
          >
            {m.addZone}
          </Button>
        }
      />
      <DataTable
        columns={[
          {
            key: 'name',
            header: common.fields.name,
            render: (row: ShippingZone) => row.name,
          },
          {
            key: 'governorates',
            header: m.governorates,
            render: (row: ShippingZone) =>
              row.governorates
                .map((name) => labelFor(common.governorate, name))
                .join(common.listSeparator),
          },
          {
            key: 'isActive',
            header: common.fields.status,
            render: (row: ShippingZone) => (
              <Badge tone={row.isActive ? 'success' : 'neutral'}>
                {row.isActive ? m.active : m.inactive}
              </Badge>
            ),
          },
          {
            key: 'actions',
            header: '',
            align: 'right',
            render: (row: ShippingZone) => (
              <button
                type="button"
                aria-label={m.editNamed(row.name)}
                onClick={() => setEditingZone(row)}
                className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
            ),
          },
        ]}
        rows={zones ?? []}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        emptyTitle={m.noZones}
        emptyDescription={m.noZonesDescription}
        emptyAction={
          <Button onClick={() => setIsCreateOpen(true)}>{m.addZone}</Button>
        }
      />

      <Dialog
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title={m.addShippingZone}
      >
        <ZoneForm
          onSubmit={handleCreate}
          isSubmitting={createMutation.isPending}
        />
      </Dialog>

      <Dialog
        open={editingZone !== null}
        onClose={() => setEditingZone(null)}
        title={m.editShippingZone}
      >
        {editingZone && (
          <ZoneForm
            defaultValues={{
              name: editingZone.name,
              governorates: editingZone.governorates.join(', '),
              isActive: editingZone.isActive,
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
