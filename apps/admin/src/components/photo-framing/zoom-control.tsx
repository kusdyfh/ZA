'use client';

import { Minus, Plus } from 'lucide-react';
import { useMessages } from '@/lib/i18n';
import { zoomFraming, type Framing, type FramingRules } from './framing-math';
import { photoFramingMessages } from './messages';

/** Zoom added or taken away by the − and + buttons, as a share of the frame's 100%. */
const BUTTON_ZOOM_STEP = 0.1;

const BUTTON_CLASS =
  'rounded-md border border-neutral-300 p-1.5 text-neutral-700 hover:bg-neutral-50 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800';

/** A photo's zoom in its frame: how much it is, a slider, and − and + buttons. */
export function ZoomControl({
  framing,
  rules,
  onChange,
}: {
  framing: Framing;
  rules: FramingRules;
  onChange: (framing: Framing) => void;
}) {
  const t = useMessages(photoFramingMessages);
  const percentOf = (zoom: number) => Math.round((zoom / rules.zoomUnit) * 100);
  const zoomPercent = percentOf(framing.zoom);
  const zoomTo = (zoom: number) => onChange(zoomFraming(framing, zoom, rules));

  return (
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
            zoomTo(framing.zoom - BUTTON_ZOOM_STEP * rules.zoomUnit)
          }
          disabled={framing.zoom <= rules.zoomMin}
          aria-label={t.zoomOut}
          className={BUTTON_CLASS}
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <input
          type="range"
          min={percentOf(rules.zoomMin)}
          max={percentOf(rules.zoomMax)}
          step={1}
          value={zoomPercent}
          aria-label={t.zoom}
          aria-valuetext={`${zoomPercent}%`}
          onChange={(event) =>
            zoomTo((Number(event.target.value) / 100) * rules.zoomUnit)
          }
          className="h-2 min-w-0 flex-1 cursor-pointer accent-pink-500"
        />
        <button
          type="button"
          onClick={() =>
            zoomTo(framing.zoom + BUTTON_ZOOM_STEP * rules.zoomUnit)
          }
          disabled={framing.zoom >= rules.zoomMax}
          aria-label={t.zoomIn}
          className={BUTTON_CLASS}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
