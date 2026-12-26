'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import type { Point } from './carry';
import {
  OUTFIT_PICTURE_PIXELS,
  outfitPictureUrl,
  type OutfitPictureSize,
} from './outfit-photos';
import { OutfitShape } from './outfit-shape';
import type { Outfit } from './outfits';

/**
 * How an outfit is seen on the screen: hanging, lying in the box, or on its
 * way. Turned by a hand or tilted with the box, its folded picture is still
 * a parallelogram; the hanging one keeps to the same scale.
 */
export interface Pose {
  /** The folded picture's middle. */
  middle: Point;
  /** From its left edge to its right one, and from its top to its bottom. */
  across: Point;
  down: Point;
  /** 0 at full length, 1 folded. */
  fold: number;
  /** The share of the folded picture that isn't seen, from below: turned under, or under the paper in the box. */
  tuck: number;
}

/** Where an outfit is going. The spot can move meanwhile: the box opens, the page scrolls. */
export interface Flight {
  to: () => Pose | null;
  ms: number;
  /** The picture that takes its place isn't there yet: it waits for it. */
  isAwaited?: () => boolean;
  /** Nothing waits for it there. */
  isFading?: boolean;
}

/** Her hand, and how wide and how folded the outfit in it should be there. */
export interface Hand {
  at: Point;
  width: number;
  fold: number;
}

const { rail: HANGING, box: FOLDED } = OUTFIT_PICTURE_PIXELS;
const FOLDED_RATIO = FOLDED.height / FOLDED.width;
/**
 * The folded picture's width, in widths of the hanging one, when both show the
 * outfit at one scale. It follows from how cut-out.ts frames them and from how
 * long the outfit is for its width: 0.75 to 0.79 for the store's scrubs.
 */
const FOLDED_OF_HANGING = 0.772;
/** The outfit's own middle in each picture: a little right, to leave room for its shadow. */
const MIDDLE = { hanging: 0.52, folded: 0.518 };
/** The hanging picture's height, in heights of the folded one. */
const FULL_LENGTH =
  HANGING.height / HANGING.width / (FOLDED_OF_HANGING * FOLDED_RATIO);
/**
 * From here down, in heights of the folded picture, the hanging one shows
 * the legs. The folded one fades out over them: it ends a little below, with
 * a shadow of its own.
 */
const LEGS = 0.84;
const FADE = `linear-gradient(#000 ${LEGS * 100}%, transparent 94%)`;
/** Folded in her hand, only the top of the trousers shows below the shirt. */
const TURNED_UNDER = 0.23;

/** An outfit at full length, this wide when folded, turned by an angle (radians). */
export function hangingPose(middle: Point, width: number, angle = 0): Pose {
  const [x, y] = [Math.cos(angle) * width, Math.sin(angle) * width];
  return {
    middle,
    across: { x, y },
    down: { x: -y * FOLDED_RATIO, y: x * FOLDED_RATIO },
    fold: 0,
    tuck: TURNED_UNDER,
  };
}

/** How an outfit hangs, from its picture on the rail. */
export function poseOnRail(picture: HTMLElement): Pose {
  // The hanger may be swinging: its size comes from the page, its middle from the screen.
  const box = picture.getBoundingClientRect();
  const wide = picture.offsetWidth || box.width;
  const tall = picture.offsetHeight || box.height;
  const width = wide * FOLDED_OF_HANGING;
  return hangingPose(
    {
      x:
        box.left +
        box.width / 2 +
        (MIDDLE.hanging - 0.5) * wide -
        (MIDDLE.folded - 0.5) * width,
      y: box.top + box.height / 2 - tall / 2 + (width * FOLDED_RATIO) / 2,
    },
    width,
  );
}

/** About where the paper covers an outfit in the box, in shares of its picture's height. */
const BARE = 0.6;
/**
 * Points of an outfit's picture, in shares of its width and height, that tell
 * how it lies in the box, which is tilted: how wide it is halfway down its
 * bare part, and where that part starts and ends.
 */
export const MARKS = [
  { x: 0, y: BARE / 2 },
  { x: 1, y: BARE / 2 },
  { x: 0.5, y: 0 },
  { x: 0.5, y: BARE },
] as const;

