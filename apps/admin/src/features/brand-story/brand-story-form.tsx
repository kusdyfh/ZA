'use client';

import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactElement,
} from 'react';
import { ArrowDown, ArrowUp, ExternalLink, Plus, Trash2 } from 'lucide-react';
import {
  BRAND_STORY_LIMITS,
  BRAND_STORY_MAX_PAGES,
  BRAND_STORY_PAGE_LIMITS,
  BRAND_STORY_REQUIRED_FIELDS,
  brandStoryBookPages,
  brandStoryProblems,
  cn,
  DEFAULT_BRAND_STORY,
  normalizeBrandStory,
  type BrandStory,
  type BrandStoryBookPage,
  type BrandStoryPage,
  type BrandStoryPageField,
  type BrandStoryTextField,
} from '@za/shared';
import {
  Button,
  Callout,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Switch,
  Text,
  Textarea,
  useToast,
} from '@za/ui';
import { useApiErrorMessage, useFormat, useMessages } from '@/lib/i18n';
import { useUpdateBrandStoryMutation } from './api';
import { brandStoryMessages } from './messages';

type Messages = (typeof brandStoryMessages)['en'];

const STOREFRONT_URL = (
  process.env.NEXT_PUBLIC_STOREFRONT_URL ?? 'http://localhost:3000'
).replace(/\/$/, '');

/** A page being edited, with a key that follows it when pages move. */
type DraftPage = BrandStoryPage & { key: number };
type Draft = Omit<BrandStory, 'pages'> & { pages: DraftPage[] };

let lastKey = 0;
const draftPage = (page: BrandStoryPage): DraftPage => ({
  eyebrow: page.eyebrow,
  title: page.title,
  text: page.text,
  key: (lastKey += 1),
});
const toDraft = (story: BrandStory): Draft => ({
  ...story,
  pages: story.pages.map(draftPage),
});
const toStory = (draft: Draft): BrandStory => ({
  ...draft,
  pages: draft.pages.map(({ eyebrow, title, text }) => ({
    eyebrow,
    title,
    text,
  })),
});
const sameStory = (a: BrandStory, b: BrandStory) =>
  JSON.stringify(a) === JSON.stringify(b);

/** Fields printed inside quotation marks by the storefront. */
const QUOTED: ReadonlySet<BrandStoryTextField> = new Set(['quote']);
/** Fields long enough to want a few lines to write in. */
const MULTILINE: ReadonlySet<BrandStoryTextField> = new Set(['quote']);

/** One text around the story: the cover's, the heading's or the ending's. */
function StoryTextField({
  field,
  value,
  onChange,
  m,
}: {
  field: BrandStoryTextField;
  value: string;
  onChange: (value: string) => void;
  m: Messages;
}) {
  const limit = BRAND_STORY_LIMITS[field];
  const isEmpty = value.trim() === '';
  const helperText = isEmpty
    ? BRAND_STORY_REQUIRED_FIELDS.has(field)
      ? m.emptyShowsOriginal(DEFAULT_BRAND_STORY[field])
      : m.emptyNotShown
    : QUOTED.has(field)
      ? `${m.quoteMarksAdded} ${m.characters(value.length, limit)}`
      : undefined;
  const props = {
    label: m.fields[field],
    value,
    dir: 'auto',
    maxLength: limit,
    helperText,
  } as const;

  return MULTILINE.has(field) ? (
    <div className="sm:col-span-2">
      <Textarea
        {...props}
        rows={3}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  ) : (
    <Input {...props} onChange={(event) => onChange(event.target.value)} />
  );
}

/** One page of the story: its three texts and the buttons that move or remove it. */
function PageEditor({
  page,
  index,
  count,
  isEmptyProblem,
  onChange,
  onMove,
  onRemove,
  m,
}: {
  page: DraftPage;
  index: number;
  count: number;
  isEmptyProblem: boolean;
  onChange: (field: BrandStoryPageField, value: string) => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
  m: Messages;
}) {
  const number = index + 1;
  const headingId = `brand-story-page-${page.key}`;
  const field = (name: BrandStoryPageField) => ({
    label: m.pageFields[name],
    value: page[name],
    dir: 'auto' as const,
    maxLength: BRAND_STORY_PAGE_LIMITS[name],
  });

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        'rounded-lg border bg-neutral-50/60 p-4 dark:bg-neutral-900/40',
        isEmptyProblem
          ? 'border-danger-500'
          : 'border-neutral-200 dark:border-neutral-800',
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3
          id={headingId}
          className="text-sm font-semibold text-neutral-900 dark:text-neutral-50"
        >
          {m.pageLabel(number)}
          <span className="font-normal text-neutral-500 dark:text-neutral-400">
            {' · '}
            {index % 2 === 0 ? m.rightPage : m.leftPage}
          </span>
        </h3>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={m.moveUp(number)}
            disabled={index === 0}
            onClick={() => onMove(-1)}
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={m.moveDown(number)}
            disabled={index === count - 1}
            onClick={() => onMove(1)}
          >
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={m.removePage(number)}
            disabled={count === 1}
            onClick={onRemove}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          {...field('eyebrow')}
          helperText={page.eyebrow.trim() === '' ? m.emptyNotShown : undefined}
          onChange={(event) => onChange('eyebrow', event.target.value)}
        />
        <Input
          {...field('title')}
          onChange={(event) => onChange('title', event.target.value)}
        />
        <div className="sm:col-span-2">
          <Textarea
            {...field('text')}
            rows={4}
            helperText={m.characters(
              page.text.length,
              BRAND_STORY_PAGE_LIMITS.text,
            )}
            errorText={isEmptyProblem ? m.emptyPage : undefined}
            onChange={(event) => onChange('text', event.target.value)}
          />
        </div>
      </div>
    </section>
  );
}

