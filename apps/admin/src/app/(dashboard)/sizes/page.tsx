'use client';

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import {
  Button,
  DataTable,
  Dialog,
  ErrorState,
  Input,
  Pagination,
  useToast,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { useTableState } from '@/lib/hooks/use-table-state';
import { catalogMessages } from '@/features/catalog-messages';
import { commonMessages, useApiErrorMessage, useMessages } from '@/lib/i18n';
import {
  type Size,
  useSizesQuery,
  useCreateSizeMutation,
  useDeleteSizeMutation,
  useUpdateSizeMutation,
} from '@/features/sizes/api';

function buildSizeSchema(labelRequired: string) {
  return z.object({
    label: z.string().min(1, labelRequired),
    sortOrder: z.coerce.number().int().optional(),
  });
}

type SizeFormValues = z.infer<ReturnType<typeof buildSizeSchema>>;

function SizeForm({
  defaultValues,
  onSubmit,
  isSubmitting,
}: {
  defaultValues?: Partial<SizeFormValues>;
  onSubmit: (values: SizeFormValues) => Promise<void>;
  isSubmitting: boolean;
}) {
  const c = useMessages(catalogMessages);
  const common = useMessages(commonMessages);
  const sizeSchema = useMemo(() => buildSizeSchema(c.labelRequired), [c]);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SizeFormValues>({
    resolver: zodResolver(sizeSchema),
    defaultValues,
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
    >
      <Input
        label={c.sizeLabel}
        placeholder={c.sizeLabelPlaceholder}
        errorText={errors.label?.message}
        {...register('label')}
      />
      <Input
        label={c.sortOrder}
        type="number"
        helperText={c.sortOrderHelper}
        {...register('sortOrder')}
      />
      <Button type="submit" isLoading={isSubmitting} className="self-end">
        {common.actions.save}
      </Button>
    </form>
  );
}

export default function SizesPage() {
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
  const { data, isLoading, isError } = useSizesQuery({
    page,
    limit,
    search,
    sort: sortParam,
  });
  const createMutation = useCreateSizeMutation();
  const updateMutation = useUpdateSizeMutation();
  const deleteMutation = useDeleteSizeMutation();
  const { showToast } = useToast();
  const c = useMessages(catalogMessages);
  const E = c.sizes;
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingSize, setEditingSize] = useState<Size | null>(null);
  const [deletingSize, setDeletingSize] = useState<Size | null>(null);

  async function handleCreate(values: SizeFormValues) {
    try {
      await createMutation.mutateAsync(values);
      showToast({ tone: 'success', title: E.created });
      setIsCreateOpen(false);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: E.couldNotCreate,
        description: describeError(error),
      });
    }
  }

  async function handleUpdate(values: SizeFormValues) {
    if (!editingSize) return;
    try {
      await updateMutation.mutateAsync({ id: editingSize.id, values });
      showToast({ tone: 'success', title: E.updated });
      setEditingSize(null);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: E.couldNotUpdate,
        description: describeError(error),
      });
    }
  }

  async function handleDelete() {
    if (!deletingSize) return;
    try {
      await deleteMutation.mutateAsync(deletingSize.id);
      showToast({ tone: 'success', title: E.deleted });
      setDeletingSize(null);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: E.couldNotDelete,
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
        title={E.title}
        description={E.description}
        action={
          <Button
            leadingIcon={<Plus className="h-4 w-4" />}
            onClick={() => setIsCreateOpen(true)}
          >
            {E.add}
          </Button>
        }
      />
      <div className="mb-4 max-w-xs">
        <Input
          placeholder={E.searchPlaceholder}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label={E.searchLabel}
        />
      </div>
      <DataTable
        columns={[
          {
            key: 'label',
            header: c.sizeLabel,
            sortable: true,
            render: (row: Size) => row.label,
          },
          {
            key: 'sortOrder',
            header: c.sortOrder,
            sortable: true,
            align: 'right',
            render: (row: Size) => row.sortOrder ?? '—',
          },
          {
            key: 'actions',
            header: '',
            align: 'right',
            render: (row: Size) => (
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  aria-label={c.editNamed(row.label)}
                  onClick={() => setEditingSize(row)}
                  className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={c.deleteNamed(row.label)}
                  onClick={() => setDeletingSize(row)}
                  className="hover:bg-danger-500/10 hover:text-danger-500 rounded-md p-1.5 text-neutral-500 dark:text-neutral-400"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ),
          },
        ]}
        rows={data?.data ?? []}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        sort={sort}
        onSortChange={toggleSort}
        emptyTitle={E.empty}
        emptyDescription={E.emptyDescription}
        emptyAction={
          <Button onClick={() => setIsCreateOpen(true)}>{E.add}</Button>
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
        title={E.add}
      >
        <SizeForm
          onSubmit={handleCreate}
          isSubmitting={createMutation.isPending}
        />
      </Dialog>

      <Dialog
        open={editingSize !== null}
        onClose={() => setEditingSize(null)}
        title={E.edit}
      >
        {editingSize && (
          <SizeForm
            defaultValues={{
              label: editingSize.label,
              sortOrder: editingSize.sortOrder ?? undefined,
            }}
            onSubmit={handleUpdate}
            isSubmitting={updateMutation.isPending}
          />
        )}
      </Dialog>

      <Dialog
        open={deletingSize !== null}
        onClose={() => setDeletingSize(null)}
        title={E.delete}
        description={deletingSize ? c.deleteConfirm(deletingSize.label) : ''}
        footer={
          <>
            <Button variant="outline" onClick={() => setDeletingSize(null)}>
              {common.actions.cancel}
            </Button>
            <Button
              variant="destructive"
              isLoading={deleteMutation.isPending}
              onClick={handleDelete}
            >
              {common.actions.delete}
            </Button>
          </>
        }
      />
    </div>
  );
}
