import { useCallback, useEffect, useRef, type PointerEvent } from 'react';

/** Where an outfit can be. */
export type Spot = 'rail' | 'box';

export interface Point {
  x: number;
  y: number;
}

/** Movement (px) before a press picks an outfit up instead of tapping it. */
const MOUSE_SLACK = 6;
/** Phones start scrolling after about 10 px of a finger's way; by then it has to be settled. */
const FINGER_SLACK = 6;
/**
 * A finger that moves off sooner than this (ms) is scrolling the page. More
 * patience on the box: up is the way a page is read on.
 */
const QUICK: Readonly<Record<Spot, number>> = { rail: 60, box: 120 };
/** Held still for this long (ms), an outfit comes along in any direction. */
const HOLD_MS = 220;
/** Let go within this distance (px) of where it was taken, it was only tapped. */
const TAP_SLACK = 8;
/** A touch this soon (ms) after the page moved is there to stop it. */
const STILL_MS = 150;
/** How close to the screen's edge (px) the page starts to move along, and how fast (px a frame). */
const EDGE = 64;
const EDGE_SPEED = 9;

/**
 * What a press means once it has moved: nothing yet, picking the outfit up,
 * or scrolling. A finger picks an outfit up by moving towards the other spot
 * (down from the rail, up from the box); the other way it scrolls as usual.
 */
export function readMove({
  dx,
  dy,
  ms,
  from,
  isMouse,
  isRailLong,
}: {
  dx: number;
  dy: number;
  /** Since it was pressed. */
  ms: number;
  from: Spot;
  isMouse: boolean;
  /** Longer than the screen, so that it scrolls sideways. */
  isRailLong: boolean;
}): 'wait' | 'lift' | 'scroll' {
  if (Math.hypot(dx, dy) < (isMouse ? MOUSE_SLACK : FINGER_SLACK)) {
    return 'wait';
  }
  if (Math.abs(dx) > Math.abs(dy)) {
    return from === 'rail' && isRailLong ? 'scroll' : 'lift';
  }
  if (isMouse) return 'lift';
  const isTowardsOther = from === 'rail' ? dy > 0 : dy < 0;
  return isTowardsOther && ms >= QUICK[from] ? 'lift' : 'scroll';
}

interface Carrier<T> {
  /** It came off its spot, into her hand. */
  onLift: (item: T, at: Point) => void;
  onMove: (at: Point) => void;
  /** Let go; null when it goes back where it was: not moved, or taken back by the browser or the Escape key. */
  onDrop: (at: Point | null) => void;
  /** Held and let go without moving it, where no click will follow. */
  onTap: (item: T) => void;
  isRailLong: () => boolean;
}

/**
 * Picking an outfit up with a mouse, a finger or a pen, carrying it, and
 * letting go. A plain click or tap stays a click.
 */
