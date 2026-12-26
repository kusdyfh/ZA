'use client';

import Link from 'next/link';
import { ChevronRight, Handshake } from 'lucide-react';
import { useMessages } from '@/lib/i18n';
import { useCollaborationCountsQuery } from './api';
import { collaborationMessages } from './messages';

/** On the dashboard's first page while there are requests nobody has followed up. */
export function NewCollaborationsNotice() {
  const m = useMessages(collaborationMessages);
  const count = useCollaborationCountsQuery().data?.NEW ?? 0;
  if (count === 0) return null;

  return (
    <Link
      href="/collaborations"
      className="mb-6 flex items-center gap-3 rounded-md border border-pink-200 bg-pink-50 px-4 py-3 text-sm font-medium text-pink-800 transition-colors hover:bg-pink-100 dark:border-pink-900 dark:bg-pink-900/30 dark:text-pink-200 dark:hover:bg-pink-900/50"
    >
      <Handshake className="h-5 w-5 shrink-0" aria-hidden="true" />
      {m.newRequests(count)}
      <ChevronRight
        className="ms-auto h-4 w-4 shrink-0 rtl:rotate-180"
        aria-hidden="true"
      />
    </Link>
  );
}
