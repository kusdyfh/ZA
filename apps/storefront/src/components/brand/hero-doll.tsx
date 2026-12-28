'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import Image from 'next/image';
import { cn } from '@za/shared';
import { createTurntable } from './turntable';
import type { DollViewer } from './doll-3d/viewer';

const STILL = '/brand/za-doll/za-doll-still.webp';
const MODEL = '/brand/za-doll/za-doll.bin.gz';
/** Travel (px) before a press becomes a turn rather than a tap or a scroll. */
const DRAG_START_PX = 8;

/** Runs once the page has loaded and the browser has a moment. */
function whenIdle(run: () => void): () => void {
  let cancel = () => {};
  const wait = () => {
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(run, { timeout: 2000 });
      cancel = () => window.cancelIdleCallback(id);
    } else {
      const id = window.setTimeout(run, 300);
      cancel = () => window.clearTimeout(id);
    }
  };
  if (document.readyState === 'complete') wait();
  else {
    window.addEventListener('load', wait, { once: true });
    cancel = () => window.removeEventListener('load', wait);
  }
  return () => cancel();
}

/**
 * The ZA doll on the homepage, turned by dragging anywhere on `surface`.
 * What shows first, and what stays where WebGL 2 is missing or the visitor
 * saves data, is a still picture of her taken by the same viewer at the same
 * size (see ADR 0031), so the change to the live one cannot be seen. The
 * model downloads only after the page itself has loaded.
 */
export function HeroDoll({
  surface,
}: {
  surface: RefObject<HTMLElement | null>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    const target = canvas.current;
    const area = surface.current;
    if (!target || !area) return;
    const { connection } = navigator as Navigator & {
      connection?: { saveData?: boolean };
    };
    if (connection?.saveData) return;

    const isCalm =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const table = createTurntable({ isCalm });
    const gone = new AbortController();
    const { signal } = gone;
    let viewer: DollViewer | null = null;
    let frame = 0;

    const show = () => {
      frame = 0;
      if (!viewer) return;
      const { angle, isMoving } = table.at(performance.now());
      viewer.draw(angle);
      if (isMoving) frame = requestAnimationFrame(show);
    };
    const wake = () => {
      frame ||= requestAnimationFrame(show);
    };

    let press: { id: number; x: number; y: number } | null = null;
    let isTurning = false;
    let skipClick = false;
    const onDown = (event: PointerEvent) => {
      skipClick = false;
      if (!viewer || press || (event.pointerType === 'mouse' && event.button))
        return;
      press = { id: event.pointerId, x: event.clientX, y: event.clientY };
    };
    const onMove = (event: PointerEvent) => {
      if (!press || event.pointerId !== press.id) return;
      const across = event.clientX - press.x;
      if (!isTurning) {
        const down = Math.abs(event.clientY - press.y);
        if (Math.abs(across) < DRAG_START_PX || Math.abs(across) <= down)
          return;
        isTurning = true;
        table.grab();
        try {
          area.setPointerCapture(event.pointerId);
        } catch {
          // Only keeps the turn going when the finger leaves the scene.
        }
      }
      table.move(across, performance.now());
      press.x = event.clientX;
      wake();
    };
    const onEnd = (event: PointerEvent) => {
      if (!press || event.pointerId !== press.id) return;
      press = null;
      if (!isTurning) return;
      isTurning = false;
      // The turn that ends on a link must not follow it too.
      skipClick = event.type === 'pointerup';
      table.release(performance.now());
      wake();
    };
    const onClick = (event: MouseEvent) => {
      if (!skipClick) return;
      skipClick = false;
      event.preventDefault();
      event.stopPropagation();
    };
    area.addEventListener('pointerdown', onDown, { signal });
    area.addEventListener('pointermove', onMove, { signal });
    area.addEventListener('pointerup', onEnd, { signal });
    area.addEventListener('pointercancel', onEnd, { signal });
    area.addEventListener('click', onClick, { signal, capture: true });
    // The phone took the drawing away (memory): back to the still picture.
    target.addEventListener(
      'webglcontextlost',
      () => {
        viewer = null;
        setIsLive(false);
      },
      { signal },
    );

    const resized =
      typeof ResizeObserver === 'function' ? new ResizeObserver(wake) : null;
    const goLive = async () => {
      try {
        const [{ loadDoll }, { createDollViewer }] = await Promise.all([
          import('./doll-3d/model'),
          import('./doll-3d/viewer'),
        ]);
        const model = await loadDoll(MODEL, signal);
        const made = await createDollViewer(target, model);
        if (signal.aborted) {
          made.dispose();
          return;
        }
        viewer = made;
        viewer.draw(0);
        setIsLive(true);
        resized?.observe(target);
        table.greet(performance.now() + 500);
        wake();
      } catch {
        // The still picture simply stays.
      }
    };
    const stopWaiting = whenIdle(() => void goLive());

    return () => {
      gone.abort();
      stopWaiting();
      resized?.disconnect();
      cancelAnimationFrame(frame);
      viewer?.dispose();
      viewer = null;
    };
  }, [surface]);

  return (
    // A hairline of shade lifts her white socks and shoes off the print; a
    // wide one looked like a stain on it.
    <div
      data-live={isLive}
      className="relative h-full w-full drop-shadow-[0_1px_1.5px_rgba(112,64,96,0.28)]"
    >
      <Image
        src={STILL}
        alt=""
        fill
        priority
        sizes="(min-width: 1024px) 372px, (min-width: 640px) 253px, 199px"
        draggable={false}
        className={cn('object-fill', isLive && 'invisible')}
      />
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={cn('absolute inset-0 h-full w-full', !isLive && 'invisible')}
      />
    </div>
  );
}
