'use client';

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  Button,
  Callout,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Spinner,
  Text,
  Textarea,
  useToast,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import {
  type Collection,
  useCollectionProductsQuery,
  useCreateCollectionMutation,
  useDeleteCollectionMutation,
  useSetCollectionActiveMutation,
  useSetCollectionProductsMutation,
  useUpdateCollectionMutation,
} from '@/features/collections/api';
import { catalogMessages } from '@/features/catalog-messages';
import { commonMessages, useApiErrorMessage, useMessages } from '@/lib/i18n';

function buildCollectionSchema(nameRequired: string) {
  return z.object({
    name: z.string().min(1, nameRequired),
    slug: z.string().optional(),
    description: z.string().optional(),
    startsAt: z.string().optional(),
    endsAt: z.string().optional(),
  });
}

type CollectionFormValues = z.infer<ReturnType<typeof buildCollectionSchema>>;

function useCollectionCopy() {
  const c = useMessages(catalogMessages);
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();
  const collectionSchema = useMemo(
    () => buildCollectionSchema(c.nameRequired),
    [c],
  );
  return { c, m: c.collections, common, describeError, collectionSchema };
}

function CreateCollectionCard({
  onCreated,
}: {
  onCreated: (collection: Collection) => void;
}) {
  const createMutation = useCreateCollectionMutation();
  const { showToast } = useToast();
  const { c, m, common, describeError, collectionSchema } = useCollectionCopy();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CollectionFormValues>({
    resolver: zodResolver(collectionSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const created = await createMutation.mutateAsync(values);
      showToast({
        tone: 'success',
        title: m.created,
        description: m.createdId(created.id),
      });
      onCreated(created);
      reset();
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotCreate,
        description: describeError(error),
      });
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{m.createTitle}</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label={m.startsAt} type="date" {...register('startsAt')} />
            <Input label={m.endsAt} type="date" {...register('endsAt')} />
          </div>
          <Button
            type="submit"
            isLoading={createMutation.isPending}
            className="self-end"
          >
            {common.actions.create}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function ManageCollectionCard({ initialId }: { initialId: string }) {
  const [collectionId, setCollectionId] = useState(initialId);
  const [lookupId, setLookupId] = useState(initialId || null);
  const { showToast } = useToast();
  const { c, m, common, describeError, collectionSchema } = useCollectionCopy();
  const couldNotChangeStatus = c.couldNotChangeStatus;

  const productsQuery = useCollectionProductsQuery(
    lookupId ?? '',
    Boolean(lookupId),
  );
  const updateMutation = useUpdateCollectionMutation();
  const setActiveMutation = useSetCollectionActiveMutation();
  const setProductsMutation = useSetCollectionProductsMutation();
  const deleteMutation = useDeleteCollectionMutation();

  const { register, handleSubmit } = useForm<CollectionFormValues>({
    resolver: zodResolver(collectionSchema.partial()),
  });
  const [productIdsText, setProductIdsText] = useState('');

  const onUpdate = handleSubmit(async (values) => {
    if (!lookupId) return;
    try {
      await updateMutation.mutateAsync({ id: lookupId, values });
      showToast({ tone: 'success', title: m.updated });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotUpdate,
        description: describeError(error),
      });
    }
  });

  async function handleSetActive(isActive: boolean) {
    if (!lookupId) return;
    try {
      await setActiveMutation.mutateAsync({ id: lookupId, isActive });
      showToast({
        tone: 'success',
        title: isActive ? m.activated : m.deactivated,
      });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: couldNotChangeStatus,
        description: describeError(error),
      });
    }
  }

  async function handleSetProducts() {
    if (!lookupId) return;
    const productIds = productIdsText
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    try {
      await setProductsMutation.mutateAsync({ id: lookupId, productIds });
      showToast({ tone: 'success', title: m.productsUpdated });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotUpdateProducts,
        description: describeError(error),
      });
    }
  }

  async function handleDelete() {
    if (!lookupId) return;
    try {
      await deleteMutation.mutateAsync(lookupId);
      showToast({ tone: 'success', title: m.deleted });
      setLookupId(null);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotDelete,
        description: describeError(error),
      });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{m.manageTitle}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <Callout>{m.manageCallout}</Callout>
        <div className="flex items-end gap-3">
          <Input
            label={m.collectionId}
            dir="ltr"
            value={collectionId}
            onChange={(event) => setCollectionId(event.target.value)}
            className="flex-1"
          />
          <Button
            variant="outline"
            onClick={() => setLookupId(collectionId || null)}
          >
            {m.load}
          </Button>
        </div>

        {lookupId && (
          <>
            <div>
              <Text size="sm" muted>
                {m.productsInCollection}
              </Text>
              {productsQuery.isLoading && <Spinner className="mt-2" />}
              {productsQuery.isError && (
                <Text size="sm" className="text-danger-500 mt-2">
                  {m.couldNotLoad}
                </Text>
              )}
              {productsQuery.data && (
                <ul className="mt-2 list-inside list-disc text-sm text-neutral-700 dark:text-neutral-300">
                  {productsQuery.data.length === 0 && <li>{m.noProducts}</li>}
                  {productsQuery.data.map((product) => (
                    <li key={product.id}>
                      {product.name} ({product.sku})
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <form
              className="flex flex-col gap-4 border-t border-neutral-200 pt-4 dark:border-neutral-800"
              onSubmit={onUpdate}
              noValidate
            >
              <Text size="sm" muted>
                {m.updateFields}
              </Text>
              <Input label={common.fields.name} {...register('name')} />
              <Input
                label={common.fields.slug}
                dir="ltr"
                {...register('slug')}
              />
              <Textarea
                label={common.fields.description}
                {...register('description')}
              />
              <Button
                type="submit"
                isLoading={updateMutation.isPending}
                className="self-end"
              >
                {m.saveFields}
              </Button>
            </form>

            <div className="flex flex-wrap gap-2 border-t border-neutral-200 pt-4 dark:border-neutral-800">
              <Button
                variant="outline"
                onClick={() => handleSetActive(true)}
                isLoading={setActiveMutation.isPending}
              >
                {m.activate}
              </Button>
              <Button
                variant="outline"
                onClick={() => handleSetActive(false)}
                isLoading={setActiveMutation.isPending}
              >
                {m.deactivate}
              </Button>
              <Button
                variant="destructive"
                onClick={handleDelete}
                isLoading={deleteMutation.isPending}
              >
                {m.deleteCollection}
              </Button>
            </div>

            <div className="flex flex-col gap-3 border-t border-neutral-200 pt-4 dark:border-neutral-800">
              <Textarea
                label={m.productIds}
                dir="ltr"
                value={productIdsText}
                onChange={(event) => setProductIdsText(event.target.value)}
              />
              <Button
                onClick={handleSetProducts}
                isLoading={setProductsMutation.isPending}
                className="self-end"
              >
                {m.setProducts}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function CollectionsPage() {
  const [lastCreatedId, setLastCreatedId] = useState('');
  const m = useMessages(catalogMessages).collections;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={m.title} description={m.description} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <CreateCollectionCard
          onCreated={(collection) => setLastCreatedId(collection.id)}
        />
        <ManageCollectionCard key={lastCreatedId} initialId={lastCreatedId} />
      </div>
    </div>
  );
}