/** How an outfit lies in the box, from where its `MARKS` are and the paper over it. */
export function poseInBox(
  [left, right, top, end]: readonly [Point, Point, Point, Point],
  paper: DOMRect | undefined,
): Pose {
  const down = { x: (end.x - top.x) / BARE, y: (end.y - top.y) / BARE };
  // The paper's upper edge is wavy: from here on it covers all of the outfit's width.
  const edge = paper ? paper.top + paper.height * 0.14 : Infinity;
  const hidden = down.y > 0 ? (top.y + down.y - edge) / down.y : 0;
  return {
    middle: { x: top.x + down.x / 2, y: top.y + down.y / 2 },
    across: { x: right.x - left.x, y: right.y - left.y },
    down,
    fold: 1,
    tuck: Math.min(0.7, Math.max(0, hidden)),
  };
}

const mix = (a: number, b: number, share: number) => a + (b - a) * share;
const mixPoint = (a: Point, b: Point, share: number): Point => ({
  x: mix(a.x, b.x, share),
  y: mix(a.y, b.y, share),
});
/** How much of the way to a value is made in `ms`, so that it feels the same at any frame rate. */
const ease = (ms: number, pace: number) => 1 - Math.exp(-ms / pace);
const glide = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const settle = (t: number) => 1 - (1 - t) ** 4;
const clamp = (value: number, limit: number) =>
  Math.max(-limit, Math.min(limit, value));

/** By itself it comes up off its hanger, or over the box's edge (px). */
const RISE = 16;
/** How far it swings behind a fast hand (radians, and per px/ms). */
const MAX_SWING = 0.23;
const SWING = 0.16;
/** How long it waits at most for its spot or its picture there (ms). */
const PATIENCE = 4000;

/**
 * An outfit between the rail and the box: in her hand, or on its way by
 * itself. It is drawn over the page, so the box's walls and the rail's edges
 * don't cut it off. Its two pictures lie on each other at one scale: over
 * the box its trousers fold away behind the shirt.
 */
