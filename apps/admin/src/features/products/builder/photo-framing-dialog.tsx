'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Maximize,
  Minus,
  Plus,
} from 'lucide-react';
import { Button, Dialog, Select } from '@za/ui';
import {
  cn,
  DEFAULT_PHOTO_FRAMING,
  isDefaultPhotoFraming,
  PHOTO_ZOOM_MAX,
  PHOTO_ZOOM_MIN,
  type PhotoFraming,
} from '@za/shared';
import { useMessages } from '@/lib/i18n';
import { productMessages } from '../messages';
import {
  FramedPhoto,
  FramedPhotoLayer,
  STORE_FRAME_COLOUR,
} from './framed-photo';
import {
  clampZoom,
  framePoint,
  moveFraming,
  pinchFraming,
  wheelDeltaPixels,
  wheelZoomFactor,
  zoomFraming,
  type FramePoint,
} from './framing-editor';

/** A product photo as the editor needs it. */
export interface FramingPhoto {
  key: string;
  url: string;
  altText: string;
  framing: PhotoFraming;
}

/** Zoom added or taken away by the − and + buttons. */
const BUTTON_ZOOM_STEP = 0.1;
/** Zoom added or taken away by the + and − keys. */
const KEY_ZOOM_STEP = 0.05;
/** How far an arrow key moves the photo, in % of the frame; with Shift, 5 times as far. */
const KEY_MOVE_STEP = 1;

