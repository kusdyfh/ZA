'use client';

import { useState } from 'react';
import { Button, Callout, Checkbox, Spinner, useToast } from '@za/ui';
import { useTagsQuery } from '@/features/tags/api';
import { useSetProductTagsMutation } from '@/features/products/api';
import { productMessages } from '@/features/products/messages';
import { useApiErrorMessage, useMessages } from '@/lib/i18n';

export function TagsTab({ productId }: { productId: string }) {
  const { data: tags, isLoading } = useTagsQuery({ limit: 100 });
  const setTagsMutation = useSetProductTagsMutation();
  const { showToast } = useToast();
  const m = useMessages(productMessages).tags;
  const describeError = useApiErrorMessage();
  const [selected, setSelected] = useState<Set<string>>(new Set());

  function toggle(tagId: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(tagId)) {
        next.delete(tagId);
      } else {
        next.add(tagId);
      }
      return next;
    });
  }

  async function handleSave() {
    try {
      await setTagsMutation.mutateAsync({
        id: productId,
        tagIds: Array.from(selected),
      });
      showToast({ tone: 'success', title: m.saved });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotSave,
        description: describeError(error),
      });
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Callout tone="warning">{m.callout}</Callout>
      <div className="flex flex-wrap gap-4">
        {(tags?.data ?? []).map((tag) => (
          <Checkbox
            key={tag.id}
            label={tag.name}
            checked={selected.has(tag.id)}
            onChange={() => toggle(tag.id)}
          />
        ))}
        {(tags?.data ?? []).length === 0 && (
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {m.noTags}
          </p>
        )}
      </div>
      <Button
        className="self-end"
        isLoading={setTagsMutation.isPending}
        onClick={handleSave}
      >
        {m.save}
      </Button>
    </div>
  );
}
