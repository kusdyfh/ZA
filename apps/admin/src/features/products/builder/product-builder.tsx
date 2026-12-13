'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button, Spinner, useToast } from '@za/ui';
import { ApiError } from '@/lib/api/client';
import { useColorsQuery } from '@/features/colors/api';
import { useSizesQuery } from '@/features/sizes/api';
import { useApiErrorMessage, useMessages } from '@/lib/i18n';
import {
  useChangeProductStatusMutation,
  useCreateProductMutation,
  useUpdateProductMutation,
} from '../api';
import {
  useProductColorNotesQuery,
  useSetProductColorNotesMutation,
} from '../color-notes-api';
import { useProductMediaQuery, useSetProductMediaMutation } from '../media-api';
import { useProductVariantsQuery } from '../variants-api';
import { productMessages } from '../messages';
import type { Product, ProductStatus } from '../types';
import {
  useSetStockLevelsMutation,
  useStockLevelsQuery,
  useSyncVariantsMutation,
} from './api';
import {
  buildDetailsSchema,
  DetailsStep,
  detailsDefaults,
  type DetailsValues,
} from './details-step';
import { MediaStep } from './media-step';
import {
  comboKey,
  loadedPhotoAlt,
  mediaToDraft,
  parseStock,
  stockChanges,
  toColorNotesPayload,
  toMediaPayload,
  toVariantSyncPayload,
  variantToDraft,
  type DraftMedia,
  type DraftVariant,
} from './model';
import { ReviewStep } from './review-step';
import { Stepper, type StepInfo, type StepKey } from './stepper';
import {
  checkMedia,
  checkVariants,
  readiness,
  type RowErrors,
  type VariantField,
} from './validation';
import { VariantsStep, type VariantsDraft } from './variants-step';

const STEP_ORDER: StepKey[] = ['details', 'variants', 'media', 'review'];

/** Compared to know whether the variants have unsaved changes. */
function variantsSignature(rows: DraftVariant[]): string {
  return JSON.stringify(
    rows.map((row) => [
      row.id ?? null,
      row.colorId,
      row.sizeId,
      row.sku.trim(),
      row.barcode.trim(),
      row.priceOverride.trim(),
      row.stock.trim(),
    ]),
  );
}

function mediaSignature(entries: DraftMedia[]): string {
  return JSON.stringify(toMediaPayload(entries));
}

/** Where a server-reported variant problem belongs: `variants[3].sku` → row 3's SKU cell. */
function mapServerVariantErrors(
  error: unknown,
  rows: DraftVariant[],
): RowErrors<VariantField> {
  const mapped: RowErrors<VariantField> = {};
  if (!(error instanceof ApiError) || !error.details) return mapped;
  for (const detail of error.details) {
    const match = /^variants\[(\d+)\]\.(\w+)$/.exec(detail.field);
    const row = match ? rows[Number(match[1])] : undefined;
    if (!match || !row) continue;
    const field: VariantField =
      match[2] === 'sku' ||
      match[2] === 'barcode' ||
      match[2] === 'priceOverride'
        ? match[2]
        : 'combination';
    (mapped[row.key] ??= {})[field] = detail.message.replace(/^Row \d+: /, '');
  }
  return mapped;
}

/**
 * The admin's one place to set up a product, new or existing: details →
 * variants & stock → photos → review & publish. Each step keeps what was
 * typed while moving around; "Save & continue" checks the step and saves it
 * in one go (the variants and photos are each sent as a whole set, which the
 * server validates and applies all-or-nothing). Publishing first saves
 * anything unsaved, then asks the server to make the product Active, which
 * it only does when the product is complete.
 */
