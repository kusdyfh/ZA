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
import {
  type CatalogMessages,
  catalogMessages,
} from '@/features/catalog-messages';
import { commonMessages, useApiErrorMessage, useMessages } from '@/lib/i18n';
import {
  type Color,
  useColorsQuery,
  useCreateColorMutation,
  useDeleteColorMutation,
  useUpdateColorMutation,
} from '@/features/colors/api';

function buildColorSchema(c: CatalogMessages) {
  return z.object({
    name: z.string().min(1, c.nameRequired),
    hexCode: z
      .string()
      .min(1, c.hexRequired)
      .regex(/^#[0-9A-Fa-f]{6}$/, c.hexInvalid),
  });
}

type ColorFormValues = z.infer<ReturnType<typeof buildColorSchema>>;

function ColorForm({
  defaultValues,
  onSubmit,
  isSubmitting,
}: {
  defaultValues?: Partial<ColorFormValues>;
  onSubmit: (values: ColorFormValues) => Promise<void>;
  isSubmitting: boolean;
}) {
  const c = useMessages(catalogMessages);
  const common = useMessages(commonMessages);
  const colorSchema = useMemo(() => buildColorSchema(c), [c]);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ColorFormValues>({
    resolver: zodResolver(colorSchema),
    defaultValues: { hexCode: '#E8567F', ...defaultValues },
  });
  const hexCode = watch('hexCode');

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
    >
      <Input
        label={common.fields.name}
        placeholder={c.colorNamePlaceholder}
        errorText={errors.name?.message}
        {...register('name')}
      />
      <div className="flex items-start gap-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
            {c.shade}
          </span>
          <input
            type="color"
            aria-label={c.pickShade}
            value={
              /^#[0-9A-Fa-f]{6}$/.test(hexCode ?? '') ? hexCode : '#000000'
            }
            onChange={(event) =>
              setValue('hexCode', event.target.value.toUpperCase(), {
                shouldValidate: true,
              })
            }
            className="h-10 w-12 cursor-pointer rounded-sm border border-neutral-300 bg-white p-1 dark:border-neutral-700 dark:bg-neutral-900"
          />
        </label>
        <div className="flex-1">
          <Input
            label={c.hexCode}
            dir="ltr"
            placeholder="#E8567F"
            errorText={errors.hexCode?.message}
            {...register('hexCode')}
          />
        </div>
      </div>
      <Button type="submit" isLoading={isSubmitting} className="self-end">
        {common.actions.save}
      </Button>
    </form>
  );
}

export default function ColorsPage() {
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
  const { data, isLoading, isError } = useColorsQuery({
    page,
    limit,
    search,
    sort: sortParam,
  });
  const createMutation = useCreateColorMutation();
  const updateMutation = useUpdateColorMutation();
  const deleteMutation = useDeleteColorMutation();
  const { showToast } = useToast();
  const c = useMessages(catalogMessages);
  const E = c.colors;
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingColor, setEditingColor] = useState<Color | null>(null);
  const [deletingColor, setDeletingColor] = useState<Color | null>(null);

  async function handleCreate(values: ColorFormValues) {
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

  async function handleUpdate(values: ColorFormValues) {
    if (!editingColor) return;
    try {
      await updateMutation.mutateAsync({ id: editingColor.id, values });
      showToast({ tone: 'success', title: E.updated });
      setEditingColor(null);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: E.couldNotUpdate,
        description: describeError(error),
      });
    }
  }

  async function handleDelete() {
    if (!deletingColor) return;
    try {
      await deleteMutation.mutateAsync(deletingColor.id);
      showToast({ tone: 'success', title: E.deleted });
      setDeletingColor(null);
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
            key: 'name',
            header: common.fields.name,
            sortable: true,
            render: (row: Color) => (
              <div className="flex items-center gap-2">
                <span
                  className="h-4 w-4 shrink-0 rounded-full border border-neutral-300 dark:border-neutral-600"
                  style={{ backgroundColor: row.hexCode }}
                  aria-hidden="true"
                />
                {row.name}
              </div>
            ),
          },
          {
            key: 'hexCode',
            header: c.hexCode,
            render: (row: Color) => row.hexCode,
          },
          {
            key: 'actions',
            header: '',
            align: 'right',
            render: (row: Color) => (
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  aria-label={c.editNamed(row.name)}
                  onClick={() => setEditingColor(row)}
                  className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={c.deleteNamed(row.name)}
                  onClick={() => setDeletingColor(row)}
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
        <ColorForm
          onSubmit={handleCreate}
          isSubmitting={createMutation.isPending}
        />
      </Dialog>

      <Dialog
        open={editingColor !== null}
        onClose={() => setEditingColor(null)}
        title={E.edit}
      >
        {editingColor && (
          <ColorForm
            defaultValues={editingColor}
            onSubmit={handleUpdate}
            isSubmitting={updateMutation.isPending}
          />
        )}
      </Dialog>

      <Dialog
        open={deletingColor !== null}
        onClose={() => setDeletingColor(null)}
        title={E.delete}
        description={deletingColor ? c.deleteConfirm(deletingColor.name) : ''}
        footer={
          <>
            <Button variant="outline" onClick={() => setDeletingColor(null)}>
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
