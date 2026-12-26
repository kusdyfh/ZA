'use client';

import { useId, useState } from 'react';
import { ChevronLeft, ChevronRight, Crosshair, Maximize } from 'lucide-react';
import { Button, Dialog, Select } from '@za/ui';
import {
  clampPhotoFraming,
  cn,
  DEFAULT_PHOTO_FRAMING,
  isDefaultPhotoFraming,
  PHOTO_ZOOM_MAX,
  PHOTO_ZOOM_MIN,
  type PhotoFraming,
} from '@za/shared';
import type { FramingRules } from '@/components/photo-framing/framing-math';
import { FramingStage } from '@/components/photo-framing/framing-stage';
import { photoFramingMessages } from '@/components/photo-framing/messages';
import { ZoomControl } from '@/components/photo-framing/zoom-control';
import { useMessages } from '@/lib/i18n';
import { productMessages } from '../messages';
import {
  FramedPhoto,
  FramedPhotoLayer,
  STORE_FRAME_COLOUR,
} from './framed-photo';

/** A product photo as the editor needs it. */
export interface FramingPhoto {
  key: string;
  url: string;
  altText: string;
  framing: PhotoFraming;
}

/** 100% shows the whole photo. */
const PRODUCT_PHOTO_RULES: FramingRules = {
  zoomMin: PHOTO_ZOOM_MIN,
  zoomMax: PHOTO_ZOOM_MAX,
  zoomUnit: 1,
  clamp: clampPhotoFraming,
};

/**
 * Zoom and move a product's photos so they match (client request, Dec 2026).
 * One photo is edited at a time, in a frame like the storefront's. The others
 * sit in a strip below, each shown with its framing, and any of them can be
 * laid faintly over the edited one to line the two up. Nothing changes until
 * Apply; the builder then saves the photos as usual.
 */
export function PhotoFramingDialog({
  photos,
  openKey,
  onClose,
  onApply,
}: {
  /** The product's photos, in their order. */
  photos: FramingPhoto[];
  /** The photo to start with; null keeps the dialog closed. */
  openKey: string | null;
  onClose: () => void;
  /** Every photo's framing, by key, as set in the dialog. */
  onApply: (framings: Record<string, PhotoFraming>) => void;
}) {
  const t = useMessages(productMessages).framing;
  return (
    <Dialog
      open={openKey !== null}
      onClose={onClose}
      title={t.title}
      description={t.description}
      size="lg"
    >
      {openKey !== null && (
        <FramingEditor
          key={openKey}
          photos={photos}
          initialKey={openKey}
          onCancel={onClose}
          onApply={onApply}
        />
      )}
    </Dialog>
  );
}

