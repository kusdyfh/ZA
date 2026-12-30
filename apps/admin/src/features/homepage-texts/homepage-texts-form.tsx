'use client';

import { Fragment, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { BookOpen, ExternalLink, RotateCcw } from 'lucide-react';
import {
  cleanHomepageText,
  cn,
  DEFAULT_HOMEPAGE_TEXTS,
  HOMEPAGE_TEXT_FIELDS,
  HOMEPAGE_TEXT_SECTIONS,
  homepageTextKeysOf,
  homepageTextLimit,
  type HomepageTextKey,
  type HomepageTexts,
  type HomepageTextSection,
} from '@za/shared';
import {
  Badge,
  Button,
  Callout,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Text,
  Textarea,
  useToast,
} from '@za/ui';
import { greetingCardMessages } from '@/features/greeting-card/messages';
import { StaffGreetingCard } from '@/features/greeting-card/staff-greeting-card';
import { useApiErrorMessage, useFormat, useMessages } from '@/lib/i18n';
import { useUpdateHomepageTextsMutation } from './api';
import {
  changedHomepageTexts,
  editedCountOf,
  isEditedHomepageText,
  withSectionOriginals,
} from './logic';
import { homepageTextsMessages } from './messages';

type Messages = (typeof homepageTextsMessages)['en'];

const STOREFRONT_URL = (
  process.env.NEXT_PUBLIC_STOREFRONT_URL ?? 'http://localhost:3000'
).replace(/\/$/, '');

/** The storefront wraps these in quotation marks itself. */
const QUOTE_FIELDS: ReadonlySet<HomepageTextKey> = new Set(['artWall.quote']);

const sectionAnchor = (section: HomepageTextSection) =>
  `homepage-section-${section}`;

function TextField({
  fieldKey,
  value,
  onChange,
  m,
}: {
  fieldKey: HomepageTextKey;
  value: string;
  onChange: (value: string) => void;
  m: Messages;
}) {
  const original = DEFAULT_HOMEPAGE_TEXTS[fieldKey];
  const isParagraph = HOMEPAGE_TEXT_FIELDS[fieldKey].kind === 'paragraph';
  const helperText =
    cleanHomepageText(value) === ''
      ? m.emptyShowsOriginal(original)
      : isEditedHomepageText(fieldKey, value)
        ? m.originalText(original)
        : QUOTE_FIELDS.has(fieldKey)
          ? m.quoteMarksAdded
          : undefined;
  const field = {
    label: m.fields[fieldKey],
    value,
    // Arabic or English: each is laid out in its own direction as it is typed.
    dir: 'auto',
    maxLength: homepageTextLimit(fieldKey),
    helperText,
  } as const;

  return (
    <div className={cn('flex flex-col gap-1', isParagraph && 'sm:col-span-2')}>
      {isParagraph ? (
        <Textarea
          {...field}
          rows={3}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <Input {...field} onChange={(event) => onChange(event.target.value)} />
      )}
      {value !== original && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="self-start"
          leadingIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
          aria-label={`${m.restore}: ${m.fields[fieldKey]}`}
          onClick={() => onChange(original)}
        >
          {m.restore}
        </Button>
      )}
    </div>
  );
}

/** The greeting card as the texts would have it, while they are typed. */
function CardPreview({ values }: { values: HomepageTexts }) {
  const m = useMessages(greetingCardMessages);
  const shown = (key: 'greetingCard.ribbon' | 'greetingCard.message') =>
    cleanHomepageText(values[key]) || DEFAULT_HOMEPAGE_TEXTS[key];
  return (
    <figure className="sm:col-span-2">
      <figcaption className="mb-2 text-sm text-neutral-500 dark:text-neutral-400">
        {m.preview}
      </figcaption>
      <StaffGreetingCard
        texts={{
          'greetingCard.ribbon': shown('greetingCard.ribbon'),
          'greetingCard.message': shown('greetingCard.message'),
        }}
        className="max-w-64 shadow-md"
      />
    </figure>
  );
}

/**
 * Every homepage text, one card per section in page order. The whole set is
 * saved at once; a cleared field goes back to its original text.
 */
