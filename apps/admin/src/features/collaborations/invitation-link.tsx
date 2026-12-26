'use client';

import Link from 'next/link';
import { Copy } from 'lucide-react';
import { Button, Card, Text } from '@za/ui';
import { useMessages } from '@/lib/i18n';
import { collaborationMessages } from './messages';
import { useCopy } from './use-copy';

const STOREFRONT_URL = (
  process.env.NEXT_PUBLIC_STOREFRONT_URL ?? 'http://localhost:3000'
).replace(/\/+$/, '');

export const INVITATION_URL = `${STOREFRONT_URL}/collaborate`;

/** The store's page with only the form, for staff to send to someone they want to invite. */
export function InvitationLink() {
  const m = useMessages(collaborationMessages);
  const copy = useCopy();

  return (
    <Card className="mb-6 flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="min-w-0">
        <h2 className="font-semibold text-neutral-900 dark:text-neutral-50">
          {m.linkTitle}
        </h2>
        <Text size="sm" muted className="mt-1">
          {m.linkHint}
        </Text>
        <a
          href={INVITATION_URL}
          target="_blank"
          rel="noopener noreferrer"
          dir="ltr"
          className="mt-2 inline-block break-all text-sm font-medium text-pink-700 hover:underline dark:text-pink-300"
        >
          {INVITATION_URL}
        </a>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 sm:flex-col sm:items-stretch">
        <Button
          variant="secondary"
          size="sm"
          leadingIcon={<Copy className="h-4 w-4" aria-hidden="true" />}
          onClick={() => void copy(INVITATION_URL, m.linkCopied)}
        >
          {m.copyLink}
        </Button>
        <Link
          href="/homepage-texts"
          className="text-center text-sm text-neutral-600 hover:underline dark:text-neutral-300"
        >
          {m.editTexts}
        </Link>
      </div>
    </Card>
  );
}
