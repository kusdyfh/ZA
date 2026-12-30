'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import {
  DEFAULT_DOLL_SETTINGS,
  DOLL_DISCOUNT_KINDS,
  DOLL_REQUIRED_TEXTS,
  DOLL_TEXT_LIMITS,
  DOLL_WORD_FIELDS,
  DOLL_WORD_LIMITS,
  dollPriceWithScrub,
  dollSettingsProblems,
  isArabicText,
  isDollDiscountValue,
  nameIn,
  normalizeDollSettings,
  type Doll,
  type DollDiscount,
  type DollDiscountKind,
  type DollSettings,
  type DollTextField,
  type DollWordField,
  type DollWords,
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
  Select,
  Switch,
  Text,
  useToast,
} from '@za/ui';
import { MediaPreview } from '@/features/products/builder/media-preview';
import { useApiErrorMessage, useFormat, useMessages } from '@/lib/i18n';
import { useUpdateDollSettingsMutation } from './api';
import { dollMessages } from './messages';
import { SlipPreview } from './slip-preview';
import { parseWholeNumber } from './whole-number';

type Messages = (typeof dollMessages)['en'];

const STOREFRONT_URL = (
  process.env.NEXT_PUBLIC_STOREFRONT_URL ?? 'http://localhost:3000'
).replace(/\/$/, '');

/** What a doll in the examples costs, until the store has one. */
const EXAMPLE_PRICE = 25_000;

const NO_WORDS: DollWords = { name: '', dose: '', duration: '', note: '' };

/** The settings being edited, with the discount's number as it is being typed. */
type Draft = Omit<DollSettings, 'discount'> & {
  discount: Omit<DollDiscount, 'value'> & { value: string };
};

const toDraft = ({ discount, ...settings }: DollSettings): Draft => ({
  ...settings,
  discount: {
    ...discount,
    // Nothing set yet, unless nothing is the price: a gift.
    value:
      discount.value === 0 && discount.kind !== 'price'
        ? ''
        : String(discount.value),
  },
});
const toSettings = ({ discount, ...draft }: Draft): DollSettings => ({
  ...draft,
  discount: { ...discount, value: parseWholeNumber(discount.value) },
});

/** What would be saved, and the discount as it is typed: a number still missing is a change too. */
const fingerprint = (draft: Draft): string =>
  JSON.stringify([normalizeDollSettings(toSettings(draft)), draft.discount]);

/** Which doll texts are the prescription's lines: each its word and what comes after it. */
const SLIP_LINES = [
  ['doseLabel', 'dose'],
  ['durationLabel', 'duration'],
  ['noteLabel', 'note'],
] as const satisfies readonly (readonly DollTextField[])[];

