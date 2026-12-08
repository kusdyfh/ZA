'use client';

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Pencil, Plus } from 'lucide-react';
import {
  Badge,
  Button,
  Checkbox,
  DataTable,
  Dialog,
  ErrorState,
  Input,
  useToast,
} from '@za/ui';
import {
  type Warehouse,
  useCreateWarehouseMutation,
  useUpdateWarehouseMutation,
  useWarehousesQuery,
} from '@/features/inventory/api';
import { commonMessages, useApiErrorMessage, useMessages } from '@/lib/i18n';
import { inventoryMessages } from './inventory-messages';

type InventoryMessages = (typeof inventoryMessages)['en'];

function buildSchemas(m: InventoryMessages) {
  const updateSchema = z.object({
    name: z.string().min(1, m.nameRequired),
    code: z.string().min(1, m.codeRequired),
  });
  return {
    updateSchema,
    createSchema: updateSchema.extend({ isDefault: z.boolean().optional() }),
  };
}

type Schemas = ReturnType<typeof buildSchemas>;

export function WarehousesTab() {
  const { data: warehouses, isLoading, isError } = useWarehousesQuery();
  const createMutation = useCreateWarehouseMutation();
  const updateMutation = useUpdateWarehouseMutation();
  const { showToast } = useToast();
  const m = useMessages(inventoryMessages);
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();
  const { createSchema, updateSchema } = useMemo(() => buildSchemas(m), [m]);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<Warehouse | null>(
    null,
  );

  const createForm = useForm<z.infer<Schemas['createSchema']>>({
    resolver: zodResolver(createSchema),
  });
  const updateForm = useForm<z.infer<Schemas['updateSchema']>>({
    resolver: zodResolver(updateSchema),
  });

  const onCreate = createForm.handleSubmit(async (values) => {
    try {
      await createMutation.mutateAsync(values);
      showToast({ tone: 'success', title: m.warehouseCreated });
      setIsCreateOpen(false);
      createForm.reset();
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotCreateWarehouse,
        description: describeError(error),
      });
    }
  });

  const onUpdate = updateForm.handleSubmit(async (values) => {
    if (!editingWarehouse) return;
    try {
      await updateMutation.mutateAsync({ id: editingWarehouse.id, values });
      showToast({ tone: 'success', title: m.warehouseUpdated });
      setEditingWarehouse(null);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotUpdateWarehouse,
        description: describeError(error),
      });
    }
  });

  if (isError) {
    return <ErrorState />;
  }

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Button
          leadingIcon={<Plus className="h-4 w-4" />}
          onClick={() => setIsCreateOpen(true)}
        >
          {m.addWarehouse}
        </Button>
      </div>
      <DataTable
        columns={[
          {
            key: 'name',
            header: common.fields.name,
            render: (row: Warehouse) => row.name,
          },
          { key: 'code', header: m.code, render: (row: Warehouse) => row.code },
          {
            key: 'isDefault',
            header: m.default,
            render: (row: Warehouse) =>
              row.isDefault ? <Badge tone="success">{m.default}</Badge> : null,
          },
          {
            key: 'actions',
            header: '',
            align: 'right',
            render: (row: Warehouse) => (
              <button
                type="button"
                aria-label={m.editNamed(row.name)}
                onClick={() => {
                  setEditingWarehouse(row);
                  updateForm.reset({ name: row.name, code: row.code });
                }}
                className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
            ),
          },
        ]}
        rows={warehouses ?? []}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        emptyTitle={m.noWarehouses}
        emptyDescription={m.noWarehousesDescription}
        emptyAction={
          <Button onClick={() => setIsCreateOpen(true)}>
            {m.addWarehouse}
          </Button>
        }
      />

      <Dialog
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title={m.addWarehouse}
      >
        <form className="flex flex-col gap-4" onSubmit={onCreate} noValidate>
          <Input
            label={common.fields.name}
            errorText={createForm.formState.errors.name?.message}
            {...createForm.register('name')}
          />
          <Input
            label={m.code}
            dir="ltr"
            errorText={createForm.formState.errors.code?.message}
            {...createForm.register('code')}
          />
          <Checkbox
            label={m.setAsDefault}
            {...createForm.register('isDefault')}
          />
          <Button
            type="submit"
            isLoading={createMutation.isPending}
            className="self-end"
          >
            {common.actions.save}
          </Button>
        </form>
      </Dialog>

      <Dialog
        open={editingWarehouse !== null}
        onClose={() => setEditingWarehouse(null)}
        title={m.editWarehouse}
      >
        <form className="flex flex-col gap-4" onSubmit={onUpdate} noValidate>
          <Input
            label={common.fields.name}
            errorText={updateForm.formState.errors.name?.message}
            {...updateForm.register('name')}
          />
          <Input
            label={m.code}
            dir="ltr"
            errorText={updateForm.formState.errors.code?.message}
            {...updateForm.register('code')}
          />
          <Button
            type="submit"
            isLoading={updateMutation.isPending}
            className="self-end"
          >
            {common.actions.save}
          </Button>
        </form>
      </Dialog>
    </div>
  );
}
