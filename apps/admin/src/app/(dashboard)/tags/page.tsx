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
  type Tag,
  useTagsQuery,
  useCreateTagMutation,
  useDeleteTagMutation,
  useUpdateTagMutation,
} from '@/features/tags/api';

function buildTagSchema(nameRequired: string) {
  return z.object({
    name: z.string().min(1, nameRequired),
    slug: z.string().optional(),
  });
}

type TagFormValues = z.infer<ReturnType<typeof buildTagSchema>>;

function TagForm({
  defaultValues,
  onSubmit,
  isSubmitting,
}: {
  defaultValues?: Partial<TagFormValues>;
  onSubmit: (values: TagFormValues) => Promise<void>;
  isSubmitting: boolean;
}) {
  const c = useMessages(catalogMessages);
  const common = useMessages(commonMessages);
  const tagSchema = useMemo(() => buildTagSchema(c.nameRequired), [c]);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TagFormValues>({
    resolver: zodResolver(tagSchema),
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
        label={common.fields.slug}
        dir="ltr"
        helperText={c.slugHelper}
        {...register('slug')}
      />
      <Button type="submit" isLoading={isSubmitting} className="self-end">
        {common.actions.save}
      </Button>
    </form>
  );
}

export default function TagsPage() {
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
  const { data, isLoading, isError } = useTagsQuery({
    page,
    limit,
    search,
    sort: sortParam,
  });
  const createMutation = useCreateTagMutation();
  const updateMutation = useUpdateTagMutation();
  const deleteMutation = useDeleteTagMutation();
  const { showToast } = useToast();
  const c = useMessages(catalogMessages);
  const E = c.tags;
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<Tag | null>(null);
  const [deletingTag, setDeletingTag] = useState<Tag | null>(null);

  async function handleCreate(values: TagFormValues) {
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

  async function handleUpdate(values: TagFormValues) {
    if (!editingTag) return;
    try {
      await updateMutation.mutateAsync({ id: editingTag.id, values });
      showToast({ tone: 'success', title: E.updated });
      setEditingTag(null);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: E.couldNotUpdate,
        description: describeError(error),
      });
    }
  }

  async function handleDelete() {
    if (!deletingTag) return;
    try {
      await deleteMutation.mutateAsync(deletingTag.id);
      showToast({ tone: 'success', title: E.deleted });
      setDeletingTag(null);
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
            render: (row: Tag) => row.name,
          },
          {
            key: 'slug',
            header: common.fields.slug,
            render: (row: Tag) => row.slug,
          },
          {
            key: 'actions',
            header: '',
            align: 'right',
            render: (row: Tag) => (
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  aria-label={c.editNamed(row.name)}
                  onClick={() => setEditingTag(row)}
                  className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={c.deleteNamed(row.name)}
                  onClick={() => setDeletingTag(row)}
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
        <TagForm
          onSubmit={handleCreate}
          isSubmitting={createMutation.isPending}
        />
      </Dialog>

      <Dialog
        open={editingTag !== null}
        onClose={() => setEditingTag(null)}
        title={E.edit}
      >
        {editingTag && (
          <TagForm
            defaultValues={editingTag}
            onSubmit={handleUpdate}
            isSubmitting={updateMutation.isPending}
          />
        )}
      </Dialog>

      <Dialog
        open={deletingTag !== null}
        onClose={() => setDeletingTag(null)}
        title={E.delete}
        description={deletingTag ? c.deleteConfirm(deletingTag.name) : ''}
        footer={
          <>
            <Button variant="outline" onClick={() => setDeletingTag(null)}>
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
