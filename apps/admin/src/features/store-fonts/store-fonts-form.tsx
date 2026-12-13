'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Check, ExternalLink, RotateCcw } from 'lucide-react';
import {
  ARABIC_FONT_CHOICES,
  ARABIC_FONTS,
  cn,
  DEFAULT_STORE_FONTS,
  STORE_FONT_ROLES,
  type ArabicFontId,
  type StoreFontRole,
  type StoreFonts,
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
  Tabs,
  Text,
  useToast,
} from '@za/ui';
import { useApiErrorMessage, useFormat, useMessages } from '@/lib/i18n';
import { useUpdateStoreFontsMutation } from './api';
import { previewFontFamily } from './arabic-fonts';
import { FONT_SAMPLES, PREVIEW_COPY, storeFontsMessages } from './messages';

type Messages = (typeof storeFontsMessages)['en'];

const STOREFRONT_URL = (
  process.env.NEXT_PUBLIC_STOREFRONT_URL ?? 'http://localhost:3000'
).replace(/\/$/, '');

/** Roughly how big the store sets each role's text. */
const SAMPLE_CLASS: Readonly<Record<StoreFontRole, string>> = {
  display: 'text-2xl font-semibold leading-snug',
  body: 'text-base leading-relaxed',
  script: 'text-2xl leading-snug',
};

const sameFonts = (a: StoreFonts, b: StoreFonts) =>
  STORE_FONT_ROLES.every((role) => a[role] === b[role]);

/** The store's colours, so a sample reads as it will on the store (in either theme of the dashboard). */
const STORE_SURFACE =
  'border border-[#F6B7C8] bg-[linear-gradient(180deg,#FFFCFD_0%,#FBEAF0_100%)] text-[#241F23]';

/** A small section of the store, set in the chosen fonts. */
function StorePreview({
  fonts,
  sample,
}: {
  fonts: StoreFonts;
  sample: string;
}) {
  // data-preview / data-font say which use and font each line shows.
  const family = (role: StoreFontRole) => ({
    'data-preview': role,
    'data-font': fonts[role],
    style: { fontFamily: previewFontFamily(role, fonts[role]) },
  });

  return (
    <div dir="rtl" className={cn(STORE_SURFACE, 'rounded-lg p-6 sm:p-8')}>
      <p {...family('script')} className="text-2xl text-[#704060]">
        {PREVIEW_COPY.eyebrow}
      </p>
      <p
        {...family('display')}
        dir="auto"
        className="mt-2 text-3xl font-semibold leading-snug sm:text-4xl"
      >
        {sample || PREVIEW_COPY.title}
      </p>
      <p
        {...family('body')}
        className="mt-3 max-w-xl text-base leading-relaxed"
      >
        {PREVIEW_COPY.text}
      </p>
      <div
        style={family('body').style}
        className="mt-5 flex flex-wrap items-center gap-4"
      >
        <span className="rounded-full bg-[#7B4D6D] px-5 py-2 text-sm font-semibold text-white">
          {PREVIEW_COPY.button}
        </span>
        <span className="text-sm font-semibold text-[#704060]">
          {PREVIEW_COPY.price}
        </span>
      </div>
    </div>
  );
}