type Gesture =
  | { kind: 'drag'; startX: number; startY: number; start: PhotoFraming }
  | {
      kind: 'pinch';
      startDistance: number;
      startMid: FramePoint;
      start: PhotoFraming;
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
  const photoKey = photo?.key ?? '';
  const framing = framings[photoKey] ?? DEFAULT_PHOTO_FRAMING;
  const compare =
    compareKey && compareKey !== photoKey
      ? photos.find((item) => item.key === compareKey)
      : undefined;

  // Gestures and the wheel build on the framing as it is right now.
  const latest = useRef({ photoKey, framing });
  latest.current = { photoKey, framing };
  const stageRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<Gesture | null>(null);
  const wheel = useRef<{
    start: PhotoFraming;
    focus: FramePoint;
    zoom: number;
  } | null>(null);

  const setFraming = useCallback((next: PhotoFraming) => {
    const key = latest.current.photoKey;
    latest.current = { photoKey: key, framing: next };
    setFramings((current) => ({ ...current, [key]: next }));
  }, []);

  // React's own wheel listener is passive, and could not keep the dialog
  // from scrolling while the wheel zooms.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let timer: number | undefined;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = stage.getBoundingClientRect();
      // One scroll is one zoom, from where it started, so rounding never stalls it.
      const session = (wheel.current ??= {
        start: latest.current.framing,
        focus: framePoint(rect, event.clientX, event.clientY),
        zoom: latest.current.framing.zoom,
      });
      session.zoom = clampZoom(
        session.zoom *
          wheelZoomFactor(
            wheelDeltaPixels(event.deltaY, event.deltaMode, rect.height),
          ),
      );
      setFraming(zoomFraming(session.start, session.zoom, session.focus));
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        wheel.current = null;
      }, 250);
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      stage.removeEventListener('wheel', onWheel);
      window.clearTimeout(timer);
      wheel.current = null;
    };
  }, [photoKey, setFraming]);

  if (!photo) return null;

  /** Starts over from the fingers (or mouse) now down, so lifting one never makes the photo jump. */
  function restartGesture() {
    wheel.current = null;
    const rect = stageRef.current?.getBoundingClientRect();
    const [a, b] = [...pointers.current.values()];
    const start = latest.current.framing;
    if (a && b && rect) {
      gesture.current = {
        kind: 'pinch',
        startDistance: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
        startMid: framePoint(rect, (a.x + b.x) / 2, (a.y + b.y) / 2),
        start,
      };
    } else if (a) {
      gesture.current = { kind: 'drag', startX: a.x, startY: a.y, start };
    } else {
      gesture.current = null;
    }
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (pointers.current.size >= 2) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    restartGesture();
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    const current = gesture.current;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!current || rect.width === 0 || rect.height === 0) return;
    if (current.kind === 'drag') {
      setFraming(
        moveFraming(
          current.start,
          ((event.clientX - current.startX) / rect.width) * 100,
          ((event.clientY - current.startY) / rect.height) * 100,
        ),
      );
      return;
    }
    const [a, b] = [...pointers.current.values()];
    if (!a || !b) return;
    setFraming(
      pinchFraming(
        current.start,
        current.startMid,
        framePoint(rect, (a.x + b.x) / 2, (a.y + b.y) / 2),
        Math.hypot(b.x - a.x, b.y - a.y) / current.startDistance,
      ),
    );
  }

  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    if (!pointers.current.delete(event.pointerId)) return;
    restartGesture();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? KEY_MOVE_STEP * 5 : KEY_MOVE_STEP;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    let next: PhotoFraming | null = null;
    if (move) next = moveFraming(framing, move[0], move[1]);
    else if (event.key === '+' || event.key === '=')
      next = zoomFraming(framing, framing.zoom + KEY_ZOOM_STEP);
    else if (event.key === '-' || event.key === '_')
      next = zoomFraming(framing, framing.zoom - KEY_ZOOM_STEP);
    if (!next) return;
    event.preventDefault();
    wheel.current = null;
    setFraming(next);
  }

  function go(step: number) {
    const next = photos[(index + step + photos.length) % photos.length];
    if (next) setCurrentKey(next.key);
  }

  const zoomPercent = Math.round(framing.zoom * 100);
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
            <div
              ref={stageRef}
              role="group"
              tabIndex={0}
              aria-label={t.stage(index + 1)}
              aria-describedby={helpId}
              data-testid="framing-stage"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerEnd}
              onPointerCancel={onPointerEnd}
              onLostPointerCapture={onPointerEnd}
              onKeyDown={onKeyDown}
              className={cn(
                'relative aspect-[3/4] w-full cursor-grab touch-none select-none overflow-hidden rounded-lg active:cursor-grabbing',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-900',
                STORE_FRAME_COLOUR,
              )}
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
              <ThirdsGrid />
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-neutral-800 dark:text-neutral-200">
                  {t.zoom}
                </span>
                <span
                  className="tabular-nums text-neutral-600 dark:text-neutral-400"
                  data-testid="framing-zoom"
                >
                  {zoomPercent}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setFraming(
                      zoomFraming(framing, framing.zoom - BUTTON_ZOOM_STEP),
                    )
                  }
                  disabled={framing.zoom <= PHOTO_ZOOM_MIN}
                  aria-label={t.zoomOut}
                  className="rounded-md border border-neutral-300 p-1.5 text-neutral-700 hover:bg-neutral-50 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <input
                  type="range"
                  min={PHOTO_ZOOM_MIN * 100}
                  max={PHOTO_ZOOM_MAX * 100}
                  step={1}
                  value={zoomPercent}
                  aria-label={t.zoom}
                  aria-valuetext={`${zoomPercent}%`}
                  onChange={(event) =>
                    setFraming(
                      zoomFraming(framing, Number(event.target.value) / 100),
                    )
                  }
                  className="h-2 min-w-0 flex-1 cursor-pointer accent-pink-500"
                />
                <button
                  type="button"
                  onClick={() =>
                    setFraming(
                      zoomFraming(framing, framing.zoom + BUTTON_ZOOM_STEP),
                    )
                  }
                  disabled={framing.zoom >= PHOTO_ZOOM_MAX}
                  aria-label={t.zoomIn}
                  className="rounded-md border border-neutral-300 p-1.5 text-neutral-700 hover:bg-neutral-50 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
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
                {t.centre}
              </Button>
              <Button
                size="sm"
                variant="outline"
                leadingIcon={<Maximize className="h-4 w-4" />}
                disabled={isDefaultPhotoFraming(framing)}
                onClick={() => setFraming({ ...DEFAULT_PHOTO_FRAMING })}
              >
                {t.whole}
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
              {t.help}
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

/** Faint lines at the thirds of the frame, to place each photo's piece at the same spot. */
function ThirdsGrid() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      <span className="absolute inset-y-0 left-1/3 w-px bg-neutral-900/15" />
      <span className="absolute inset-y-0 left-2/3 w-px bg-neutral-900/15" />
      <span className="absolute inset-x-0 top-1/3 h-px bg-neutral-900/15" />
      <span className="absolute inset-x-0 top-2/3 h-px bg-neutral-900/15" />
    </span>
  );
}