/** A small page in the "how the book opens" strip. */
function MiniPage({
  label,
  detail,
  tone = 'paper',
}: {
  label: string;
  detail?: string;
  tone?: 'paper' | 'cover' | 'quiet';
}) {
  return (
    <div
      className={cn(
        'flex h-24 w-20 flex-col justify-between rounded-sm border p-1.5 text-[11px] leading-tight',
        tone === 'cover' &&
          'border-pink-900 bg-[#704060] text-pink-50 dark:border-pink-900',
        tone === 'paper' &&
          'border-neutral-200 bg-white text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300',
        tone === 'quiet' &&
          'border-dashed border-neutral-300 bg-neutral-50 text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900/50',
      )}
    >
      <span className="font-semibold">{label}</span>
      {detail && (
        <span dir="auto" className="line-clamp-3 break-words opacity-80">
          {detail}
        </span>
      )}
    </div>
  );
}

/** The book's open spreads, in order, so staff see which pages face each other. */
function BookLayout({ draft, m }: { draft: BrandStory; m: Messages }) {
  // As the store will show it: emptied texts back to their originals.
  const story = normalizeBrandStory(draft);
  const pages = brandStoryBookPages(story);
  const describe = (page: BrandStoryBookPage) => {
    switch (page.kind) {
      case 'story':
        return (
          <MiniPage
            label={m.pageLabel(page.number)}
            detail={page.page.title || m.untitledPage}
          />
        );
      case 'quote':
        return <MiniPage label={m.layoutQuote} detail={story.quote} />;
      case 'flourish':
        return <MiniPage label={m.layoutFlourish} tone="quiet" />;
    }
  };
  // Opening shows the inside cover beside the first page; every page after
  // that faces the next, and the last one faces the last page.
  const left: ReactElement[] = [
    <MiniPage
      key="inside"
      label={m.layoutInsideCover}
      detail={story.insideCover}
      tone="quiet"
    />,
  ];
  const right: ReactElement[] = [];
  pages.forEach((page, index) => {
    (index % 2 === 0 ? right : left).push(
      <div key={index}>{describe(page)}</div>,
    );
  });
  right.push(
    <MiniPage key="end" label={m.layoutEnd} detail={story.endTitle} />,
  );

  return (
    // A book opens left to right whatever the dashboard's language.
    <ol dir="ltr" aria-label={m.layoutTitle} className="flex flex-wrap gap-4">
      <li>
        <MiniPage
          label={m.layoutCover}
          detail={story.coverTitle}
          tone="cover"
        />
      </li>
      {right.map((rightPage, spread) => (
        <li key={spread} className="flex gap-px rounded-sm shadow-sm">
          {left[spread]}
          {rightPage}
        </li>
      ))}
    </ol>
  );
}

/**
 * The whole brand story, laid out like the book: on the homepage, the
 * cover, the pages in reading order, the ending, and the spreads they make.
 * The story is saved whole; a page can't be left empty.
 */
