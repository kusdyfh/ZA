'use client';

import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { cn, type HomepageTexts } from '@za/shared';
import { StoreCard } from '@/features/greeting-card/store-card';
import type { Point } from './carry';

/**
 * Where the free greeting card is: it follows the first piece into the box.
 * `expected` while that piece is still on its way.
 */
export type CardPlace = 'away' | 'expected' | 'flying' | 'in';

/** The card's place, from what goes on in the box. */
export function useCardPlace({
  hasPieces,
  isPieceComing,
  isOpen,
}: {
  hasPieces: boolean;
  isPieceComing: boolean;
  isOpen: boolean;
}): { place: CardPlace; land: () => void } {
  const [last, setLast] = useState<CardPlace>('away');
  let place = last;
  if (!hasPieces) place = 'away';
  // Nobody sees it arrive in a shut box, nor in one that was packed before the page loaded.
  else if (!isOpen) place = 'in';
  else if (last === 'away') place = isPieceComing ? 'expected' : 'in';
  else if (last === 'expected' && !isPieceComing) place = 'flying';
  if (place !== last) setLast(place);
  return { place, land: () => setLast('in') };
}

/** The card's upper corners and its lower left one tell how it lies in the box, which is tilted. */
const CORNERS = ['left-0 top-0', 'right-0 top-0', 'left-0 bottom-0'];

/** The card in the box, on top of everything: a tap brings it closer. */
export function BoxCard({
  texts,
  ownMessage,
  place,
  isOpen,
  label,
  onOpen,
  cardRef,
}: {
  texts: Readonly<HomepageTexts>;
  ownMessage: string;
  place: CardPlace;
  isOpen: boolean;
  label: string;
  onOpen: () => void;
  cardRef: RefObject<HTMLButtonElement | null>;
}) {
  const isIn = place === 'in';
  return (
    <button
      ref={cardRef}
      type="button"
      data-note
      aria-label={label}
      aria-haspopup="dialog"
      inert={!isIn || !isOpen}
      onClick={onOpen}
      className={cn(
        'group pointer-events-auto absolute bottom-[4%] right-[8%] w-[34%] rotate-6 cursor-pointer rounded-[4.4%/2.93%] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#fff]',
        // Shown at once where the flying one was; taken away with the last piece.
        isIn
          ? 'opacity-100'
          : 'invisible opacity-0 transition-[opacity,visibility] duration-200',
      )}
    >
      {CORNERS.map((corner) => (
        <i key={corner} data-corner className={cn('absolute', corner)} />
      ))}
      <span className="ease-brand block rounded-[inherit] shadow-[0_.3em_.8em_rgba(80,30,55,.45)] transition-transform duration-200 group-active:scale-[.97] motion-reduce:transition-none [@media(hover:hover)]:group-hover:-translate-y-[2%]">
        <StoreCard texts={texts} ownMessage={ownMessage} />
      </span>
    </button>
  );
}

const FLIGHT_MS = 1100;
/** How much closer to her it starts. */
const CLOSER = 1.7;
/** From how far above its place it comes at most, in heights of the card there. */
const FROM_ABOVE = 3.2;
/** How far it swings at most, in radians: turned away from her, and in its own plane. */
const LEANS = 1.05;
const TILTS = 0.24;

/** Slower at first than the outfits, so that its swinging can be seen. */
const settle = (t: number) => 1 - (1 - t) ** 2;
const mix = (a: number, b: number, share: number) => a + (b - a) * share;

/**
 * The card on its way: it comes down over the page like a sheet of paper let
 * go, swinging from side to side with its picture to her. Drawn over
 * everything, as the outfits are (airborne-outfit.tsx), and it ends exactly
 * where the one in the box is.
 */
export function AirborneCard({
  texts,
  ownMessage,
  target,
  onLand,
}: {
  texts: Readonly<HomepageTexts>;
  ownMessage: string;
  target: RefObject<HTMLElement | null>;
  onLand: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [width] = useState(() =>
    Math.max(1, (target.current?.offsetWidth ?? 0) * CLOSER),
  );
  const latest = useRef(onLand);
  useLayoutEffect(() => {
    latest.current = onLand;
  });

  useLayoutEffect(() => {
    let frame = 0;
    let since: number | null = null;
    const height = width * 1.5;

    const draw = (t: number): boolean => {
      const lying = target.current && poseOf(target.current);
      if (!lying || !root.current) return false;
      const share = settle(t);
      const long = Math.hypot(lying.down.x, lying.down.y);
      const above = Math.min(long * FROM_ABOVE, lying.middle.y + long * CLOSER);
      const size = mix(CLOSER, 1, share);
      // From 1 to -1 and back, less each time, until it lies still.
      const swing = (1 - share) * Math.cos(share * 3 * Math.PI);
      const seen = Math.cos(swing * LEANS);
      const [cos, sin] = [Math.cos(swing * TILTS), Math.sin(swing * TILTS)];
      const x = lying.middle.x + long * 0.5 * swing;
      const y = lying.middle.y - above * (1 - share);
      const turned = ({ x, y }: Point, share: number) =>
        `${(x * cos - y * sin) * share},${(x * sin + y * cos) * share}`;
      root.current.style.transform = `matrix(${turned(lying.across, (size * seen) / width)},${turned(lying.down, size / height)},${x},${y})`;
      root.current.style.opacity = `${Math.min(1, t * 6)}`;
      return true;
    };

    const tick = (now: number) => {
      since ??= now;
      const t = Math.min(1, (now - since) / FLIGHT_MS);
      if (!draw(t) || t >= 1) latest.current();
      else frame = requestAnimationFrame(tick);
    };
    draw(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, width]);

  return (
    <div
      ref={root}
      data-flying-card
      className="absolute rounded-[4.4%/2.93%] opacity-0 shadow-[0_.6em_1.6em_rgba(80,30,55,.4)] will-change-transform"
      style={{
        width,
        height: width * 1.5,
        left: -width / 2,
        top: (-width * 1.5) / 2,
      }}
    >
      <StoreCard texts={texts} ownMessage={ownMessage} />
    </div>
  );
}

/** How the card lies on the screen: its middle, and its edges from left to right and from top to bottom. */
function poseOf(
  card: HTMLElement,
): { middle: Point; across: Point; down: Point } | null {
  const [left, right, low] = Array.from(
    card.querySelectorAll('[data-corner]'),
    (corner) => {
      const { x, y } = corner.getBoundingClientRect();
      return { x, y };
    },
  );
  if (!left || !right || !low) return null;
  const across = { x: right.x - left.x, y: right.y - left.y };
  const down = { x: low.x - left.x, y: low.y - left.y };
  return {
    middle: {
      x: left.x + (across.x + down.x) / 2,
      y: left.y + (across.y + down.y) / 2,
    },
    across,
    down,
  };
}
