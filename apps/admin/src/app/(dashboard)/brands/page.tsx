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
  Textarea,
  useToast,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { useTableState } from '@/lib/hooks/use-table-state';
import { catalogMessages } from '@/features/catalog-messages';
import { commonMessages, useApiErrorMessage, useMessages } from '@/lib/i18n';
import {
  type Brand,
  useBrandsQuery,
  useCreateBrandMutation,
  useDeleteBrandMutation,
  useUpdateBrandMutation,
} from '@/features/brands/api';

function buildBrandSchema(nameRequired: string) {
  return z.object({
    name: z.string().min(1, nameRequired),
    slug: z.string().optional(),
    description: z.string().optional(),
  });
}

type BrandFormValues = z.infer<ReturnType<typeof buildBrandSchema>>;

function BrandForm({
  defaultValues,
  onSubmit,
  isSubmitting,
}: {
  defaultValues?: Partial<BrandFormValues>;
  onSubmit: (values: BrandFormValues) => Promise<void>;
  isSubmitting: boolean;
}) {
  const c = useMessages(catalogMessages);
  const common = useMessages(commonMessages);
  const brandSchema = useMemo(() => buildBrandSchema(c.nameRequired), [c]);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BrandFormValues>({
    resolver: zodResolver(brandSchema),
    defaultValues,
  });

  return (
    <form
      id="brand-form"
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
        label={common.fields.slug}
        dir="ltr"
        helperText={c.slugHelper}
        {...register('slug')}
      />
      <Textarea
        label={common.fields.description}
        {...register('description')}
      />
      <Button type="submit" isLoading={isSubmitting} className="self-end">
        {common.actions.save}
      </Button>
    </form>
  );
}

export default function BrandsPage() {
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
  const { data, isLoading, isError } = useBrandsQuery({
    page,
    limit,
    search,
    sort: sortParam,
  });
  const createMutation = useCreateBrandMutation();
  const updateMutation = useUpdateBrandMutation();
  const deleteMutation = useDeleteBrandMutation();
  const { showToast } = useToast();
  const c = useMessages(catalogMessages);
  const E = c.brands;
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [deletingBrand, setDeletingBrand] = useState<Brand | null>(null);

  async function handleCreate(values: BrandFormValues) {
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

  async function handleUpdate(values: BrandFormValues) {
    if (!editingBrand) return;
    try {
      await updateMutation.mutateAsync({ id: editingBrand.id, values });
      showToast({ tone: 'success', title: E.updated });
      setEditingBrand(null);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: E.couldNotUpdate,
        description: describeError(error),
      });
    }
  }

  async function handleDelete() {
    if (!deletingBrand) return;
    try {
      await deleteMutation.mutateAsync(deletingBrand.id);
      showToast({ tone: 'success', title: E.deleted });
      setDeletingBrand(null);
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
            render: (row: Brand) => row.name,
          },
          {
            key: 'slug',
            header: common.fields.slug,
            render: (row: Brand) => row.slug,
          },
          {
            key: 'actions',
            header: '',
            align: 'right',
            render: (row: Brand) => (
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  aria-label={c.editNamed(row.name)}
                  onClick={() => setEditingBrand(row)}
                  className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={c.deleteNamed(row.name)}
                  onClick={() => setDeletingBrand(row)}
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
        <BrandForm
          onSubmit={handleCreate}
          isSubmitting={createMutation.isPending}
        />
      </Dialog>

      <Dialog
        open={editingBrand !== null}
        onClose={() => setEditingBrand(null)}
        title={E.edit}
      >
        {editingBrand && (
          <BrandForm
            defaultValues={{
              name: editingBrand.name,
              slug: editingBrand.slug,
              description: editingBrand.description ?? undefined,
            }}
            onSubmit={handleUpdate}
            isSubmitting={updateMutation.isPending}
          />
        )}
      </Dialog>

      <Dialog
        open={deletingBrand !== null}
        onClose={() => setDeletingBrand(null)}
        title={E.delete}
        description={deletingBrand ? c.deleteConfirm(deletingBrand.name) : ''}
        footer={
          <>
            <Button variant="outline" onClick={() => setDeletingBrand(null)}>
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