/** What her price becomes at each price the store's dolls have. */
function DiscountPreview({
  prices,
  discount,
  isExample,
  m,
}: {
  prices: readonly number[];
  discount: DollDiscount;
  isExample: boolean;
  m: Messages;
}) {
  const format = useFormat();
  const money = (amount: number) => format.money(amount, 'IQD');
  return (
    <table className="mt-4 text-start text-sm text-neutral-700 dark:text-neutral-300">
      <thead>
        <tr className="text-neutral-500 dark:text-neutral-400">
          <th scope="col" className="pb-1 pe-8 text-start font-medium">
            {m.priceAlone}
            {isExample && ` (${m.examplePrice})`}
          </th>
          <th scope="col" className="pb-1 text-start font-medium">
            {m.priceWithScrub}
          </th>
        </tr>
      </thead>
      <tbody>
        {prices.map((price) => {
          const reduced = dollPriceWithScrub(price, discount);
          return (
            <tr key={price}>
              <td className="py-1 pe-8">{money(price)}</td>
              <td className="py-1 font-semibold text-neutral-900 dark:text-neutral-50">
                {reduced === 0 ? m.gift : money(reduced)}
                {reduced === price && (
                  <span className="font-normal text-neutral-500 dark:text-neutral-400">
                    {' — '}
                    {m.noSaving}
                  </span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** One doll's picture and the words that are hers alone. */
function OwnWords({
  doll,
  words,
  shared,
  onChange,
  onEdit,
  m,
}: {
  doll: Doll;
  words: DollWords;
  /** What an empty box prints. */
  shared: DollWords;
  onChange: (field: DollWordField, value: string) => void;
  onEdit: () => void;
  m: Messages;
}) {
  const format = useFormat();
  const headingId = `doll-${doll.id}`;
  return (
    <section
      aria-labelledby={headingId}
      onFocus={onEdit}
      className="flex flex-col gap-4 rounded-lg border border-neutral-200 bg-neutral-50/60 p-4 sm:flex-row dark:border-neutral-800 dark:bg-neutral-900/40"
    >
      <div className="h-28 w-24 shrink-0 overflow-hidden rounded-md bg-white">
        <MediaPreview
          url={doll.photoUrls[0] ?? ''}
          alt=""
          className="object-contain"
        />
      </div>
      <div className="min-w-0 flex-1">
        <h3
          id={headingId}
          className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-neutral-900 dark:text-neutral-50"
        >
          {doll.color && (
            <span
              aria-hidden="true"
              className="h-4 w-4 rounded-full border border-neutral-300 dark:border-neutral-700"
              style={{ background: doll.color.hex }}
            />
          )}
          {shared.name}
          <span className="font-normal text-neutral-500 dark:text-neutral-400">
            {format.money(doll.price, doll.currency)}
          </span>
          {!doll.inStock && <Badge tone="warning">{m.soldOutNow}</Badge>}
          {doll.photoUrls.length === 0 && (
            <Badge tone="danger">{m.noPhoto}</Badge>
          )}
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {DOLL_WORD_FIELDS.map((field) => (
            <Input
              key={field}
              label={m.words[field]}
              value={words[field]}
              placeholder={shared[field]}
              // An empty box reads the way its hint does, or else the page.
              dir={
                words[field]
                  ? 'auto'
                  : isArabicText(shared[field])
                    ? 'rtl'
                    : undefined
              }
              maxLength={DOLL_WORD_LIMITS[field]}
              onChange={(event) => onChange(field, event.target.value)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Everything around the dolls on one page: what they cost with a scrub, the
 * prescription (with a live copy of it beside), each doll's own words, and
 * the two places they show in. Saved whole.
 */
export function DollSettingsForm({
  initial,
  updatedAt,
  dolls,
}: {
  initial: DollSettings;
  updatedAt: string | null;
  /** The store's dolls; undefined when they couldn't be loaded. */
  dolls: Doll[] | undefined;
}) {
  const m = useMessages(dollMessages);
  const format = useFormat();
  const describeError = useApiErrorMessage();
  const { showToast } = useToast();
  const mutation = useUpdateDollSettingsMutation();
  const [saved, setSaved] = useState(() => toDraft(initial));
  const [draft, setDraft] = useState(saved);
  const [savedAt, setSavedAt] = useState(updatedAt);
  const [triedToSave, setTriedToSave] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const settings = useMemo(() => toSettings(draft), [draft]);
  // As the store will show it: emptied texts back to their originals.
  const shown = useMemo(() => normalizeDollSettings(settings), [settings]);
  const isDirty = fingerprint(draft) !== fingerprint(saved);

  const { discount, texts } = draft;
  const isValueWrong =
    discount.enabled &&
    (triedToSave || discount.value.trim() !== '') &&
    !isDollDiscountValue(discount.kind, settings.discount.value);
  const isArabic = isArabicText(shown.texts.title);
  const previewed: Pick<Doll, 'id' | 'name' | 'price' | 'inStock'> =
    dolls?.find(({ id }) => id === previewId) ??
      dolls?.[0] ?? {
        id: '',
        name: m.exampleDoll,
        price: EXAMPLE_PRICE,
        inStock: true,
      };
  const prices = [...new Set(dolls?.map(({ price }) => price))].sort(
    (a, b) => a - b,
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

  const setDiscount = (change: Partial<Draft['discount']>) =>
    setDraft((current) => ({
      ...current,
      discount: { ...current.discount, ...change },
    }));
  const setText = (field: DollTextField, value: string) =>
    setDraft((current) => ({
      ...current,
      texts: { ...current.texts, [field]: value },
    }));
  const setWord = (id: string, field: DollWordField, value: string) =>
    setDraft((current) => ({
      ...current,
      dolls: {
        ...current.dolls,
        [id]: { ...(current.dolls[id] ?? NO_WORDS), [field]: value },
      },
    }));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setTriedToSave(true);
    if (dollSettingsProblems(settings).length > 0) {
      showToast({
        tone: 'danger',
        title: m.couldNotSave,
        description: m.fixProblems,
      });
      return;
    }
    try {
      const result = await mutation.mutateAsync(settings);
      // What was saved comes back tidied (an emptied required text shows its original).
      const next = toDraft(result.settings);
      setSaved(next);
      setDraft(next);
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
    <Button type="submit" form="dolls-form" isLoading={mutation.isPending}>
      {m.save}
    </Button>
  );
  const textField = (field: DollTextField) => (
    <Input
      key={field}
      label={m.texts[field]}
      value={texts[field]}
      dir={texts[field] ? 'auto' : undefined}
      maxLength={DOLL_TEXT_LIMITS[field]}
      helperText={
        texts[field].trim() !== ''
          ? undefined
          : DOLL_REQUIRED_TEXTS.has(field)
            ? m.emptyShowsOriginal(DEFAULT_DOLL_SETTINGS.texts[field])
            : m.emptyNotShown
      }
      onChange={(event) => setText(field, event.target.value)}
    />
  );

  return (
    <form
      id="dolls-form"
      onSubmit={(event) => void onSubmit(event)}
      noValidate
      className="pb-24"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Text size="sm" muted>
          {savedAt ? m.lastSaved(format.dateTime(savedAt)) : m.neverSaved}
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

      <div className="mb-6 flex flex-col gap-3">
        <Callout>{m.howItWorks}</Callout>
        {dolls === undefined && (
          <Callout tone="warning">{m.dollsNotLoaded}</Callout>
        )}
        {dolls?.length === 0 && (
          <Callout tone="warning">
            {m.noDolls}{' '}
            <Link href="/products" className="font-medium underline">
              {m.openProducts}
            </Link>
          </Callout>
        )}
      </div>

      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{m.discountTitle}</CardTitle>
            <CardDescription>{m.discountHint}</CardDescription>
          </CardHeader>
          <Switch
            checked={discount.enabled}
            onChange={(enabled) => setDiscount({ enabled })}
            label={m.discountOn}
          />
          {discount.enabled && (
            <>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  label={m.discountKind}
                  value={discount.kind}
                  options={DOLL_DISCOUNT_KINDS.map((kind) => ({
                    value: kind,
                    label: m.kinds[kind],
                  }))}
                  onChange={(event) =>
                    // Its number meant something else: 5,000 dinars isn't 5,000 percent.
                    setDiscount({
                      kind: event.target.value as DollDiscountKind,
                      value: '',
                    })
                  }
                />
                <Input
                  label={m.values[discount.kind]}
                  value={discount.value}
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={12}
                  errorText={
                    isValueWrong ? m.valueProblems[discount.kind] : undefined
                  }
                  helperText={
                    discount.kind === 'percent' ? m.percentRounded : undefined
                  }
                  onChange={(event) =>
                    setDiscount({ value: event.target.value })
                  }
                />
              </div>
              {shown.discount.enabled && (
                <DiscountPreview
                  prices={prices.length > 0 ? prices : [EXAMPLE_PRICE]}
                  isExample={prices.length === 0}
                  discount={shown.discount}
                  m={m}
                />
              )}
            </>
          )}
        </Card>

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <Card>
            <CardHeader>
              <CardTitle>{m.slipTitle}</CardTitle>
              <CardDescription>{m.slipHint}</CardDescription>
            </CardHeader>
            <div className="flex flex-col gap-4">
              {textField('slipTitle')}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[11rem_minmax(0,1fr)]">
                {textField('nameLabel')}
                <Text size="sm" muted className="self-center sm:pt-5">
                  {m.nameIsHers}
                </Text>
                {SLIP_LINES.flat().map(textField)}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {(['withScrub', 'slipButton', 'soldOut'] as const).map(
                  textField,
                )}
              </div>
            </div>
          </Card>
          <Card className="xl:sticky xl:top-4">
            <CardHeader>
              <CardTitle>{m.preview}</CardTitle>
            </CardHeader>
            {dolls && dolls.length > 1 && (
              <div className="mb-4">
                <Select
                  label={m.previewDoll}
                  value={previewed.id}
                  options={dolls.map((doll) => ({
                    value: doll.id,
                    label:
                      shown.dolls[doll.id]?.name || nameIn(doll.name, isArabic),
                  }))}
                  onChange={(event) => setPreviewId(event.target.value)}
                />
              </div>
            )}
            <SlipPreview settings={shown} doll={previewed} />
          </Card>
        </div>

        {dolls && dolls.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>{m.wordsTitle}</CardTitle>
              <CardDescription>{m.wordsHint}</CardDescription>
            </CardHeader>
            <ul className="flex flex-col gap-4">
              {dolls.map((doll) => (
                <li key={doll.id}>
                  <OwnWords
                    doll={doll}
                    words={draft.dolls[doll.id] ?? NO_WORDS}
                    shared={{
                      ...shown.texts,
                      name: nameIn(doll.name, isArabic),
                    }}
                    onChange={(field, value) => setWord(doll.id, field, value)}
                    onEdit={() => setPreviewId(doll.id)}
                    m={m}
                  />
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>{m.homepageTitle}</CardTitle>
            <CardDescription>{m.homepageHint}</CardDescription>
          </CardHeader>
          <div className="mb-4 flex flex-col gap-2">
            <Switch
              checked={draft.cabinetEnabled}
              onChange={(cabinetEnabled) =>
                setDraft((current) => ({ ...current, cabinetEnabled }))
              }
              label={m.showCabinet}
            />
            {!draft.cabinetEnabled && (
              <Text size="sm" muted>
                {m.cabinetHidden}
              </Text>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(['eyebrow', 'title', 'pick'] as const).map(textField)}
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{m.twinCardTitle}</CardTitle>
            <CardDescription>{m.twinCardHint}</CardDescription>
          </CardHeader>
          <div className="mb-4 flex flex-col gap-2">
            <Switch
              checked={draft.twinEnabled}
              onChange={(twinEnabled) =>
                setDraft((current) => ({ ...current, twinEnabled }))
              }
              label={m.showTwin}
            />
            {!draft.twinEnabled && (
              <Text size="sm" muted>
                {m.twinHidden}
              </Text>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              ['twinTitle', 'twinText', 'friendTitle', 'friendText'] as const
            ).map(textField)}
          </div>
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
                  setDraft(saved);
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