export function AirborneOutfit({
  outfit,
  start,
  largest,
  hand,
  flight,
  onLand,
}: {
  outfit: Outfit;
  start: Pose;
  /** The widest it gets on the way: drawn at that size, it stays sharp. */
  largest: number;
  hand: () => Hand;
  /** Null while it is in her hand. */
  flight: Flight | null;
  onLand: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const hanging = useRef<HTMLDivElement>(null);
  const folded = useRef<HTMLDivElement>(null);

  const latest = useRef({ flight, onLand, hand });
  useLayoutEffect(() => {
    latest.current = { flight, onLand, hand };
  });

  useLayoutEffect(() => {
    let frame = 0;
    let last = performance.now();
    let pose = start;
    let handBefore = latest.current.hand().at;
    /** Where her fingers are on it, in shares of its width and height from its middle. */
    const grip = sharesOf(start, handBefore);
    let turn = 0;
    let wasHeld = false;
    let leg: {
      flight: Flight;
      from: Pose;
      /** When it was sent, and when it left. */
      sentAt: number;
      since: number;
      isThrown: boolean;
    } | null = null;

    const draw = () => {
      const { middle, across, down, fold, tuck } = pose;
      if (!root.current || !hanging.current || !folded.current) return;
      const tall = largest * FOLDED_RATIO;
      root.current.style.transform = `matrix(${across.x / largest},${across.y / largest},${down.x / tall},${down.y / tall},${middle.x},${middle.y})`;
      // First the folded picture takes the shirt's place, soon, then the trousers go.
      const shown = isLoaded(folded.current) ? Math.min(1, fold * 4) : 0;
      const gone = Math.max(0, (fold - 0.25) / 0.75);
      const end = mix(FULL_LENGTH, 1 - tuck, gone);
      folded.current.style.opacity = `${shown}`;
      folded.current.style.clipPath = show(0, end);
      // The two don't match to the pixel: no second sleeve behind the first.
      const from = shown === 1 ? LEGS : 0;
      hanging.current.style.clipPath = show(
        from / FULL_LENGTH,
        end / FULL_LENGTH,
      );
    };

    const follow = (ms: number) => {
      wasHeld = true;
      const { at, width, fold } = latest.current.hand();
      const speed = (at.x - handBefore.x) / Math.max(ms, 1);
      handBefore = at;
      const swing = isCalm() ? 0 : clamp(speed * SWING, MAX_SWING);
      turn = mix(turn, swing, ease(ms, 110));
      const wanted = hangingPose(at, width, turn);
      const across = mixPoint(pose.across, wanted.across, ease(ms, 70));
      const down = mixPoint(pose.down, wanted.down, ease(ms, 70));
      pose = {
        middle: {
          x: at.x - grip.x * across.x - grip.y * down.x,
          y: at.y - grip.x * across.y - grip.y * down.y,
        },
        across,
        down,
        fold: mix(pose.fold, fold, ease(ms, 70)),
        tuck: mix(pose.tuck, wanted.tuck, ease(ms, 70)),
      };
    };

    /** True once it is there. */
    const fly = (now: number, flight: Flight): boolean => {
      if (leg?.flight !== flight) {
        leg = {
          flight,
          from: pose,
          sentAt: now,
          since: now,
          isThrown: wasHeld,
        };
        wasHeld = false;
      }
      const to = flight.to();
      // It leaves once there is somewhere to go: the box may still be loading.
      if (!to) leg.since = now;
      const { from, isThrown, since, sentAt } = leg;
      const t = Math.min(1, (now - since) / flight.ms);
      if (to) {
        const share = isThrown ? settle(t) : glide(t);
        const middle = mixPoint(from.middle, to.middle, share);
        const rise = isThrown ? 0 : Math.sin(Math.PI * t) * RISE;
        pose = {
          middle: { x: middle.x, y: middle.y - rise },
          across: mixPoint(from.across, to.across, share),
          down: mixPoint(from.down, to.down, share),
          fold: mix(from.fold, to.fold, share),
          tuck: mix(from.tuck, to.tuck, share),
        };
      }
      if (flight.isFading && root.current) {
        root.current.style.opacity = `${1 - t}`;
      }
      const isWaiting = !to || flight.isAwaited?.();
      return isWaiting ? now - sentAt > PATIENCE : t >= 1;
    };

    const tick = (now: number) => {
      const ms = Math.min(64, Math.max(0, now - last));
      last = now;
      const { flight } = latest.current;
      let isThere = false;
      if (flight) isThere = fly(now, flight);
      else follow(ms);
      draw();
      if (isThere) latest.current.onLand();
      else frame = requestAnimationFrame(tick);
    };
    draw();
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [start, largest]);

  const long = largest / FOLDED_OF_HANGING;
  return (
    <div
      ref={root}
      className="absolute will-change-transform"
      style={{
        width: largest,
        height: largest * FOLDED_RATIO,
        left: -largest / 2,
        top: (-largest * FOLDED_RATIO) / 2,
      }}
    >
      <div
        ref={hanging}
        className="absolute top-0"
        style={{
          width: long,
          left: largest * MIDDLE.folded - long * MIDDLE.hanging,
        }}
      >
        <Picture outfit={outfit} size="rail" />
      </div>
      <div
        ref={folded}
        className="absolute inset-0 opacity-0"
        style={{ maskImage: FADE, WebkitMaskImage: FADE }}
      >
        <Picture outfit={outfit} size="box" />
      </div>
    </div>
  );
}

function Picture({
  outfit: { photos, color },
  size,
}: {
  outfit: Outfit;
  size: OutfitPictureSize;
}) {
  const [isMissing, setMissing] = useState(false);
  if (isMissing) {
    return <OutfitShape size={size} hex={color?.hex} className="w-full" />;
  }
  return (
    // Already asked for in both sizes, so nothing is left for next/image to do.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={outfitPictureUrl(size, photos)}
      {...OUTFIT_PICTURE_PIXELS[size]}
      alt=""
      decoding="sync"
      draggable={false}
      onError={() => setMissing(true)}
      className="h-auto w-full max-w-none"
    />
  );
}

/** A picture's clip: only this part of its height is seen. */
const show = (from: number, to: number) =>
  `inset(${from * 100}% 0 ${Math.max(0, 1 - to) * 100}% 0)`;

/** Where a point is on a picture, in shares of its width and height from its middle. */
function sharesOf({ middle, across, down }: Pose, { x, y }: Point): Point {
  const area = across.x * down.y - across.y * down.x;
  if (area === 0) return { x: 0, y: 0 };
  const [dx, dy] = [x - middle.x, y - middle.y];
  return {
    x: (dx * down.y - dy * down.x) / area,
    y: (across.x * dy - across.y * dx) / area,
  };
}

/** Whether the outfit's picture in here can be seen; a drawing always can. */
function isLoaded(element: Element): boolean {
  const picture = element.querySelector('img');
  return !picture || (picture.complete && picture.naturalWidth > 0);
}

/** Whether the visitor asked her device for less movement. */
export function isCalm(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
