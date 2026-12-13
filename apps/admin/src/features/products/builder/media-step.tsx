'use client';

import { useCallback, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Film,
  Move,
  Star,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  Button,
  Callout,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Spinner,
  useToast,
} from '@za/ui';
import {
  cn,
  defaultPhotoAlt,
  DEFAULT_PHOTO_FRAMING,
  isDefaultPhotoFraming,
  isGeneratedName,
  type PhotoFraming,
} from '@za/shared';
import { useApiErrorMessage, useMessages } from '@/lib/i18n';
import type { Color } from '@/features/colors/api';
import { uploadProductMediaFile } from '../media-api';
import { productMessages } from '../messages';
import { FramedPhoto } from './framed-photo';
import { isAutoPhotoAlt, newKey, type DraftMedia } from './model';
import { PhotoFramingDialog } from './photo-framing-dialog';
import type { MediaField, StepCheck } from './validation';

/**
 * A bare file name, no extension — a starting alt text the admin can
 * improve. Blank when a device or tool made the name up (a UUID,
 * "IMG_1234"): it would describe nothing.
 */
function altTextFromFileName(fileName: string): string {
  const name = fileName
    .replace(/\.[^./]+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  return isGeneratedName(name) ? '' : name;
}

/** Step 3: the gallery — the cover, shared photos, and photos of each color. */
export function MediaStep({
  entries,
  onChange,
  productName,
  productColors,
  check,
  showErrors,
}: {
  entries: DraftMedia[];
  onChange: (entries: DraftMedia[]) => void;
  /** Fills the description of a photo whose file name says nothing. */
  productName: string;
  /** The colors the product's variants come in — the only colors a photo can be assigned to. */
  productColors: Color[];
  check: StepCheck<MediaField>;
  showErrors: boolean;
}) {
  const { showToast } = useToast();
  const t = useMessages(productMessages).media;
  const describeError = useApiErrorMessage();
  const [uploading, setUploading] = useState<string[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');
  /** The photo the zoom & move dialog opened on; null while it is closed. */
  const [framingKey, setFramingKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Uploads finish one by one; always build on the latest list.
  const latest = useRef(entries);
  latest.current = entries;
  // Stable, so the dialog's focus handling doesn't run again on every edit.
  const closeFraming = useCallback(() => setFramingKey(null), []);

  function applyFramings(framings: Record<string, PhotoFraming>) {
    onChange(
      latest.current.map((entry) => {
        const framing = framings[entry.key];
        return framing ? { ...entry, framing } : entry;
      }),
    );
    setFramingKey(null);
  }

  function update(key: string, patch: Partial<DraftMedia>) {
    onChange(
      latest.current.map((entry) =>
        entry.key === key ? { ...entry, ...patch } : entry,
      ),
    );
  }

  function setCover(key: string) {
    onChange(
      latest.current.map((entry) => ({ ...entry, isCover: entry.key === key })),
    );
  }

  function move(key: string, by: -1 | 1) {
    const list = [...latest.current];
    const from = list.findIndex((entry) => entry.key === key);
    const to = from + by;
    if (from < 0 || to < 0 || to >= list.length) return;
    [list[from], list[to]] = [list[to]!, list[from]!];
    onChange(list);
  }

  async function handleFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList).filter((file) =>
      file.type.startsWith('image/'),
    );
    if (files.length === 0) return;
    setUploading((current) => [...current, ...files.map((file) => file.name)]);
    for (const file of files) {
      try {
        const url = await uploadProductMediaFile(file);
        const hasCover = latest.current.some((entry) => entry.isCover);
        onChange([
          ...latest.current,
          {
            key: newKey('media'),
            type: 'IMAGE',
            url,
            altText:
              altTextFromFileName(file.name) || defaultPhotoAlt(productName),
            isCover: !hasCover,
            colorId: null,
            framing: { ...DEFAULT_PHOTO_FRAMING },
          },
        ]);
      } catch (error) {
        showToast({
          tone: 'danger',
          title: t.couldNotUpload(file.name),
          description: describeError(error),
        });
      } finally {
        setUploading((current) => {
          const index = current.indexOf(file.name);
          return index === -1
            ? current
            : [...current.slice(0, index), ...current.slice(index + 1)];
        });
      }
    }
  }

  function addVideo() {
    const url = videoUrl.trim();
    if (!url) return;
    onChange([
      ...latest.current,
      {
        key: newKey('media'),
        type: 'VIDEO',
        url,
        altText: '',
        isCover: false,
        colorId: null,
        framing: { ...DEFAULT_PHOTO_FRAMING },
      },
    ]);
    setVideoUrl('');
  }

  const counts = new Map<string | null, number>();
  for (const entry of entries)
    counts.set(entry.colorId, (counts.get(entry.colorId) ?? 0) + 1);
  const colorOptions = [
    { value: '', label: t.allColors },
    ...productColors.map((color) => ({ value: color.id, label: color.name })),
  ];

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{t.addPhotos}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div
            role="button"
            tabIndex={0}
            aria-label={t.uploadLabel}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragOver(false);
              void handleFiles(event.dataTransfer.files);
            }}
            className={cn(
              'flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors',
              isDragOver
                ? 'border-pink-500 bg-pink-500/5'
                : 'border-neutral-300 hover:border-neutral-400 dark:border-neutral-700',
            )}
          >
            <UploadCloud
              className="h-8 w-8 text-neutral-400"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
              {t.dropHere}
            </p>
            <p className="text-xs text-neutral-500">{t.fileTypes}</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              className="hidden"
              data-testid="media-file-input"
              onChange={(event) => {
                if (event.target.files) {
                  void handleFiles(event.target.files);
                  event.target.value = '';
                }
              }}
            />
          </div>
          {uploading.map((fileName, index) => (
            <div
              key={`${fileName}-${index}`}
              className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-400"
            >
              <Spinner className="h-4 w-4" /> {t.uploading(fileName)}
            </div>
          ))}
          <div className="flex items-end gap-2">
            {/* min-w-0: lets the field shrink, so a phone screen doesn't scroll sideways. */}
            <div className="min-w-0 flex-1">
              <Input
                label={t.videoByAddress}
                dir="ltr"
                placeholder="https://…"
                value={videoUrl}
                onChange={(event) => setVideoUrl(event.target.value)}
              />
            </div>
            <Button
              variant="outline"
              leadingIcon={<Film className="h-4 w-4" />}
              disabled={!videoUrl.trim()}
              onClick={addVideo}
            >
              {t.addVideo}
            </Button>
          </div>
        </CardContent>
      </Card>

      {productColors.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-2 text-sm"
          aria-label={t.photosPerColor}
        >
          <span className="text-neutral-500">{t.photosPerColorLabel}</span>
          <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 dark:bg-neutral-800">
            {t.shared} · {counts.get(null) ?? 0}
          </span>
          {productColors.map((color) => (
            <span
              key={color.id}
              className={cn(
                'flex items-center gap-1.5 rounded-full px-2.5 py-0.5',
                counts.get(color.id)
                  ? 'bg-neutral-100 dark:bg-neutral-800'
                  : 'bg-warning-500/10 text-warning-500',
              )}
            >
              <span
                className="h-3 w-3 rounded-full border border-black/10"
                style={{ backgroundColor: color.hexCode }}
              />
              {color.name} · {counts.get(color.id) ?? 0}
            </span>
          ))}
        </div>
      )}

      {showErrors &&
        check.formErrors.map((message) => (
          <p key={message} className="text-danger-500 text-sm" role="alert">
            {message}
          </p>
        ))}

      {entries.length === 0 ? (
        <p className="rounded-lg border border-dashed border-neutral-300 px-6 py-10 text-center text-sm text-neutral-500 dark:border-neutral-700">
          {t.noPhotos}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {entries.map((entry, index) => {
            const errors = showErrors ? (check.rowErrors[entry.key] ?? {}) : {};
            return (
              <li
                key={entry.key}
                className={cn(
                  'flex flex-col overflow-hidden rounded-lg border bg-white dark:bg-neutral-900',
                  entry.isCover
                    ? 'border-pink-500 ring-2 ring-pink-500/20'
                    : 'border-neutral-200 dark:border-neutral-800',
                )}
              >
                <div className="relative">
                  {entry.type === 'IMAGE' ? (
                    // As the store will show it: a 3:4 frame, zoomed and moved as set.
                    <FramedPhoto
                      url={entry.url}
                      alt={entry.altText}
                      framing={entry.framing}
                    />
                  ) : (
                    <div className="flex aspect-[3/4] items-center justify-center bg-neutral-100 text-neutral-400 dark:bg-neutral-800">
                      <Film className="h-8 w-8" aria-hidden="true" />
                    </div>
                  )}
                  {entry.isCover && (
                    <span className="absolute start-2 top-2 rounded-full bg-pink-500 px-2 py-0.5 text-xs font-semibold text-white">
                      {t.cover}
                    </span>
                  )}
                  <span className="absolute end-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">
                    {index + 1}
                  </span>
                  {entry.type === 'IMAGE' && (
                    <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2">
                      {isDefaultPhotoFraming(entry.framing) ? (
                        <span />
                      ) : (
                        <span className="rounded-full bg-white/90 px-2 py-0.5 text-xs font-medium text-neutral-700 shadow-sm dark:bg-neutral-900/90 dark:text-neutral-200">
                          {t.adjusted}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setFramingKey(entry.key)}
                        aria-label={t.adjustPhoto(index + 1)}
                        className="focus-visible:shadow-focus flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-neutral-800 shadow-sm transition-colors hover:bg-white focus-visible:outline-none dark:bg-neutral-900/90 dark:text-neutral-100 dark:hover:bg-neutral-900"
                      >
                        <Move className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.adjust}
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-3 p-3">
                  {entry.type === 'VIDEO' && (
                    <Input
                      label={t.videoAddress}
                      dir="ltr"
                      value={entry.url}
                      errorText={errors.url}
                      onChange={(event) =>
                        update(entry.key, { url: event.target.value })
                      }
                    />
                  )}
                  {entry.type === 'IMAGE' && errors.url && (
                    <p className="text-danger-500 text-xs">{errors.url}</p>
                  )}
                  <Input
                    label={entry.type === 'IMAGE' ? t.altText : t.titleOptional}
                    value={entry.altText}
                    errorText={errors.altText}
                    onChange={(event) =>
                      update(entry.key, { altText: event.target.value })
                    }
                  />
                  <Select
                    label={t.showsColor}
                    value={entry.colorId ?? ''}
                    options={
                      entry.colorId &&
                      !productColors.some((color) => color.id === entry.colorId)
                        ? [
                            ...colorOptions,
                            { value: entry.colorId, label: t.colorNoLongerHas },
                          ]
                        : colorOptions
                    }
                    errorText={errors.colorId}
                    onChange={(event) => {
                      const colorId = event.target.value || null;
                      const colorName = productColors.find(
                        (color) => color.id === colorId,
                      )?.name;
                      const rewriteAlt =
                        entry.type === 'IMAGE' &&
                        isAutoPhotoAlt(
                          entry.altText,
                          productName,
                          productColors.map((color) => color.name),
                        );
                      update(entry.key, {
                        colorId,
                        ...(rewriteAlt
                          ? { altText: defaultPhotoAlt(productName, colorName) }
                          : {}),
                      });
                    }}
                  />
                  {errors.isCover && (
                    <p className="text-danger-500 text-xs">{errors.isCover}</p>
                  )}
                  <div className="mt-auto flex items-center justify-between gap-1">
                    <Button
                      size="sm"
                      variant={entry.isCover ? 'secondary' : 'ghost'}
                      leadingIcon={<Star className="h-4 w-4" />}
                      disabled={entry.type !== 'IMAGE' || entry.isCover}
                      onClick={() => setCover(entry.key)}
                    >
                      {entry.isCover ? t.cover : t.makeCover}
                    </Button>
                    <div className="flex items-center">
                      <button
                        type="button"
                        aria-label={t.moveEarlier(index + 1)}
                        disabled={index === 0}
                        onClick={() => move(entry.key, -1)}
                        className="rounded-md p-2 text-neutral-500 hover:bg-neutral-100 disabled:opacity-30 dark:hover:bg-neutral-800"
                      >
                        <ArrowLeft
                          className="h-4 w-4 rtl:rotate-180"
                          aria-hidden="true"
                        />
                      </button>
                      <button
                        type="button"
                        aria-label={t.moveLater(index + 1)}
                        disabled={index === entries.length - 1}
                        onClick={() => move(entry.key, 1)}
                        className="rounded-md p-2 text-neutral-500 hover:bg-neutral-100 disabled:opacity-30 dark:hover:bg-neutral-800"
                      >
                        <ArrowRight
                          className="h-4 w-4 rtl:rotate-180"
                          aria-hidden="true"
                        />
                      </button>
                      <button
                        type="button"
                        aria-label={t.removeItem(index + 1)}
                        onClick={() =>
                          onChange(
                            latest.current.filter(
                              (item) => item.key !== entry.key,
                            ),
                          )
                        }
                        className="hover:bg-danger-500/10 hover:text-danger-500 rounded-md p-2 text-neutral-500"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {check.warnings.length > 0 && (
        <Callout tone="warning">
          <ul className="list-disc ps-4">
            {check.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </Callout>
      )}

      <PhotoFramingDialog
        photos={entries.flatMap((entry) =>
          entry.type === 'IMAGE'
            ? [
                {
                  key: entry.key,
                  url: entry.url,
                  altText: entry.altText,
                  framing: entry.framing,
                },
              ]
            : [],
        )}
        openKey={framingKey}
        onClose={closeFraming}
        onApply={applyFramings}
      />
    </div>
  );
}