export function BrandStoryForm({
  initial,
  updatedAt,
}: {
  initial: BrandStory;
  updatedAt: string | null;
}) {
  const m = useMessages(brandStoryMessages);
  const format = useFormat();
  const describeError = useApiErrorMessage();
  const { showToast } = useToast();
  const mutation = useUpdateBrandStoryMutation();
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(() => toDraft(initial));
  const [savedAt, setSavedAt] = useState(updatedAt);
  const [triedToSave, setTriedToSave] = useState(false);
  const story = useMemo(() => toStory(draft), [draft]);
  const isDirty = !sameStory(story, saved);
  const problems = useMemo(() => brandStoryProblems(story), [story]);
  const emptyPages = new Set(
    problems
      .filter((problem) => problem.problem === 'emptyPage')
      .map((problem) => Number(problem.field.split('.')[1])),
  );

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

  const setText = (field: BrandStoryTextField, value: string) =>
    setDraft((current) => ({ ...current, [field]: value }));
  const setPage = (index: number, field: BrandStoryPageField, value: string) =>
    setDraft((current) => ({
      ...current,
      pages: current.pages.map((page, at) =>
        at === index ? { ...page, [field]: value } : page,
      ),
    }));
  const movePage = (index: number, by: -1 | 1) =>
    setDraft((current) => {
      const pages = [...current.pages];
      const [page] = pages.splice(index, 1);
      pages.splice(index + by, 0, page!);
      return { ...current, pages };
    });
  const removePage = (index: number) =>
    setDraft((current) => ({
      ...current,
      pages: current.pages.filter((_, at) => at !== index),
    }));
  const addPage = () =>
    setDraft((current) => ({
      ...current,
      pages: [
        ...current.pages,
        draftPage({ eyebrow: '', title: '', text: '' }),
      ],
    }));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setTriedToSave(true);
    if (problems.length > 0) {
      showToast({
        tone: 'danger',
        title: m.couldNotSave,
        description: m.fixProblems,
      });
      return;
    }
    try {
      const result = await mutation.mutateAsync(story);
      // The saved story comes back tidied (an emptied required text shows its original).
      setSaved(result.story);
      setDraft(toDraft(result.story));
      setSavedAt(result.updatedAt);
      setTriedToSave(false);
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
      form="brand-story-form"
      isLoading={mutation.isPending}
    >
      {m.save}
    </Button>
  );
  const textField = (field: BrandStoryTextField) => (
    <StoryTextField
      key={field}
      field={field}
      value={draft[field]}
      onChange={(value) => setText(field, value)}
      m={m}
    />
  );

  return (
    <form
      id="brand-story-form"
      onSubmit={(event) => void onSubmit(event)}
      noValidate
      className="pb-24"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Text size="sm" muted>
          {savedAt ? m.lastSaved(format.dateTime(savedAt)) : m.usingExample}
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

      <Callout className="mb-6">{m.howItWorks}</Callout>

      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{m.homepageTitle}</CardTitle>
            <CardDescription>{m.homepageHint}</CardDescription>
          </CardHeader>
          <div className="mb-4 flex flex-col gap-2">
            <Switch
              checked={draft.enabled}
              onChange={(enabled) =>
                setDraft((current) => ({ ...current, enabled }))
              }
              label={m.showBook}
            />
            {!draft.enabled && (
              <Text size="sm" muted>
                {m.bookHidden}
              </Text>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(['eyebrow', 'title'] as const).map(textField)}
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{m.coverTitle}</CardTitle>
            <CardDescription>{m.coverHint}</CardDescription>
          </CardHeader>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              [
                'coverTitle',
                'coverSubtitle',
                'coverHint',
                'insideCover',
              ] as const
            ).map(textField)}
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{m.pagesTitle}</CardTitle>
            <CardDescription>
              {m.pagesHint(draft.pages.length, BRAND_STORY_MAX_PAGES)}
            </CardDescription>
          </CardHeader>
          <ol className="flex flex-col gap-4">
            {draft.pages.map((page, index) => (
              <li key={page.key}>
                <PageEditor
                  page={page}
                  index={index}
                  count={draft.pages.length}
                  isEmptyProblem={triedToSave && emptyPages.has(index)}
                  onChange={(field, value) => setPage(index, field, value)}
                  onMove={(by) => movePage(index, by)}
                  onRemove={() => removePage(index)}
                  m={m}
                />
              </li>
            ))}
          </ol>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              leadingIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              disabled={draft.pages.length >= BRAND_STORY_MAX_PAGES}
              onClick={addPage}
            >
              {m.addPage}
            </Button>
            {draft.pages.length >= BRAND_STORY_MAX_PAGES && (
              <Text size="sm" muted>
                {m.pagesFull(BRAND_STORY_MAX_PAGES)}
              </Text>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{m.endingTitle}</CardTitle>
            <CardDescription>{m.endingHint}</CardDescription>
          </CardHeader>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              [
                'quote',
                'quoteBy',
                'endTitle',
                'shopButton',
                'readAgain',
              ] as const
            ).map(textField)}
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{m.layoutTitle}</CardTitle>
            <CardDescription>{m.layoutHint}</CardDescription>
          </CardHeader>
          <BookLayout draft={story} m={m} />
        </Card>
      </div>

      {isDirty && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur md:ms-64 dark:border-neutral-800 dark:bg-neutral-900/95">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Text size="sm">{m.unsavedChanges}</Text>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setDraft(toDraft(saved));
                  setTriedToSave(false);
                }}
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
