'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { ImageUp, Trash2 } from 'lucide-react';
import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Switch,
  Tabs,
  Text,
  Textarea,
  useToast,
} from '@za/ui';
import { mediaSrc } from '@/features/products/builder/media-preview';
import { uploadProductMediaFile } from '@/features/products/media-api';
import { useApiErrorMessage, useFormat, useMessages } from '@/lib/i18n';
import { useUpdateInvoiceSettingsMutation } from './api';
import { InvoiceDocument } from './invoice-document';
import { invoiceMessages } from './messages';
import { SAMPLE_DELIVERY_METHOD, SAMPLE_INVOICE_ORDER } from './sample-order';
import { ScaledPreview } from './scaled-preview';
import {
  DEFAULT_FOOTER_NOTE,
  DEFAULT_INVOICE_SETTINGS,
  HEX_COLOR_PATTERN,
  INVOICE_FONT_SCALES,
  INVOICE_LANGUAGES,
  INVOICE_PAPER_SIZES,
  INVOICE_TEXT_LIMITS,
  LOGO_URL_PATTERN,
  settingsOf,
  type InvoiceCopyKind,
  type InvoiceSettings,
} from './types';

type Messages = (typeof invoiceMessages)['en'];

const { short: SHORT, url: URL_MAX, long: LONG } = INVOICE_TEXT_LIMITS;

/** The same rules the API applies, with messages in the dashboard's language. */
export function buildInvoiceSettingsSchema(m: Messages) {
  const text = (max: number) => z.string().trim().max(max, m.tooLong(max));
  return z
    .object({
      storeName: text(SHORT),
      logoUrl: text(URL_MAX).regex(LOGO_URL_PATTERN, m.invalidLogoUrl),
      phone: text(SHORT),
      address: text(LONG),
      email: text(SHORT),
      website: text(SHORT),
      extraInfo: text(SHORT),
      language: z.enum(INVOICE_LANGUAGES),
      paperSize: z.enum(INVOICE_PAPER_SIZES),
      fontScale: z.enum(INVOICE_FONT_SCALES),
      accentColor: z.string().trim().regex(HEX_COLOR_PATTERN, m.invalidColor),
      title: text(SHORT),
      headerNote: text(LONG),
      footerNote: text(LONG),
      policyText: text(LONG),
      storeCopyEnabled: z.boolean(),
      storeCopyLabel: text(SHORT),
      storeCopyNote: text(LONG),
      customerCopyEnabled: z.boolean(),
      customerCopyLabel: text(SHORT),
      customerCopyNote: text(LONG),
      showSku: z.boolean(),
      showCustomerEmail: z.boolean(),
      showPaymentStatus: z.boolean(),
      showOrderNotes: z.boolean(),
      showCollectBox: z.boolean(),
      showSignatures: z.boolean(),
    })
    .refine((values) => values.storeCopyEnabled || values.customerCopyEnabled, {
      message: m.keepOneCopy,
      path: ['customerCopyEnabled'],
    });
}

/** A few ready-made accent colours; any other can be picked or typed. */
const ACCENT_SWATCHES = [
  '#E8567F',
  '#111827',
  '#1E3A8A',
  '#0F766E',
  '#B45309',
  '#7C3AED',
];

const VISIBILITY_FIELDS = [
  'showSku',
  'showCustomerEmail',
  'showPaymentStatus',
  'showOrderNotes',
  'showCollectBox',
  'showSignatures',
] as const;

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {hint && <CardDescription>{hint}</CardDescription>}
      </CardHeader>
      <div className="flex flex-col gap-4">{children}</div>
    </Card>
  );
}

