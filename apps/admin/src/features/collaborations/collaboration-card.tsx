'use client';

import { useState, type FormEvent } from 'react';
import { Copy, ExternalLink, Mail, NotebookPen, Trash2 } from 'lucide-react';
import { Badge, Button, Select, Textarea, useToast } from '@za/ui';
import {
  COLLABORATION_NOTE_LIMIT,
  COLLABORATION_STATUSES,
  FOLLOWER_RANGE_LABELS,
  SOCIAL_PLATFORM_DETAILS,
  socialAccountUrl,
  type CollaborationStatus,
} from '@za/shared';
import {
  commonMessages,
  useApiErrorMessage,
  useLocale,
  useMessages,
} from '@/lib/i18n';
import { useUpdateCollaborationMutation, type Collaboration } from './api';
import { collaborationMessages } from './messages';
import { useCopy } from './use-copy';

/** A new message to them in the computer's own email app, with its opening already written. */
function emailLink(to: string, subject: string, body: string): string {
  const address = encodeURIComponent(to).replace('%40', '@');
  // Lines in a mailto: link end the way they do in an email.
  const text = body.replace(/\n/g, '\r\n');
  return `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}

/** One request: who it is, how to reach them, and how far staff got. */
export function CollaborationCard({
  collaboration,
  onDelete,
}: {
  collaboration: Collaboration;
  onDelete: () => void;
}) {
  const m = useMessages(collaborationMessages);
  const { locale, format } = useLocale();
  const describeError = useApiErrorMessage();
  const { showToast } = useToast();
  const common = useMessages(commonMessages);
  const copy = useCopy();
  const update = useUpdateCollaborationMutation();
  const [isWritingNote, setIsWritingNote] = useState(false);

  const { id, email, note } = collaboration;
  const account = `@${collaboration.username}`;
  const network = SOCIAL_PLATFORM_DETAILS[collaboration.platform].name;
  const followers = FOLLOWER_RANGE_LABELS[locale][collaboration.followers];
  // Shows the choice at once, while it is being saved.
  const status =
    (update.isPending && update.variables.status) || collaboration.status;

  async function changeStatus(next: CollaborationStatus) {
    try {
      await update.mutateAsync({ id, status: next });
      showToast({ tone: 'success', title: m.statusChanged(m.status[next]) });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: common.toast.couldNotSave,
        description: describeError(error),
      });
    }
  }

  return (
    <article
      aria-label={account}
      className="flex flex-col gap-4 rounded-lg border border-neutral-200 bg-white p-4 shadow-sm sm:p-5 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold">
            <a
              href={socialAccountUrl(collaboration)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-pink-700 hover:underline dark:text-pink-300"
            >
              <span dir="ltr" className="break-all">
                {account}
              </span>
              <ExternalLink
                className="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span className="sr-only">{m.opens(network)}</span>
            </a>
          </h2>
          <p className="mt-0.5 text-sm text-neutral-600 dark:text-neutral-300">
            {/* Each keeps its own direction, so the numbers stay with their words. */}
            <bdi>{network}</bdi> · <bdi>{m.followers(followers)}</bdi>
          </p>
          <p className="mt-2 flex items-center gap-1 text-sm text-neutral-900 dark:text-neutral-100">
            <span dir="ltr" className="break-all">
              {email}
            </span>
            <button
              type="button"
              aria-label={m.copyEmail}
              title={m.copyEmail}
              onClick={() => void copy(email, m.emailCopied)}
              className="focus-visible:shadow-focus shrink-0 rounded-sm p-1.5 text-neutral-500 hover:bg-neutral-100 focus-visible:outline-none dark:text-neutral-400 dark:hover:bg-neutral-800"
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
            </button>
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {status === 'NEW' && <Badge tone="info">{m.status.NEW}</Badge>}
          <time
            dateTime={collaboration.requestedAt}
            className="text-xs text-neutral-500 dark:text-neutral-400"
          >
            {format.date(collaboration.requestedAt)}
          </time>
        </div>
      </div>

      {isWritingNote ? (
        <NoteForm
          collaboration={collaboration}
          onDone={() => setIsWritingNote(false)}
        />
      ) : (
        note && (
          <p
            dir="auto"
            className="whitespace-pre-wrap break-words rounded-md bg-neutral-50 px-3 py-2 text-sm text-neutral-700 dark:bg-neutral-800/60 dark:text-neutral-200"
          >
            {note}
          </p>
        )
      )}

      <div className="flex flex-wrap items-center gap-2">
        <a
          href={emailLink(email, m.emailSubject, m.emailBody(account))}
          className="focus-visible:shadow-focus inline-flex h-9 items-center gap-2 rounded-md bg-pink-100 px-3 text-sm font-medium text-pink-800 transition-colors hover:bg-pink-200 focus-visible:outline-none dark:bg-pink-900/40 dark:text-pink-200 dark:hover:bg-pink-900/60"
        >
          <Mail className="h-4 w-4" aria-hidden="true" />
          {m.writeEmail}
        </a>
        <Select
          aria-label={m.statusOf(account)}
          className="h-9 text-sm"
          value={status}
          options={COLLABORATION_STATUSES.map((value) => ({
            value,
            label: m.status[value],
          }))}
          onChange={(event) =>
            void changeStatus(event.target.value as CollaborationStatus)
          }
        />
        {!isWritingNote && (
          <Button
            variant="ghost"
            size="sm"
            className="h-9"
            leadingIcon={<NotebookPen className="h-4 w-4" aria-hidden="true" />}
            onClick={() => setIsWritingNote(true)}
          >
            {note ? m.editNote : m.addNote}
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="text-danger-500 dark:text-danger-500 ms-auto h-9"
          aria-label={m.deleteOf(account)}
          title={common.actions.delete}
          onClick={onDelete}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </article>
  );
}

function NoteForm({
  collaboration,
  onDone,
}: {
  collaboration: Collaboration;
  onDone: () => void;
}) {
  const m = useMessages(collaborationMessages);
  const common = useMessages(commonMessages);
  const describeError = useApiErrorMessage();
  const { showToast } = useToast();
  const update = useUpdateCollaborationMutation();
  const [note, setNote] = useState(collaboration.note);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    try {
      await update.mutateAsync({ id: collaboration.id, note });
      onDone();
      showToast({ tone: 'success', title: common.toast.saved });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: common.toast.couldNotSave,
        description: describeError(error),
      });
    }
  }

  return (
    <form
      onSubmit={(event) => void onSubmit(event)}
      className="flex flex-col gap-2"
    >
      <Textarea
        label={m.note}
        helperText={m.noteHint}
        dir="auto"
        rows={3}
        autoFocus
        maxLength={COLLABORATION_NOTE_LIMIT}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" isLoading={update.isPending}>
          {common.actions.save}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          {common.actions.cancel}
        </Button>
      </div>
    </form>
  );
}