function FramingEditor({
  photos,
  initialKey,
  onCancel,
  onApply,
}: {
  photos: FramingPhoto[];
  initialKey: string;
  onCancel: () => void;
  onApply: (framings: Record<string, PhotoFraming>) => void;
}) {
  const t = useMessages(productMessages).framing;
  const tools = useMessages(photoFramingMessages);
  const helpId = useId();
  const [currentKey, setCurrentKey] = useState(initialKey);
  const [framings, setFramings] = useState<Record<string, PhotoFraming>>(() =>
    Object.fromEntries(photos.map((photo) => [photo.key, photo.framing])),
  );
  const [compareKey, setCompareKey] = useState('');

  const index = Math.max(
    0,
    photos.findIndex((photo) => photo.key === currentKey),
  );
  const photo = photos[index];
  if (!photo) return null;
  const photoKey = photo.key;
  const framing = framings[photoKey] ?? DEFAULT_PHOTO_FRAMING;
  const compare =
    compareKey && compareKey !== photoKey
      ? photos.find((item) => item.key === compareKey)
      : undefined;

  function setFraming(next: PhotoFraming) {
    setFramings((current) => ({ ...current, [photoKey]: next }));
  }

  function go(step: number) {
    const next = photos[(index + step + photos.length) % photos.length];
    if (next) setCurrentKey(next.key);
  }

  const compareOptions = [
    { value: '', label: t.compareNone },
    ...photos.flatMap((item, position) =>
      item.key === photoKey
        ? []
        : [{ value: item.key, label: t.photoNumber(position + 1) }],
    ),
  ];

  return (
    <>
      {/* The rest of the window (title, description, buttons) is taller on a phone. */}
      <div className="-mx-1 flex max-h-[calc(100dvh-20rem)] flex-col gap-4 overflow-y-auto px-1 sm:max-h-[calc(100dvh-15rem)]">
        <div className="grid gap-5 sm:grid-cols-[17rem_minmax(0,1fr)]">
          <div className="mx-auto flex w-full max-w-[15rem] flex-col gap-2 sm:max-w-none">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => go(-1)}
                disabled={photos.length < 2}
                aria-label={t.previousPhoto}
                className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 disabled:opacity-30 dark:hover:bg-neutral-800"
              >
                <ChevronLeft
                  className="h-4 w-4 rtl:rotate-180"
                  aria-hidden="true"
                />
              </button>
              <p
                className="text-sm font-medium text-neutral-700 dark:text-neutral-300"
                aria-live="polite"
              >
                {t.photoOf(index + 1, photos.length)}
              </p>
              <button
                type="button"
                onClick={() => go(1)}
                disabled={photos.length < 2}
                aria-label={t.nextPhoto}
                className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 disabled:opacity-30 dark:hover:bg-neutral-800"
              >
                <ChevronRight
                  className="h-4 w-4 rtl:rotate-180"
                  aria-hidden="true"
                />
              </button>
            </div>
            <FramingStage
              framing={framing}
              rules={PRODUCT_PHOTO_RULES}
              onChange={setFraming}
              label={t.stage(index + 1)}
              describedBy={helpId}
              className={cn('aspect-[3/4]', STORE_FRAME_COLOUR)}
            >
              <FramedPhotoLayer
                url={photo.url}
                alt={photo.altText}
                framing={framing}
                className="pointer-events-none"
              />
              {compare && (
                <FramedPhotoLayer
                  url={compare.url}
                  alt=""
                  framing={framings[compare.key]}
                  className="pointer-events-none opacity-40"
                />
              )}
            </FramingStage>
          </div>

          <div className="flex flex-col gap-4">
            <ZoomControl
              framing={framing}
              rules={PRODUCT_PHOTO_RULES}
              onChange={setFraming}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                leadingIcon={<Crosshair className="h-4 w-4" />}
                disabled={framing.offsetX === 0 && framing.offsetY === 0}
                onClick={() =>
                  setFraming({ ...framing, offsetX: 0, offsetY: 0 })
                }
              >
                {tools.centre}
              </Button>
              <Button
                size="sm"
                variant="outline"
                leadingIcon={<Maximize className="h-4 w-4" />}
                disabled={isDefaultPhotoFraming(framing)}
                onClick={() => setFraming({ ...DEFAULT_PHOTO_FRAMING })}
              >
                {tools.whole}
              </Button>
            </div>
            {photos.length > 1 && (
              <Select
                label={t.compareWith}
                value={compare ? compare.key : ''}
                options={compareOptions}
                onChange={(event) => setCompareKey(event.target.value)}
              />
            )}
            <p
              id={helpId}
              className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400"
            >
              {tools.help}
            </p>
          </div>
        </div>

        {photos.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {photos.map((item, position) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setCurrentKey(item.key)}
                aria-label={t.photoOf(position + 1, photos.length)}
                aria-current={item.key === photoKey}
                className={cn(
                  'relative w-12 shrink-0 overflow-hidden rounded-md border-2 transition',
                  item.key === photoKey
                    ? 'border-pink-500'
                    : 'border-transparent opacity-70 hover:opacity-100',
                )}
              >
                <FramedPhoto url={item.url} alt="" framing={framings[item.key]}>
                  <span className="absolute bottom-0.5 end-0.5 rounded bg-black/60 px-1 text-[10px] leading-4 text-white">
                    {position + 1}
                  </span>
                </FramedPhoto>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {t.applyHint}
        </p>
        <div className="flex gap-3">
          <Button variant="ghost" onClick={onCancel}>
            {t.cancel}
          </Button>
          <Button onClick={() => onApply(framings)}>{t.apply}</Button>
        </div>
      </div>
    </>
  );
}