function FontOption({
  role,
  font,
  checked,
  sample,
  onSelect,
  m,
}: {
  role: StoreFontRole;
  font: ArabicFontId;
  checked: boolean;
  sample: string;
  onSelect: (font: ArabicFontId) => void;
  m: Messages;
}) {
  const descriptionId = `store-font-${role}-${font}-about`;
  const fontFamily = previewFontFamily(role, font);

  return (
    <label
      className={cn(
        'flex cursor-pointer flex-col gap-3 rounded-lg border p-3 transition-colors focus-within:ring-2 focus-within:ring-pink-300 dark:focus-within:ring-pink-700',
        checked
          ? 'border-pink-500 bg-pink-50/70 dark:border-pink-400 dark:bg-pink-950/30'
          : 'border-neutral-200 hover:border-neutral-400 dark:border-neutral-700 dark:hover:border-neutral-500',
      )}
    >
      <input
        type="radio"
        name={`store-font-${role}`}
        value={font}
        checked={checked}
        onChange={() => onSelect(font)}
        aria-label={ARABIC_FONTS[font]}
        aria-describedby={descriptionId}
        className="sr-only"
      />
      <span className="flex items-center justify-between gap-2">
        <span
          dir="ltr"
          className="text-sm font-semibold text-neutral-900 dark:text-neutral-100"
        >
          {ARABIC_FONTS[font]}
        </span>
        <span className="flex items-center gap-1.5">
          {font === DEFAULT_STORE_FONTS[role] && (
            <Badge tone="info">{m.recommended}</Badge>
          )}
          {checked && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-pink-500 text-white">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          )}
        </span>
      </span>
      <span
        dir="rtl"
        className={cn(
          STORE_SURFACE,
          'flex flex-col gap-1 rounded-md px-3 py-2',
        )}
      >
        <span dir="auto" style={{ fontFamily }} className={SAMPLE_CLASS[role]}>
          {sample || FONT_SAMPLES[role].text}
        </span>
        <span
          dir="auto"
          style={{ fontFamily }}
          className="text-sm text-[#7B4D6D]"
        >
          {FONT_SAMPLES[role].pairing}
        </span>
      </span>
      <span
        id={descriptionId}
        className="text-xs text-neutral-500 dark:text-neutral-400"
      >
        {m.fonts[font]}
      </span>
    </label>
  );
}

/**
 * The Arabic font of each use (headings, text, handwriting), picked from
 * fonts chosen to match ZA's English ones. A preview at the top shows the
 * choice as a section of the store; the whole choice is saved at once.
 */
export function StoreFontsForm({
  initial,
  updatedAt,
}: {
  initial: StoreFonts;
  updatedAt: string | null;
}) {
  const m = useMessages(storeFontsMessages);
  const format = useFormat();
  const describeError = useApiErrorMessage();
  const { showToast } = useToast();
  const mutation = useUpdateStoreFontsMutation();
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState(initial);
  const [savedAt, setSavedAt] = useState(updatedAt);
  const [role, setRole] = useState<StoreFontRole>('display');
  const [sampleText, setSampleText] = useState('');
  const sample = sampleText.trim();
  const isDirty = !sameFonts(values, saved);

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

  const choose = (font: ArabicFontId) =>
    setValues((current) => ({ ...current, [role]: font }));

  function restoreRecommended() {
    choose(DEFAULT_STORE_FONTS[role]);
    showToast({ tone: 'info', title: m.recommendedBack });
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    try {
      const result = await mutation.mutateAsync(values);
      setSaved(result.fonts);
      setValues(result.fonts);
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
      form="store-fonts-form"
      isLoading={mutation.isPending}
    >
      {m.save}
    </Button>
  );

  return (
    <form
      id="store-fonts-form"
      onSubmit={(event) => void onSubmit(event)}
      noValidate
      className="pb-24"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Text size="sm" muted>
          {savedAt ? m.lastSaved(format.dateTime(savedAt)) : m.usingRecommended}
        </Text>
        <div className="flex flex-wrap gap-2">
          <a
            href={`${STOREFRONT_URL}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="focus-visible:shadow-focus inline-flex h-10 items-center justify-center gap-2 rounded-md border border-neutral-300 px-4 text-base font-medium text-neutral-900 hover:bg-neutral-50 focus-visible:outline-none dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            {m.viewStore}
          </a>
          {saveButton}
        </div>
      </div>

      <Callout className="mb-4">{m.howItWorks}</Callout>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>{m.previewTitle}</CardTitle>
          <CardDescription>{m.previewHint}</CardDescription>
        </CardHeader>
        <div className="flex flex-col gap-4">
          <StorePreview fonts={values} sample={sample} />
          <Input
            label={m.sampleLabel}
            helperText={m.sampleHint}
            value={sampleText}
            onChange={(event) => setSampleText(event.target.value)}
            dir="auto"
            maxLength={80}
          />
        </div>
      </Card>

      <Tabs
        items={STORE_FONT_ROLES.map((key) => ({
          key,
          label: m.roles[key].title,
        }))}
        activeKey={role}
        onChange={(key) => setRole(key as StoreFontRole)}
        className="mb-4"
      />

      <Card role="tabpanel" aria-label={m.roles[role].title}>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle>{m.roles[role].title}</CardTitle>
              <CardDescription>{m.roles[role].hint}</CardDescription>
            </div>
            {values[role] !== DEFAULT_STORE_FONTS[role] && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                leadingIcon={
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                }
                onClick={restoreRecommended}
              >
                {m.useRecommended}
              </Button>
            )}
          </div>
        </CardHeader>
        <fieldset>
          <legend className="sr-only">{m.roles[role].title}</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {ARABIC_FONT_CHOICES[role].map((font) => (
              <FontOption
                key={font}
                role={role}
                font={font}
                checked={values[role] === font}
                sample={sample}
                onSelect={choose}
                m={m}
              />
            ))}
          </div>
        </fieldset>
      </Card>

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
