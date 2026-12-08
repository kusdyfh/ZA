'use client';

import { useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Plus, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  ForbiddenState,
  Input,
  Skeleton,
  Textarea,
  useToast,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ApiError } from '@/lib/api/client';
import {
  useCmsPageQuery,
  useSetCmsPagePublishedMutation,
  useUpsertCmsPageMutation,
} from '@/features/cms/api';
import { cmsMessages } from '@/features/cms/messages';
import {
  commonMessages,
  labelFor,
  useApiErrorMessage,
  useMessages,
} from '@/lib/i18n';

function buildFormSchema(m: (typeof cmsMessages)['en']) {
  return z.object({
    title: z.string().min(1, m.titleRequired),
    content: z.string(),
    metaTitle: z.string().optional(),
    metaDescription: z.string().optional(),
    ogImageUrl: z.string().optional(),
    faqItems: z.array(
      z.object({
        question: z.string().min(1, m.required),
        answer: z.string().min(1, m.required),
      }),
    ),
  });
}

type FormValues = z.infer<ReturnType<typeof buildFormSchema>>;

export default function CmsPageEditPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const {
    data: page,
    isLoading,
    isError,
    error,
  } = useCmsPageQuery(params.slug);
  const upsertMutation = useUpsertCmsPageMutation();
  const setPublishedMutation = useSetCmsPagePublishedMutation();
  const { showToast } = useToast();
  const isFaqPage = params.slug === 'faq';
  const m = useMessages(cmsMessages);
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();
  const formSchema = useMemo(() => buildFormSchema(m), [m]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { title: '', content: '', faqItems: [] },
  });

  const faqFields = useFieldArray({ control, name: 'faqItems' });

  useEffect(() => {
    if (page) {
      reset({
        title: page.title,
        content: page.content,
        metaTitle: page.metaTitle ?? '',
        metaDescription: page.metaDescription ?? '',
        ogImageUrl: page.ogImageUrl ?? '',
        faqItems: page.faqItems ?? [],
      });
    }
  }, [page, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await upsertMutation.mutateAsync({
        slug: params.slug,
        title: values.title,
        content: values.content,
        faqItems: isFaqPage ? values.faqItems : undefined,
        metaTitle: values.metaTitle || undefined,
        metaDescription: values.metaDescription || undefined,
        ogImageUrl: values.ogImageUrl || undefined,
      });
      showToast({ tone: 'success', title: m.pageSaved });
    } catch (saveError) {
      showToast({
        tone: 'danger',
        title: m.couldNotSave,
        description: describeError(saveError),
      });
    }
  });

  async function togglePublished() {
    if (!page) return;
    try {
      await setPublishedMutation.mutateAsync({
        slug: params.slug,
        published: page.status !== 'PUBLISHED',
      });
      showToast({
        tone: 'success',
        title:
          page.status === 'PUBLISHED' ? m.pageUnpublished : m.pagePublished,
      });
    } catch (publishError) {
      showToast({
        tone: 'danger',
        title: m.couldNotChangePublish,
        description: describeError(publishError),
      });
    }
  }

  if (error instanceof ApiError && error.status === 403) {
    return (
      <div>
        <PageHeader title={m.editPage} />
        <ForbiddenState />
      </div>
    );
  }

  if (isError) {
    return <ErrorState />;
  }

  if (isLoading || !page) {
    return (
      <div>
        <PageHeader title={m.editPage} />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={page.title}
        description={m.slugLabel(page.slug)}
        action={
          <div className="flex items-center gap-3">
            <Badge tone={page.status === 'PUBLISHED' ? 'success' : 'neutral'}>
              {labelFor(m.status, page.status)}
            </Badge>
            <Button
              variant="outline"
              isLoading={setPublishedMutation.isPending}
              onClick={togglePublished}
            >
              {page.status === 'PUBLISHED' ? m.unpublish : m.publish}
            </Button>
            <Button variant="ghost" onClick={() => router.push('/cms')}>
              {m.backToCms}
            </Button>
          </div>
        }
      />

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{m.content}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Input
              label={m.pageTitle}
              errorText={errors.title?.message}
              {...register('title')}
            />
            {!isFaqPage && (
              <Textarea
                label={m.body}
                rows={10}
                helperText={m.bodyHelper}
                {...register('content')}
              />
            )}
          </CardContent>
        </Card>

        {isFaqPage && (
          <Card>
            <CardHeader>
              <CardTitle>{m.questions}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {faqFields.fields.map((field, index) => (
                <div
                  key={field.id}
                  className="flex flex-col gap-2 rounded-md border border-neutral-200 p-3 dark:border-neutral-800"
                >
                  <div className="flex items-start gap-2">
                    <div className="flex-1">
                      <Input
                        label={m.question}
                        errorText={errors.faqItems?.[index]?.question?.message}
                        {...register(`faqItems.${index}.question` as const)}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="mt-6"
                      onClick={() => faqFields.remove(index)}
                      aria-label={m.removeQuestion(index + 1)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                  <Textarea
                    label={m.answer}
                    rows={2}
                    errorText={errors.faqItems?.[index]?.answer?.message}
                    {...register(`faqItems.${index}.answer` as const)}
                  />
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                leadingIcon={<Plus className="h-4 w-4" />}
                onClick={() => faqFields.append({ question: '', answer: '' })}
                className="self-start"
              >
                {m.addQuestion}
              </Button>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>{m.seo}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Input label={m.metaTitle} {...register('metaTitle')} />
            <Textarea
              label={m.metaDescription}
              rows={2}
              {...register('metaDescription')}
            />
            <Input label={m.ogImage} dir="ltr" {...register('ogImageUrl')} />
          </CardContent>
        </Card>

        <Button
          type="submit"
          isLoading={upsertMutation.isPending}
          className="self-end"
        >
          {common.actions.saveChanges}
        </Button>
      </form>
    </div>
  );
}