export function useCarry<T>(carrier: Carrier<T>) {
  const latest = useRef(carrier);
  useEffect(() => {
    latest.current = carrier;
  });

  const press = useRef<{
    move: (at: Point, time: number) => void;
    isCarried: () => boolean;
    cancel: () => void;
  } | null>(null);
  const scrolledAt = useRef(-Infinity);
  useEffect(() => {
    const onScroll = (event: Event) => {
      scrolledAt.current = event.timeStamp;
    };
    // Heard on the way down: the rail's own scrolling doesn't come up to the page.
    document.addEventListener('scroll', onScroll, {
      capture: true,
      passive: true,
    });
    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      press.current?.cancel();
    };
  }, []);

  /** For what the outfits lie in: only a listener that was there before the touch can keep the page from scrolling along. */
  const watchTouch = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.targetTouches[0];
      if (!touch || !press.current) return;
      press.current.move(
        { x: touch.clientX, y: touch.clientY },
        event.timeStamp,
      );
      if (press.current?.isCarried() && event.cancelable) {
        event.preventDefault();
      }
    };
    element.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => element.removeEventListener('touchmove', onTouchMove);
  }, []);

  const grab = useCallback(
    (down: PointerEvent<HTMLElement>, from: Spot, item: T) => {
      if (down.button !== 0 || !down.isPrimary || press.current) return;
      const { pointerId, timeStamp } = down;
      const isMouse = down.pointerType === 'mouse';
      if (!isMouse && timeStamp - scrolledAt.current < STILL_MS) return;

      const element = down.currentTarget;
      const start = { x: down.clientX, y: down.clientY };
      let at = start;
      let isCarried = false;
      let frame = 0;
      const listening = new AbortController();
      const { signal } = listening;

      const lift = () => {
        window.clearTimeout(hold);
        isCarried = true;
        try {
          element.setPointerCapture(pointerId);
        } catch {
          // Only keeps a mouse that leaves the window; the rest works without.
        }
        latest.current.onLift(item, at);
        frame = requestAnimationFrame(scrollAlong);
      };
      const finish = () => {
        window.clearTimeout(hold);
        cancelAnimationFrame(frame);
        listening.abort();
        press.current = null;
      };
      const move = (to: Point, time: number) => {
        at = to;
        if (!isCarried) {
          const meaning = readMove({
            dx: to.x - start.x,
            dy: to.y - start.y,
            ms: time - timeStamp,
            from,
            isMouse,
            isRailLong: latest.current.isRailLong(),
          });
          if (meaning === 'scroll') finish();
          if (meaning !== 'lift') return;
          lift();
        }
        latest.current.onMove(to);
      };
      const cancel = () => {
        const wasCarried = isCarried;
        finish();
        if (wasCarried) latest.current.onDrop(null);
      };
      /** Near an edge the page moves, while there is more of the section that way. */
      const scrollAlong = () => {
        frame = requestAnimationFrame(scrollAlong);
        const isUp = at.y < EDGE;
        if (!isUp && at.y < window.innerHeight - EDGE) return;
        const section = element.closest('section')?.getBoundingClientRect();
        if (!section) return;
        if (isUp ? section.top < 0 : section.bottom > window.innerHeight) {
          window.scrollBy(0, isUp ? -EDGE_SPEED : EDGE_SPEED);
          latest.current.onMove(at);
        }
      };

      const hold = isMouse ? 0 : window.setTimeout(lift, HOLD_MS);
      press.current = { move, isCarried: () => isCarried, cancel };

      const isIt = (event: globalThis.PointerEvent) =>
        event.pointerId === pointerId;
      const early = { signal, capture: true };
      window.addEventListener(
        'pointermove',
        (event) => {
          if (!isIt(event)) return;
          move({ x: event.clientX, y: event.clientY }, event.timeStamp);
          // The rail, dragged with the mouse, would scroll under a carried outfit.
          if (isCarried) event.stopPropagation();
        },
        early,
      );
      window.addEventListener(
        'pointerup',
        (event) => {
          if (!isIt(event)) return;
          const end = { x: event.clientX, y: event.clientY };
          const wasCarried = isCarried;
          finish();
          if (!wasCarried) return;
          swallowClick();
          const isTap =
            Math.hypot(end.x - start.x, end.y - start.y) < TAP_SLACK;
          latest.current.onDrop(isTap ? null : end);
          if (isTap) latest.current.onTap(item);
        },
        early,
      );
      window.addEventListener(
        'pointercancel',
        (event) => isIt(event) && cancel(),
        early,
      );
      window.addEventListener(
        'keydown',
        (event) => {
          if (event.key !== 'Escape' || !isCarried) return;
          cancel();
          // Her hand is still down: letting go now isn't a tap on it.
          window.addEventListener('pointerup', swallowClick, {
            capture: true,
            once: true,
          });
        },
        early,
      );
      // Neither the words it passes over, nor the menu of a picture held for long.
      const refuse = (event: Event) => event.preventDefault();
      document.addEventListener('selectstart', refuse, { signal });
      if (!isMouse) element.addEventListener('contextmenu', refuse, { signal });
    },
    [],
  );

  return { grab, watchTouch };
}

/** Browsers may still send a click where an outfit was let go. After her next press, a click is hers again. */
function swallowClick() {
  const listening = new AbortController();
  const stop = () => listening.abort();
  const early = { capture: true, signal: listening.signal };
  window.addEventListener(
    'click',
    (event) => {
      event.preventDefault();
      event.stopPropagation();
    },
    early,
  );
  window.addEventListener('pointerdown', stop, early);
  window.setTimeout(stop, 400);
}
