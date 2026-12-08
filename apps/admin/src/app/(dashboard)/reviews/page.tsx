'use client';

import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Check, Star, X } from 'lucide-react';
import {
  Badge,
  Button,
  Callout,
  DataTable,
  Dialog,
  ErrorState,
  ForbiddenState,
  Textarea,
  useToast,
} from '@za/ui';
import { PageHeader } from '@/components/page-header';
import { ApiError } from '@/lib/api/client';
import {
  useModerateReviewMutation,
  usePendingReviewsQuery,
} from '@/features/reviews/api';
import type { Review } from '@/features/reviews/types';
import {
  commonMessages,
  defineMessages,
  labelFor,
  useApiErrorMessage,
  useMessages,
} from '@/lib/i18n';

const messages = defineMessages(
  {
    title: 'Reviews',
    description:
      'Moderation queue — approve or reject reviews awaiting review.',
    callout:
      "There's no endpoint for already-approved/rejected reviews — this is a moderation queue, not a full history browser.",
    starsLabel: (rating: number) => `${rating} out of 5 stars`,
    rating: 'Rating',
    review: 'Review',
    noWrittenReview: 'No written review',
    productId: 'Product ID',
    approve: 'Approve',
    reject: 'Reject',
    nothingToModerate: 'Nothing to moderate',
    nothingToModerateDescription:
      'New customer reviews will show up here for approval.',
    rejectReview: 'Reject review',
    rejectionReason: 'Rejection reason',
    reasonRequired: 'A reason is required',
    approved: 'Review approved',
    couldNotApprove: 'Could not approve review',
    rejected: 'Review rejected',
    couldNotReject: 'Could not reject review',
  },
  {
    title: 'التقييمات',
    description: 'تقييمات العملاء بانتظار مراجعتك — اقبلها أو ارفضها.',
    callout:
      'تظهر هنا التقييمات الجديدة فقط بانتظار المراجعة، وليس سجل كل التقييمات السابقة.',
    starsLabel: (rating: number) => `${rating} من 5 نجوم`,
    rating: 'التقييم',
    review: 'نص التقييم',
    noWrittenReview: 'بدون نص مكتوب',
    productId: 'معرّف المنتج',
    approve: 'قبول',
    reject: 'رفض',
    nothingToModerate: 'لا توجد تقييمات بانتظار المراجعة',
    nothingToModerateDescription: 'ستظهر هنا تقييمات العملاء الجديدة لتراجعها.',
    rejectReview: 'رفض التقييم',
    rejectionReason: 'سبب الرفض',
    reasonRequired: 'اكتب سبب الرفض',
    approved: 'تم قبول التقييم',
    couldNotApprove: 'تعذّر قبول التقييم',
    rejected: 'تم رفض التقييم',
    couldNotReject: 'تعذّر رفض التقييم',
  },
);

function buildRejectSchema(reasonRequired: string) {
  return z.object({ rejectionReason: z.string().min(1, reasonRequired) });
}

function Stars({ rating }: { rating: number }) {
  const m = useMessages(messages);
  return (
    <div
      className="flex items-center gap-0.5"
      aria-label={m.starsLabel(rating)}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          className={
            index < rating
              ? 'fill-warning-500 text-warning-500 h-4 w-4'
              : 'h-4 w-4 text-neutral-300 dark:text-neutral-700'
          }
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export default function ReviewsPage() {
  const { data: reviews, isLoading, isError, error } = usePendingReviewsQuery();
  const moderateMutation = useModerateReviewMutation();
  const { showToast } = useToast();
  const [rejectingReview, setRejectingReview] = useState<Review | null>(null);
  const m = useMessages(messages);
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();
  const rejectSchema = useMemo(() => buildRejectSchema(m.reasonRequired), [m]);

  const rejectForm = useForm<z.infer<ReturnType<typeof buildRejectSchema>>>({
    resolver: zodResolver(rejectSchema),
  });

  async function handleApprove(review: Review) {
    try {
      await moderateMutation.mutateAsync({ id: review.id, approve: true });
      showToast({ tone: 'success', title: m.approved });
    } catch (moderationError) {
      showToast({
        tone: 'danger',
        title: m.couldNotApprove,
        description: describeError(moderationError),
      });
    }
  }

  const onReject = rejectForm.handleSubmit(async (values) => {
    if (!rejectingReview) return;
    try {
      await moderateMutation.mutateAsync({
        id: rejectingReview.id,
        approve: false,
        ...values,
      });
      showToast({ tone: 'success', title: m.rejected });
      setRejectingReview(null);
      rejectForm.reset();
    } catch (moderationError) {
      showToast({
        tone: 'danger',
        title: m.couldNotReject,
        description: describeError(moderationError),
      });
    }
  });

  if (error instanceof ApiError && error.status === 403) {
    return (
      <div>
        <PageHeader title={m.title} />
        <ForbiddenState />
      </div>
    );
  }

  if (isError) {
    return <ErrorState />;
  }

  return (
    <div>
      <PageHeader title={m.title} description={m.description} />
      <Callout className="mb-4">{m.callout}</Callout>
      <DataTable
        columns={[
          {
            key: 'rating',
            header: m.rating,
            render: (row: Review) => <Stars rating={row.rating} />,
          },
          {
            key: 'body',
            header: m.review,
            render: (row: Review) =>
              row.body ?? (
                <span className="italic text-neutral-400">
                  {m.noWrittenReview}
                </span>
              ),
          },
          {
            key: 'productId',
            header: m.productId,
            render: (row: Review) => (
              <span className="font-mono text-xs">{row.productId}</span>
            ),
          },
          {
            key: 'status',
            header: common.fields.status,
            render: () => (
              <Badge tone="warning">
                {labelFor(common.reviewStatus, 'PENDING')}
              </Badge>
            ),
          },
          {
            key: 'actions',
            header: '',
            align: 'right',
            render: (row: Review) => (
              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  leadingIcon={<Check className="h-4 w-4" />}
                  onClick={() => handleApprove(row)}
                >
                  {m.approve}
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  leadingIcon={<X className="h-4 w-4" />}
                  onClick={() => setRejectingReview(row)}
                >
                  {m.reject}
                </Button>
              </div>
            ),
          },
        ]}
        rows={reviews ?? []}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        emptyTitle={m.nothingToModerate}
        emptyDescription={m.nothingToModerateDescription}
      />

      <Dialog
        open={rejectingReview !== null}
        onClose={() => setRejectingReview(null)}
        title={m.rejectReview}
      >
        <form className="flex flex-col gap-4" onSubmit={onReject} noValidate>
          <Textarea
            label={m.rejectionReason}
            errorText={rejectForm.formState.errors.rejectionReason?.message}
            {...rejectForm.register('rejectionReason')}
          />
          <Button
            type="submit"
            variant="destructive"
            isLoading={moderateMutation.isPending}
            className="self-end"
          >
            {m.rejectReview}
          </Button>
        </form>
      </Dialog>
    </div>
  );
}