export function HomepageTextsForm({
  initial,
  updatedAt,
}: {
  initial: HomepageTexts;
  updatedAt: string | null;
}) {
  const m = useMessages(homepageTextsMessages);
  const format = useFormat();
  const describeError = useApiErrorMessage();
  const { showToast } = useToast();
  const mutation = useUpdateHomepageTextsMutation();
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState(initial);
  const [savedAt, setSavedAt] = useState(updatedAt);
  const isDirty = changedHomepageTexts(values, saved).length > 0;

  // Leaving the page with unsaved changes asks first.
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  const setText = (key: HomepageTextKey, text: string) =>
    setValues((current) => ({ ...current, [key]: text }));

  function restoreSection(section: HomepageTextSection) {
    setValues((current) => withSectionOriginals(current, section));
    showToast({ tone: 'info', title: m.sectionRestored });
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    try {
      const result = await mutation.mutateAsync(values);
      // The saved texts come back tidied (a cleared field shows its original again).
      setSaved(result.texts);
      setValues(result.texts);
      setSavedAt(result.updatedAt);
      showToast({ tone: 'success', title: m.saved, description: m.savedHint });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotSave,
        description: describeError(error),
      });
    }
  }

  const saveButton = (
    <Button
      type="submit"
      form="homepage-texts-form"
      isLoading={mutation.isPending}
    >
      {m.save}
    </Button>
  );

  return (
    <form
      id="homepage-texts-form"
      onSubmit={(event) => void onSubmit(event)}
      noValidate
      className="pb-24"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Text size="sm" muted>
          {savedAt ? m.lastSaved(format.dateTime(savedAt)) : m.usingOriginals}
        </Text>
        <div className="flex flex-wrap gap-2">
          <a
            href={`${STOREFRONT_URL}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="focus-visible:shadow-focus inline-flex h-10 items-center justify-center gap-2 rounded-md border border-neutral-300 px-4 text-base font-medium text-neutral-900 hover:bg-neutral-50 focus-visible:outline-none dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            {m.viewHomepage}
          </a>
          {saveButton}
        </div>
      </div>

      <Callout className="mb-4">{m.howItWorks}</Callout>

      <nav aria-label={m.sectionsNav} className="mb-6 flex flex-wrap gap-2">
        {HOMEPAGE_TEXT_SECTIONS.map((section) => (
          <a
            key={section}
            href={`#${sectionAnchor(section)}`}
            className="focus-visible:shadow-focus inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-3 py-1 text-sm text-neutral-700 hover:bg-neutral-100 focus-visible:outline-none dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            {m.sections[section].title}
            {editedCountOf(values, section) > 0 && (
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-pink-500"
              />
            )}
          </a>
        ))}
      </nav>

      <div className="flex flex-col gap-6">
        {HOMEPAGE_TEXT_SECTIONS.map((section) => {
          const keys = homepageTextKeysOf(section);
          const edited = editedCountOf(values, section);
          const canRestore = keys.some(
            (key) => values[key] !== DEFAULT_HOMEPAGE_TEXTS[key],
          );
          return (
            <Fragment key={section}>
              <Card id={sectionAnchor(section)} className="scroll-mt-4">
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <CardTitle>{m.sections[section].title}</CardTitle>
                      <CardDescription>
                        {m.sections[section].hint}
                      </CardDescription>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {edited > 0 && (
                        <Badge tone="info">{m.editedCount(edited)}</Badge>
                      )}
                      {canRestore && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => restoreSection(section)}
                        >
                          {m.restoreSection}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {keys.map((key) => (
                    <TextField
                      key={key}
                      fieldKey={key}
                      value={values[key]}
                      onChange={(text) => setText(key, text)}
                      m={m}
                    />
                  ))}
                  {section === 'greetingCard' && (
                    <CardPreview values={values} />
                  )}
                </div>
              </Card>
              {/* The book sits after the products on the homepage; its words
                are the brand story, written on their own page. */}
              {section === 'greetingCard' && (
                <Card>
                  <CardHeader>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <CardTitle>{m.bookTitle}</CardTitle>
                        <CardDescription>{m.bookMoved}</CardDescription>
                      </div>
                      <Link
                        href="/brand-story"
                        className="focus-visible:shadow-focus inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md border border-neutral-300 px-3 text-sm font-medium text-neutral-900 hover:bg-neutral-50 focus-visible:outline-none dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
                      >
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                        {m.writeBrandStory}
                      </Link>
                    </div>
                  </CardHeader>
                </Card>
              )}
            </Fragment>
          );
        })}
      </div>

      {isDirty && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur md:ms-64 dark:border-neutral-800 dark:bg-neutral-900/95">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Text size="sm">{m.unsavedChanges}</Text>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setValues(saved)}
              >
                {m.discardChanges}
              </Button>
              {saveButton}
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