export function ProductBuilder({ product }: { product?: Product }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const messages = useMessages(productMessages);
  const t = messages.builder;
  const STEP_LABELS = t.steps;
  const describeError = useApiErrorMessage();
  const detailsSchema = useMemo(
    () => buildDetailsSchema(messages.details),
    [messages],
  );
  const isNew = !product;
  const productId = product?.id ?? '';

  const requested = searchParams.get('step') as StepKey | null;
  const [step, setStep] = useState<StepKey>(
    requested && STEP_ORDER.includes(requested) && !isNew
      ? requested
      : 'details',
  );
  const [shown, setShown] = useState<Record<StepKey, boolean>>({
    details: false,
    variants: false,
    media: false,
    review: false,
  });
  const reveal = (key: StepKey) =>
    setShown((current) => ({ ...current, [key]: true }));

  const form = useForm<DetailsValues>({
    resolver: zodResolver(detailsSchema),
    defaultValues: detailsDefaults(product),
    mode: 'onTouched',
  });
  const details = form.watch();
  const detailsDirty = form.formState.isDirty;
  const detailsValid = detailsSchema.safeParse(details).success;

  const colorsQuery = useColorsQuery({ limit: 100 });
  const colorsPage = colorsQuery.data;
  const { data: sizesPage } = useSizesQuery({ limit: 100 });
  const colors = useMemo(() => colorsPage?.data ?? [], [colorsPage]);
  const sizes = useMemo(() => sizesPage?.data ?? [], [sizesPage]);

  const variantsQuery = useProductVariantsQuery(productId);
  const variantIds = useMemo(
    () => (variantsQuery.data ?? []).map((variant) => variant.id),
    [variantsQuery.data],
  );
  const stockQuery = useStockLevelsQuery(variantIds);
  const mediaQuery = useProductMediaQuery(productId);
  const colorNotesQuery = useProductColorNotesQuery(productId);
  const stockEnabled = !stockQuery.isError;
  // Like stock: if the notes can't be read, the step works without them.
  const colorNotesEnabled = !colorNotesQuery.isError;

  const [variants, setVariants] = useState<VariantsDraft | null>(
    isNew ? { rows: [], parked: [], excluded: new Set() } : null,
  );
  const [savedVariants, setSavedVariants] = useState(variantsSignature([]));
  const [serverVariantErrors, setServerVariantErrors] = useState<
    RowErrors<VariantField>
  >({});
  const [media, setMedia] = useState<DraftMedia[] | null>(isNew ? [] : null);
  const [savedMedia, setSavedMedia] = useState(mediaSignature([]));
  /** Each color's note as typed, by color id; kept when a color is unticked, in case it comes back. */
  const [colorNotes, setColorNotes] = useState<Record<string, string> | null>(
    isNew ? {} : null,
  );
  const [savedColorNotes, setSavedColorNotes] = useState<
    Record<string, string>
  >({});

  // Load the saved variants (with their stock) and media once, into the working copy.
  const stockSettled =
    variantIds.length === 0 || stockQuery.isSuccess || stockQuery.isError;
  useEffect(() => {
    if (variants !== null || !variantsQuery.data || !stockSettled) return;
    const levels = new Map(
      (stockQuery.data ?? []).map((level) => [level.variantId, level]),
    );
    const rows = variantsQuery.data.map((variant) => {
      const level = levels.get(variant.id);
      return variantToDraft(
        variant,
        level
          ? {
              quantity: level.quantity,
              reserved: Math.max(0, level.quantity - level.available),
            }
          : undefined,
      );
    });
    setVariants({ rows, parked: [], excluded: new Set() });
    setSavedVariants(variantsSignature(rows));
  }, [variants, variantsQuery.data, stockQuery.data, stockSettled]);

  useEffect(() => {
    // Colors name the photos whose description is only a file name.
    if (media !== null || !mediaQuery.data || colorsQuery.isPending) return;
    const entries = mediaQuery.data.map((item) =>
      mediaToDraft({
        type: item.type,
        url: item.url,
        altText:
          item.type === 'IMAGE'
            ? loadedPhotoAlt(
                item.altText,
                product?.name ?? '',
                colors.find((color) => color.id === item.colorId)?.name,
              )
            : (item.altText ?? ''),
        isCover: item.isCover,
        colorId: item.colorId,
        framing: item.framing,
      }),
    );
    setMedia(entries);
    setSavedMedia(mediaSignature(entries));
  }, [media, mediaQuery.data, colorsQuery.isPending, colors, product?.name]);

  useEffect(() => {
    if (colorNotes !== null) return;
    if (colorNotesQuery.isError) {
      setColorNotes({});
      return;
    }
    if (!colorNotesQuery.data) return;
    const loaded = Object.fromEntries(
      colorNotesQuery.data.map((item) => [item.colorId, item.note]),
    );
    setColorNotes(loaded);
    setSavedColorNotes(loaded);
  }, [colorNotes, colorNotesQuery.data, colorNotesQuery.isError]);

  const rows = useMemo(() => variants?.rows ?? [], [variants]);
  const entries = useMemo(() => media ?? [], [media]);
  const variantsDirty =
    variants !== null && variantsSignature(rows) !== savedVariants;
  const mediaDirty = media !== null && mediaSignature(entries) !== savedMedia;

  const variantCheck = useMemo(
    () =>
      checkVariants(rows, {
        trackStock: stockEnabled,
        messages: messages.validation,
      }),
    [rows, stockEnabled, messages],
  );
  const productColorIds = useMemo(
    () =>
      new Set(
        rows
          .map((row) => row.colorId)
          .filter((id): id is string => id !== null),
      ),
    [rows],
  );
  const productColors = useMemo(
    () => colors.filter((color) => productColorIds.has(color.id)),
    [colors, productColorIds],
  );
  // Only the colors the product is sold in count: an unticked color's note is not sent.
  const colorNotesPayload = useMemo(
    () => toColorNotesPayload(colorNotes ?? {}, productColorIds),
    [colorNotes, productColorIds],
  );
  const colorNotesDirty =
    colorNotesEnabled &&
    colorNotes !== null &&
    JSON.stringify(colorNotesPayload) !==
      JSON.stringify(toColorNotesPayload(savedColorNotes, productColorIds));
  /** The variants step holds the variants (with stock) and the color notes. */
  const variantsStepDirty = variantsDirty || colorNotesDirty;
  const colorName = (id: string) =>
    colors.find((color) => color.id === id)?.name ?? t.removedColor;
  const mediaCheck = checkMedia(
    entries,
    productColorIds,
    colorName,
    messages.validation,
  );
  const checklist = readiness({
    details: {
      name: details.name ?? '',
      sku: details.sku ?? '',
      categoryId: details.categoryId ?? '',
      price: Number(details.price) || 0,
    },
    variants: rows,
    media: entries,
    variantCheck,
    mediaCheck,
    messages: messages.validation,
  });

  const createMutation = useCreateProductMutation();
  const updateMutation = useUpdateProductMutation();
  const statusMutation = useChangeProductStatusMutation();
  const syncMutation = useSyncVariantsMutation(productId);
  const stockMutation = useSetStockLevelsMutation();
  const mediaMutation = useSetProductMediaMutation(productId);
  const colorNotesMutation = useSetProductColorNotesMutation(productId);
  const [isPublishing, setIsPublishing] = useState(false);
  // Success is confirmed in the action bar itself, where the admin is looking (a toast would cover the buttons).
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const isSaving =
    createMutation.isPending ||
    updateMutation.isPending ||
    syncMutation.isPending ||
    stockMutation.isPending ||
    mediaMutation.isPending ||
    colorNotesMutation.isPending ||
    statusMutation.isPending ||
    isPublishing;

  const anyDirty = detailsDirty || variantsStepDirty || mediaDirty;
  useEffect(() => {
    if (!anyDirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [anyDirty]);

  function goTo(key: StepKey) {
    setStep(key);
    if (!isNew) window.history.replaceState(null, '', `?step=${key}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveDetails(): Promise<boolean> {
    reveal('details');
    const isValid = await form.trigger();
    const parsed = detailsSchema.safeParse(form.getValues());
    if (!isValid || !parsed.success) {
      showToast({ tone: 'danger', title: t.checkFields });
      return false;
    }
    // Empty optional fields are left out: no slug lets the server derive it, no brand means none.
    const { slug, brandId, ...required } = parsed.data;
    const values = {
      ...required,
      ...(slug?.trim() ? { slug: slug.trim() } : {}),
      ...(brandId ? { brandId } : {}),
    };
    try {
      if (isNew) {
        const created = await createMutation.mutateAsync(values);
        showToast({
          tone: 'success',
          title: t.created,
          description: t.createdDescription,
        });
        router.replace(`/products/${created.id}?step=variants`);
        return false;
      }
      const updated = await updateMutation.mutateAsync({
        id: productId,
        values,
      });
      form.reset(detailsDefaults(updated));
      setNotice(t.detailsSaved);
      return true;
    } catch (error) {
      showToast({
        tone: 'danger',
        title: t.couldNotSaveDetails,
        description: describeError(error),
      });
      return false;
    }
  }

  async function saveVariants(): Promise<boolean> {
    reveal('variants');
    if (!variants) return false;
    if (!variantCheck.isValid) {
      showToast({ tone: 'danger', title: t.fixVariants });
      return false;
    }
    let next: DraftVariant[];
    try {
      const saved = await syncMutation.mutateAsync(
        toVariantSyncPayload(variants.rows),
      );
      const byCombo = new Map(
        saved.map((variant) => [
          comboKey(variant.colorId, variant.sizeId),
          variant,
        ]),
      );
      next = variants.rows.map((row) => ({
        ...row,
        id: byCombo.get(comboKey(row.colorId, row.sizeId))?.id ?? row.id,
      }));
      setServerVariantErrors({});
    } catch (error) {
      setServerVariantErrors(mapServerVariantErrors(error, variants.rows));
      showToast({
        tone: 'danger',
        title: t.couldNotSaveVariants,
        description: describeError(error),
      });
      return false;
    }

    let stockFailed = false;
    if (stockEnabled) {
      const changes = stockChanges(next);
      try {
        const levels =
          changes.length > 0 ? await stockMutation.mutateAsync(changes) : [];
        const byId = new Map(levels.map((level) => [level.variantId, level]));
        next = next.map((row) => {
          const level = row.id ? byId.get(row.id) : undefined;
          if (level) {
            return {
              ...row,
              stock: String(level.quantity),
              savedStock: level.quantity,
              reserved: Math.max(0, level.quantity - level.available),
            };
          }
          // New variants with no stock entered start at 0.
          return row.savedStock === null
            ? { ...row, savedStock: parseStock(row.stock) ?? 0 }
            : row;
        });
      } catch (error) {
        stockFailed = true;
        showToast({
          tone: 'danger',
          title: t.stockNotUpdated,
          description: describeError(error),
        });
      }
    }

    setVariants({
      rows: next,
      parked: variants.parked.filter((row) => !row.id),
      excluded: variants.excluded,
    });
    if (!stockFailed) {
      setSavedVariants(variantsSignature(next));
      setNotice(t.variantsSaved);
    } else {
      // The variants themselves are saved; only the stock column stays unsaved.
      setSavedVariants(
        variantsSignature(
          next.map((row) => ({
            ...row,
            stock: row.savedStock === null ? '' : String(row.savedStock),
          })),
        ),
      );
    }
    return !stockFailed;
  }

  async function saveColorNotes(): Promise<boolean> {
    try {
      await colorNotesMutation.mutateAsync(colorNotesPayload);
      setSavedColorNotes(
        Object.fromEntries(
          colorNotesPayload.map((item) => [item.colorId, item.note]),
        ),
      );
      return true;
    } catch (error) {
      showToast({
        tone: 'danger',
        title: t.couldNotSaveColorNotes,
        description: describeError(error),
      });
      return false;
    }
  }

  /** The variants first: a note is only accepted for a color the product is sold in. */
  async function saveVariantsStep(): Promise<boolean> {
    reveal('variants');
    if (variantsDirty && !(await saveVariants())) return false;
    if (colorNotesDirty) {
      if (!(await saveColorNotes())) return false;
      if (!variantsDirty) setNotice(t.colorNotesSaved);
    }
    return true;
  }

  async function saveMedia(): Promise<boolean> {
    reveal('media');
    if (!media) return false;
    if (variantsDirty && !(await saveVariants())) {
      // Photos are tied to the product's colors, so its variants must be saved first.
      goTo('variants');
      return false;
    }
    if (!mediaCheck.isValid) {
      showToast({ tone: 'danger', title: t.fixPhotos });
      return false;
    }
    try {
      await mediaMutation.mutateAsync(toMediaPayload(media));
      setSavedMedia(mediaSignature(media));
      setNotice(t.photosSaved);
      return true;
    } catch (error) {
      showToast({
        tone: 'danger',
        title: t.couldNotSavePhotos,
        description: describeError(error),
      });
      return false;
    }
  }

  /** Saves every step with unsaved changes, in order; stops at (and shows) the first that can't be saved. */
  async function saveAll(): Promise<boolean> {
    const pending: Array<[StepKey, boolean, () => Promise<boolean>]> = [
      ['details', detailsDirty, saveDetails],
      ['variants', variantsStepDirty, saveVariantsStep],
      ['media', mediaDirty, saveMedia],
    ];
    for (const [key, isDirty, save] of pending) {
      if (isDirty && !(await save())) {
        goTo(key);
        return false;
      }
    }
    return true;
  }

  async function changeStatus(status: ProductStatus, successTitle: string) {
    setIsPublishing(true);
    try {
      if (!(await saveAll())) return;
      if (status === 'ACTIVE') {
        const missing = checklist.find((item) => item.blocking && !item.ok);
        if (missing) {
          showToast({
            tone: 'danger',
            title: t.notReady,
            description: t.stillNeeded(missing.label),
          });
          return;
        }
      }
      if (product?.status !== status) {
        await statusMutation.mutateAsync({ id: productId, status });
      }
      setNotice(successTitle);
    } catch (error) {
      showToast({
        tone: 'danger',
        title: t.couldNotChangeStatus,
        description: describeError(error),
      });
    } finally {
      setIsPublishing(false);
    }
  }

  async function saveAndContinue() {
    const index = STEP_ORDER.indexOf(step);
    const save =
      step === 'details'
        ? saveDetails
        : step === 'variants'
          ? saveVariantsStep
          : saveMedia;
    const isDirty =
      step === 'details'
        ? detailsDirty
        : step === 'variants'
          ? variantsStepDirty
          : mediaDirty;
    const isValid =
      step === 'details'
        ? detailsValid
        : step === 'variants'
          ? variantCheck.isValid
          : mediaCheck.isValid;
    if (!isDirty && !isNew) {
      if (!isValid) {
        reveal(step);
        showToast({ tone: 'danger', title: t.stepNeedsAttention });
        return;
      }
      goTo(STEP_ORDER[index + 1]!);
      return;
    }
    if (await save()) goTo(STEP_ORDER[index + 1]!);
  }

  const savedVariantCount = variantsQuery.data?.length ?? 0;
  const savedHasCover = (mediaQuery.data ?? []).some((item) => item.isCover);
  const blockersOpen = checklist.some((item) => item.blocking && !item.ok);
  const steps: StepInfo[] = [
    {
      key: 'details',
      label: STEP_LABELS.details,
      hint: t.detailsHint,
      isDirty: detailsDirty,
      state:
        !detailsValid && (shown.details || !isNew)
          ? 'attention'
          : !isNew && !detailsDirty
            ? 'complete'
            : 'todo',
    },
    {
      key: 'variants',
      label: STEP_LABELS.variants,
      hint: t.variantCount(rows.length),
      isDirty: variantsStepDirty,
      state: isNew
        ? 'locked'
        : !variantCheck.isValid && (shown.variants || savedVariantCount > 0)
          ? 'attention'
          : savedVariantCount > 0 && !variantsStepDirty
            ? 'complete'
            : 'todo',
    },
    {
      key: 'media',
      label: STEP_LABELS.media,
      hint: t.itemCount(entries.length),
      isDirty: mediaDirty,
      state: isNew
        ? 'locked'
        : !mediaCheck.isValid && (shown.media || entries.length > 0)
          ? 'attention'
          : savedHasCover && !mediaDirty
            ? 'complete'
            : 'todo',
    },
    {
      key: 'review',
      label: STEP_LABELS.review,
      hint:
        product?.status === 'ACTIVE'
          ? t.liveHint
          : blockersOpen
            ? t.notReadyHint
            : t.readyHint,
      isDirty: false,
      state: isNew
        ? 'locked'
        : product?.status === 'ACTIVE' && !anyDirty && !blockersOpen
          ? 'complete'
          : 'todo',
    },
  ];

  const isLoadingDrafts =
    !isNew && (variants === null || media === null || colorNotes === null);
  const index = STEP_ORDER.indexOf(step);
  const unsavedSteps = [
    detailsDirty && STEP_LABELS.details,
    variantsStepDirty && STEP_LABELS.variants,
    mediaDirty && STEP_LABELS.media,
  ].filter((label): label is string => Boolean(label));

  return (
    <div>
      <Stepper steps={steps} current={step} onSelect={goTo} />

      <section aria-labelledby="builder-step-title">
        <h2 id="builder-step-title" className="sr-only">
          {t.stepHeading(index + 1, STEP_LABELS[step])}
        </h2>

        {step === 'details' && <DetailsStep form={form} isNew={isNew} />}

        {step !== 'details' && isLoadingDrafts && (
          <div className="flex justify-center py-12">
            <Spinner />
          </div>
        )}

        {step === 'variants' && variants && (
          <VariantsStep
            draft={variants}
            onChange={(draft) => {
              setVariants(draft);
              setServerVariantErrors({});
            }}
            productSku={details.sku ?? ''}
            productPrice={Number(details.price) || undefined}
            colors={colors}
            sizes={sizes}
            check={variantCheck}
            serverErrors={serverVariantErrors}
            showErrors={shown.variants}
            stockEnabled={stockEnabled}
            colorNotes={colorNotesEnabled ? (colorNotes ?? {}) : null}
            onColorNotesChange={setColorNotes}
          />
        )}

        {step === 'media' && media && (
          <MediaStep
            entries={media}
            onChange={setMedia}
            productName={details.name ?? product?.name ?? ''}
            productColors={productColors}
            check={mediaCheck}
            showErrors={shown.media}
          />
        )}

        {step === 'review' && variants && media && (
          <ReviewStep
            details={details}
            currency={product?.currency ?? 'IQD'}
            status={product?.status ?? null}
            variants={rows}
            media={entries}
            colors={colors}
            sizes={sizes}
            colorNotes={colorNotesPayload}
            items={checklist}
            unsavedSteps={unsavedSteps}
            onGoTo={goTo}
          />
        )}
      </section>

      <div className="sticky bottom-0 z-10 -mx-4 mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 dark:border-neutral-800 dark:bg-neutral-950/95">
        <div>
          {index > 0 && (
            <Button
              variant="outline"
              leadingIcon={<ArrowLeft className="h-4 w-4 rtl:rotate-180" />}
              onClick={() => goTo(STEP_ORDER[index - 1]!)}
            >
              {t.back}
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span role="status" aria-live="polite" className="text-sm">
            {notice ? (
              <span className="text-success-500">{notice}</span>
            ) : anyDirty ? (
              <span className="text-warning-500">{t.unsavedChanges}</span>
            ) : null}
          </span>
          {step !== 'review' ? (
            <Button
              isLoading={isSaving}
              disabled={isLoadingDrafts && step !== 'details'}
              onClick={() => void saveAndContinue()}
            >
              {isNew
                ? t.createAndContinue
                : (
                      step === 'details'
                        ? detailsDirty
                        : step === 'variants'
                          ? variantsStepDirty
                          : mediaDirty
                    )
                  ? t.saveAndContinue
                  : t.continue}
              <ArrowRight
                className="ms-2 h-4 w-4 rtl:rotate-180"
                aria-hidden="true"
              />
            </Button>
          ) : product?.status === 'ACTIVE' ? (
            <>
              <Button
                variant="outline"
                isLoading={isSaving}
                onClick={() => void changeStatus('DRAFT', t.movedToDraft)}
              >
                {t.unpublish}
              </Button>
              <Button
                isLoading={isSaving}
                disabled={!anyDirty}
                onClick={() => void changeStatus('ACTIVE', t.changesLive)}
              >
                {t.saveChanges}
              </Button>
            </>
          ) : (
            <>
              {product?.status === 'DRAFT' && (
                <Button
                  variant="ghost"
                  isLoading={isSaving}
                  onClick={() => void changeStatus('ARCHIVED', t.archived)}
                >
                  {t.archive}
                </Button>
              )}
              <Button
                variant="outline"
                isLoading={isSaving}
                onClick={() => void changeStatus('DRAFT', t.draftSaved)}
              >
                {t.saveDraft}
              </Button>
              <Button
                isLoading={isSaving}
                disabled={blockersOpen}
                onClick={() => void changeStatus('ACTIVE', t.published)}
              >
                {t.publish}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
