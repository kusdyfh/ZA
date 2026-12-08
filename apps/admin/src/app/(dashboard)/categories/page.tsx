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
  Select,
  Switch,
  Textarea,
  useToast,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { useTableState } from '@/lib/hooks/use-table-state';
import { catalogMessages } from '@/features/catalog-messages';
import { commonMessages, useApiErrorMessage, useMessages } from '@/lib/i18n';
import {
  type Category,
  useAllCategoriesQuery,
  useCategoriesQuery,
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useSetCategoryActiveMutation,
  useUpdateCategoryMutation,
} from '@/features/categories/api';

function buildCategorySchema(nameRequired: string) {
  return z.object({
    name: z.string().min(1, nameRequired),
    slug: z.string().optional(),
    description: z.string().optional(),
    sortOrder: z.coerce.number().int().optional(),
    parentId: z
      .string()
      .optional()
      .or(z.literal('').transform(() => undefined)),
    metaTitle: z.string().optional(),
    metaDescription: z.string().optional(),
  });
}

type CategoryFormValues = z.infer<ReturnType<typeof buildCategorySchema>>;

function CategoryForm({
  defaultValues,
  excludeId,
  onSubmit,
  isSubmitting,
}: {
  defaultValues?: Partial<CategoryFormValues>;
  excludeId?: string;
  onSubmit: (values: CategoryFormValues) => Promise<void>;
  isSubmitting: boolean;
}) {
  const { data: allCategories } = useAllCategoriesQuery();
  const c = useMessages(catalogMessages);
  const common = useMessages(commonMessages);
  const categorySchema = useMemo(
    () => buildCategorySchema(c.nameRequired),
    [c],
  );
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues,
  });

  const parentOptions = (allCategories?.data ?? [])
    .filter((category) => category.id !== excludeId)
    .map((category) => ({ value: category.id, label: category.name }));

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
        label={common.fields.slug}
        dir="ltr"
        helperText={c.slugHelper}
        {...register('slug')}
      />
      <Textarea
        label={common.fields.description}
        {...register('description')}
      />
      <Select
        label={c.parentCategory}
        placeholder={c.noParent}
        options={parentOptions}
        {...register('parentId')}
      />
      <Input label={c.sortOrder} type="number" {...register('sortOrder')} />
      <Button type="submit" isLoading={isSubmitting} className="self-end">
        {common.actions.save}
      </Button>
    </form>
  );
}

export default function CategoriesPage() {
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
  const { data, isLoading, isError } = useCategoriesQuery({
    page,
    limit,
    search,
    sort: sortParam,
  });
  const createMutation = useCreateCategoryMutation();
  const updateMutation = useUpdateCategoryMutation();
  const setActiveMutation = useSetCategoryActiveMutation();
  const deleteMutation = useDeleteCategoryMutation();
  const { showToast } = useToast();
  const c = useMessages(catalogMessages);
  const E = c.categories;
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(
    null,
  );

  async function handleCreate(values: CategoryFormValues) {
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

  async function handleUpdate(values: CategoryFormValues) {
    if (!editingCategory) return;
    try {
      await updateMutation.mutateAsync({ id: editingCategory.id, values });
      showToast({ tone: 'success', title: E.updated });
      setEditingCategory(null);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: E.couldNotUpdate,
        description: describeError(error),
      });
    }
  }

  async function handleToggleActive(category: Category) {
    try {
      await setActiveMutation.mutateAsync({
        id: category.id,
        isActive: !category.isActive,
      });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: c.couldNotChangeStatus,
        description: describeError(error),
      });
    }
  }

  async function handleDelete() {
    if (!deletingCategory) return;
    try {
      await deleteMutation.mutateAsync(deletingCategory.id);
      showToast({ tone: 'success', title: E.deleted });
      setDeletingCategory(null);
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
            render: (row: Category) => row.name,
          },
          {
            key: 'slug',
            header: common.fields.slug,
            render: (row: Category) => row.slug,
          },
          {
            key: 'sortOrder',
            header: c.sortOrder,
            sortable: true,
            align: 'right',
            render: (row: Category) => row.sortOrder ?? '—',
          },
          {
            key: 'isActive',
            header: c.active,
            render: (row: Category) => (
              <Switch
                checked={row.isActive}
                onChange={() => handleToggleActive(row)}
                label={row.isActive ? c.active : c.inactive}
              />
            ),
          },
          {
            key: 'actions',
            header: '',
            align: 'right',
            render: (row: Category) => (
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  aria-label={c.editNamed(row.name)}
                  onClick={() => setEditingCategory(row)}
                  className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={c.deleteNamed(row.name)}
                  onClick={() => setDeletingCategory(row)}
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
        size="lg"
      >
        <CategoryForm
          onSubmit={handleCreate}
          isSubmitting={createMutation.isPending}
        />
      </Dialog>

      <Dialog
        open={editingCategory !== null}
        onClose={() => setEditingCategory(null)}
        title={E.edit}
        size="lg"
      >
        {editingCategory && (
          <CategoryForm
            excludeId={editingCategory.id}
            defaultValues={{
              name: editingCategory.name,
              slug: editingCategory.slug,
              description: editingCategory.description ?? undefined,
              sortOrder: editingCategory.sortOrder ?? undefined,
              parentId: editingCategory.parentId ?? undefined,
              metaTitle: editingCategory.metaTitle ?? undefined,
              metaDescription: editingCategory.metaDescription ?? undefined,
            }}
            onSubmit={handleUpdate}
            isSubmitting={updateMutation.isPending}
          />
        )}
      </Dialog>

      <Dialog
        open={deletingCategory !== null}
        onClose={() => setDeletingCategory(null)}
        title={E.delete}
        description={
          deletingCategory ? c.deleteConfirm(deletingCategory.name) : ''
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setDeletingCategory(null)}>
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