export function InvoiceDesignForm({
  initial,
  updatedAt,
}: {
  initial: InvoiceSettings;
  updatedAt: string | null;
}) {
  const m = useMessages(invoiceMessages);
  const format = useFormat();
  const describeError = useApiErrorMessage();
  const { showToast } = useToast();
  const mutation = useUpdateInvoiceSettingsMutation();
  const schema = useMemo(() => buildInvoiceSettingsSchema(m), [m]);
  const [previewCopy, setPreviewCopy] = useState<InvoiceCopyKind>('customer');
  const [savedAt, setSavedAt] = useState(updatedAt);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<InvoiceSettings>({
    resolver: zodResolver(schema),
    defaultValues: initial,
    mode: 'onChange',
  });
  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isDirty },
  } = form;
  const values = watch();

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

  const onSubmit = handleSubmit(
    async (submitted) => {
      try {
        const saved = await mutation.mutateAsync(submitted);
        reset(settingsOf(saved));
        setSavedAt(saved.updatedAt);
        showToast({ tone: 'success', title: m.saved });
      } catch (error) {
        showToast({
          tone: 'danger',
          title: m.couldNotSave,
          description: describeError(error),
        });
      }
    },
    () => showToast({ tone: 'danger', title: m.fixErrors }),
  );

  function restoreDefaults() {
    // Keep the saved design as the baseline, so the form shows as changed until saved.
    reset({ ...DEFAULT_INVOICE_SETTINGS }, { keepDefaultValues: true });
    showToast({ tone: 'info', title: m.restoreDefaultsDone });
  }

  async function handleLogoFile(file: File | undefined) {
    if (!file) return;
    setIsUploading(true);
    try {
      const url = await uploadProductMediaFile(file);
      setValue('logoUrl', url, { shouldDirty: true, shouldValidate: true });
      showToast({ tone: 'success', title: m.logoUploaded });
    } catch (error) {
      showToast({
        tone: 'danger',
        title: m.couldNotUploadLogo,
        description: describeError(error),
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  // The preview follows the form as it is typed; a half-typed colour falls back inside the document.
  const preview: InvoiceSettings = { ...DEFAULT_INVOICE_SETTINGS, ...values };
  const previewLanguage = preview.language;
  const copyError = errors.customerCopyEnabled?.message;
  const logoUrl = values.logoUrl.trim();
  const showLogo = logoUrl !== '' && LOGO_URL_PATTERN.test(logoUrl);

  const options = <K extends string>(
    keys: readonly K[],
    labels: Record<string, string>,
  ) => keys.map((key) => ({ value: key, label: labels[key] ?? key }));

  const saveButton = (
    <Button
      type="submit"
      form="invoice-design-form"
      isLoading={mutation.isPending}
    >
      {m.save}
    </Button>
  );

  return (
    <form
      id="invoice-design-form"
      onSubmit={onSubmit}
      noValidate
      className="pb-24"
    >
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Text size="sm" muted>
          {savedAt ? m.lastSaved(format.dateTime(savedAt)) : m.usingDefaults}
        </Text>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={restoreDefaults}>
            {m.restoreDefaults}
          </Button>
          {saveButton}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <Section title={m.storeSection} hint={m.storeSectionHint}>
            <Input
              label={m.storeName}
              errorText={errors.storeName?.message}
              maxLength={SHORT}
              {...register('storeName')}
            />

            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
                {m.logo}
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex h-16 w-32 items-center justify-center overflow-hidden rounded-md border border-dashed border-neutral-300 bg-white dark:border-neutral-700">
                  {showLogo ? (
                    // eslint-disable-next-line @next/next/no-img-element -- an uploaded logo at an arbitrary address
                    <img
                      src={mediaSrc(logoUrl)}
                      alt=""
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <ImageUp
                      className="h-6 w-6 text-neutral-400"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(event) =>
                    void handleLogoFile(event.target.files?.[0])
                  }
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  isLoading={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {isUploading
                    ? m.uploadingLogo
                    : showLogo
                      ? m.replaceLogo
                      : m.uploadLogo}
                </Button>
                {logoUrl !== '' && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    leadingIcon={
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    }
                    onClick={() =>
                      setValue('logoUrl', '', {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                  >
                    {m.removeLogo}
                  </Button>
                )}
              </div>
              <Input
                label={m.logoUrl}
                helperText={m.logoUrlHint}
                errorText={errors.logoUrl?.message}
                dir="ltr"
                placeholder="https://"
                maxLength={URL_MAX}
                labelClassName="font-normal text-neutral-600 dark:text-neutral-400"
                {...register('logoUrl')}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label={m.phone}
                dir="ltr"
                errorText={errors.phone?.message}
                maxLength={SHORT}
                {...register('phone')}
              />
              <Input
                label={m.email}
                dir="ltr"
                errorText={errors.email?.message}
                maxLength={SHORT}
                {...register('email')}
              />
              <Input
                label={m.website}
                dir="ltr"
                errorText={errors.website?.message}
                maxLength={SHORT}
                {...register('website')}
              />
              <Input
                label={m.extraInfo}
                helperText={m.extraInfoHint}
                errorText={errors.extraInfo?.message}
                maxLength={SHORT}
                {...register('extraInfo')}
              />
            </div>
            <Textarea
              label={m.address}
              rows={2}
              errorText={errors.address?.message}
              maxLength={LONG}
              {...register('address')}
            />
          </Section>

          <Section title={m.lookSection} hint={m.lookSectionHint}>
            <div className="grid gap-4 sm:grid-cols-3">
              <Select
                label={m.language}
                helperText={m.languageHint}
                options={options(INVOICE_LANGUAGES, m.languages)}
                {...register('language', {
                  // An untouched default thank-you line follows the language.
                  onChange: (event: { target: { value: string } }) => {
                    const next = event.target.value === 'en' ? 'en' : 'ar';
                    const previous = next === 'en' ? 'ar' : 'en';
                    if (
                      form.getValues('footerNote').trim() ===
                      DEFAULT_FOOTER_NOTE[previous]
                    ) {
                      setValue('footerNote', DEFAULT_FOOTER_NOTE[next], {
                        shouldDirty: true,
                      });
                    }
                  },
                })}
              />
              <Select
                label={m.paperSize}
                options={options(INVOICE_PAPER_SIZES, m.paperSizes)}
                {...register('paperSize')}
              />
              <Select
                label={m.fontScale}
                options={options(INVOICE_FONT_SCALES, m.fontScales)}
                {...register('fontScale')}
              />
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
                {m.accentColor}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {ACCENT_SWATCHES.map((color) => {
                  const isSelected = values.accentColor.toUpperCase() === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      aria-label={m.accentColorSwatch(color)}
                      aria-pressed={isSelected}
                      title={color}
                      onClick={() =>
                        setValue('accentColor', color, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                      className={`h-8 w-8 rounded-full border-2 ${
                        isSelected
                          ? 'border-neutral-900 ring-2 ring-pink-500/40 dark:border-white'
                          : 'border-white shadow-sm dark:border-neutral-700'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  );
                })}
                {/* One field, two ways to set it: the colour picker and the typed code. */}
                <Controller
                  control={control}
                  name="accentColor"
                  render={({ field }) => (
                    <>
                      <input
                        type="color"
                        aria-label={m.accentColor}
                        value={
                          HEX_COLOR_PATTERN.test(field.value)
                            ? field.value
                            : DEFAULT_INVOICE_SETTINGS.accentColor
                        }
                        onChange={(event) =>
                          field.onChange(event.target.value.toUpperCase())
                        }
                        className="h-8 w-10 cursor-pointer rounded border border-neutral-300 bg-white p-0.5 dark:border-neutral-700 dark:bg-neutral-900"
                      />
                      <div className="w-32">
                        <Input
                          ref={field.ref}
                          name={field.name}
                          value={field.value}
                          onChange={(event) =>
                            field.onChange(event.target.value)
                          }
                          onBlur={field.onBlur}
                          aria-label={m.accentColor}
                          aria-invalid={Boolean(errors.accentColor)}
                          dir="ltr"
                          maxLength={7}
                          className="h-8 font-mono text-sm uppercase"
                        />
                      </div>
                    </>
                  )}
                />
              </div>
              {errors.accentColor?.message ? (
                <p className="text-danger-500 text-xs">
                  {errors.accentColor.message}
                </p>
              ) : (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {m.accentColorHint}
                </p>
              )}
            </div>
          </Section>

          <Section title={m.textSection} hint={m.textSectionHint}>
            <Input
              label={m.invoiceTitle}
              helperText={m.invoiceTitleHint}
              errorText={errors.title?.message}
              maxLength={SHORT}
              {...register('title')}
            />
            <Textarea
              label={m.headerNote}
              rows={2}
              errorText={errors.headerNote?.message}
              maxLength={LONG}
              {...register('headerNote')}
            />
            <Textarea
              label={m.footerNote}
              helperText={m.footerNoteHint}
              rows={2}
              errorText={errors.footerNote?.message}
              maxLength={LONG}
              {...register('footerNote')}
            />
            <Textarea
              label={m.policyText}
              helperText={m.policyTextHint}
              rows={4}
              errorText={errors.policyText?.message}
              maxLength={LONG}
              {...register('policyText')}
            />
          </Section>

          <Section title={m.copiesSection} hint={m.copiesSectionHint}>
            <div className="grid gap-4 md:grid-cols-2">
              {(['store', 'customer'] as const).map((copy) => {
                const enabled =
                  copy === 'store' ? 'storeCopyEnabled' : 'customerCopyEnabled';
                const label =
                  copy === 'store' ? 'storeCopyLabel' : 'customerCopyLabel';
                const note =
                  copy === 'store' ? 'storeCopyNote' : 'customerCopyNote';
                return (
                  <div
                    key={copy}
                    className="flex flex-col gap-3 rounded-md border border-neutral-200 p-4 dark:border-neutral-700"
                  >
                    <div>
                      <p className="font-medium text-neutral-900 dark:text-neutral-50">
                        {copy === 'store' ? m.storeCopy : m.customerCopy}
                      </p>
                      <Text size="sm" muted>
                        {copy === 'store'
                          ? m.storeCopyHint
                          : m.customerCopyHint}
                      </Text>
                    </div>
                    <Controller
                      control={control}
                      name={enabled}
                      render={({ field }) => (
                        <Switch
                          label={m.printThisCopy}
                          checked={field.value}
                          onChange={(checked) => {
                            field.onChange(checked);
                            // Re-check the "at least one copy" rule on both switches.
                            void form.trigger('customerCopyEnabled');
                          }}
                        />
                      )}
                    />
                    <Input
                      label={m.copyLabel}
                      helperText={m.copyLabelHint}
                      placeholder={
                        copy === 'store' ? m.storeCopy : m.customerCopy
                      }
                      errorText={errors[label]?.message}
                      maxLength={SHORT}
                      {...register(label)}
                    />
                    <Textarea
                      label={m.copyNote}
                      rows={2}
                      errorText={errors[note]?.message}
                      maxLength={LONG}
                      {...register(note)}
                    />
                  </div>
                );
              })}
            </div>
            {copyError && (
              <p role="alert" className="text-danger-500 text-sm">
                {copyError}
              </p>
            )}
          </Section>

          <Section title={m.showSection}>
            <div className="grid gap-3 sm:grid-cols-2">
              {VISIBILITY_FIELDS.map((name) => (
                <Controller
                  key={name}
                  control={control}
                  name={name}
                  render={({ field }) => (
                    <Switch
                      label={m[name]}
                      checked={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              ))}
            </div>
          </Section>
        </div>

        <div className="min-w-0">
          <Card className="xl:sticky xl:top-4">
            <CardHeader>
              <CardTitle>{m.preview}</CardTitle>
              <CardDescription>{m.previewHint}</CardDescription>
            </CardHeader>
            <Tabs
              className="mb-4"
              items={[
                { key: 'store', label: m.storeCopy },
                { key: 'customer', label: m.customerCopy },
              ]}
              activeKey={previewCopy}
              onChange={(key) => setPreviewCopy(key as InvoiceCopyKind)}
            />
            <div className="rounded-md bg-neutral-200/70 p-3 dark:bg-neutral-950/60">
              <ScaledPreview
                label={`${m.preview}: ${previewCopy === 'store' ? m.storeCopy : m.customerCopy}`}
              >
                <InvoiceDocument
                  order={SAMPLE_INVOICE_ORDER[previewLanguage]}
                  settings={preview}
                  copies={[previewCopy]}
                  deliveryMethod={SAMPLE_DELIVERY_METHOD[previewLanguage]}
                />
              </ScaledPreview>
            </div>
          </Card>
        </div>
      </div>

      {isDirty && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur md:ms-64 dark:border-neutral-800 dark:bg-neutral-900/95 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Text size="sm">{m.unsavedChanges}</Text>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={() => reset()}>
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
