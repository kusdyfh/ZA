'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { cn } from '@za/shared';
import {
  clampZoom,
  framePoint,
  isSameFraming,
  moveFraming,
  pinchFraming,
  wheelDeltaPixels,
  wheelZoomFactor,
  zoomFraming,
  type FramePoint,
  type Framing,
  type FramingRules,
} from './framing-math';

/** Zoom added or taken away by the + and − keys, as a share of the frame's 100%. */
const KEY_ZOOM_STEP = 0.05;
/** How far an arrow key moves the photo, in % of the frame; with Shift, 5 times as far. */
const KEY_MOVE_STEP = 1;
/** Wheel events further apart than this, in ms, are separate scrolls. */
const SCROLL_PAUSE = 250;

type Gesture =
  | { kind: 'drag'; startX: number; startY: number; start: Framing }
  | {
      kind: 'pinch';
      startDistance: number;
      startMid: FramePoint;
      start: Framing;
    };

/**
 * A frame whose photo is moved and zoomed by hand: dragged, pinched with two
 * fingers, zoomed with the wheel, or with the keyboard (the arrow keys, + and
 * −). It handles the gestures and draws the guide lines. The photo itself is
 * the caller's, placed by the framing.
 */
export function FramingStage({
  framing,
  rules,
  onChange,
  label,
  describedBy,
  className,
  children,
}: {
  framing: Framing;
  rules: FramingRules;
  onChange: (framing: Framing) => void;
  /** Names the frame for screen readers. */
  label: string;
  /** The id of the text that explains how to move and zoom. */
  describedBy: string;
  /** The frame's shape and colour. */
  className: string;
  children: ReactNode;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  // Gestures and the wheel build on the framing as it is right now: several
  // of their events can come between two renders.
  const latest = useRef({ framing, rules, onChange });
  latest.current = { framing, rules, onChange };
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<Gesture | null>(null);

  const change = useCallback((next: Framing) => {
    latest.current.framing = next;
    latest.current.onChange(next);
  }, []);

  // React's own wheel listener is passive, and could not keep the dialog
  // from scrolling while the wheel zooms.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    // One scroll is one zoom, from where it started, so rounding never stalls it.
    let scroll: {
      start: Framing;
      focus: FramePoint;
      zoom: number;
      result: Framing;
    } | null = null;
    let timer: number | undefined;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const { framing: current, rules: limits } = latest.current;
      const rect = stage.getBoundingClientRect();
      // Anything else that changed the framing meanwhile ends the scroll.
      if (!scroll || !isSameFraming(scroll.result, current)) {
        scroll = {
          start: current,
          focus: framePoint(rect, event.clientX, event.clientY),
          zoom: current.zoom,
          result: current,
        };
      }
      scroll.zoom = clampZoom(
        scroll.zoom *
          wheelZoomFactor(
            wheelDeltaPixels(event.deltaY, event.deltaMode, rect.height),
          ),
        limits,
      );
      scroll.result = zoomFraming(
        scroll.start,
        scroll.zoom,
        limits,
        scroll.focus,
      );
      change(scroll.result);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        scroll = null;
      }, SCROLL_PAUSE);
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      stage.removeEventListener('wheel', onWheel);
      window.clearTimeout(timer);
    };
  }, [change]);

  /** Starts over from the fingers (or mouse) now down, so lifting one never makes the photo jump. */
  function restartGesture() {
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
      change(
        moveFraming(
          current.start,
          ((event.clientX - current.startX) / rect.width) * 100,
          ((event.clientY - current.startY) / rect.height) * 100,
          rules,
        ),
      );
      return;
    }
    const [a, b] = [...pointers.current.values()];
    if (!a || !b) return;
    change(
      pinchFraming(
        current.start,
        current.startMid,
        framePoint(rect, (a.x + b.x) / 2, (a.y + b.y) / 2),
        Math.hypot(b.x - a.x, b.y - a.y) / current.startDistance,
        rules,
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
    const zoomStep = KEY_ZOOM_STEP * rules.zoomUnit;
    let next: Framing | null = null;
    if (move) next = moveFraming(framing, move[0], move[1], rules);
    else if (event.key === '+' || event.key === '=')
      next = zoomFraming(framing, framing.zoom + zoomStep, rules);
    else if (event.key === '-' || event.key === '_')
      next = zoomFraming(framing, framing.zoom - zoomStep, rules);
    if (!next) return;
    event.preventDefault();
    change(next);
  }

  return (
    <div
      ref={stageRef}
      role="group"
      tabIndex={0}
      aria-label={label}
      aria-describedby={describedBy}
      data-testid="framing-stage"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onLostPointerCapture={onPointerEnd}
      onKeyDown={onKeyDown}
      className={cn(
        'relative w-full cursor-grab touch-none select-none overflow-hidden rounded-lg active:cursor-grabbing',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-900',
        className,
      )}
    >
      {children}
      <ThirdsGrid />
    </div>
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
