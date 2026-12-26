'use client';

import { createElement, useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@za/shared';

/** The kinds of screen the box is laid out for. */
export type Screen = 'phone' | 'tablet' | 'computer';

/**
 * How <za-box> stands (see its header): closed on its own in the middle,
 * closed beside what the section says next, and open, with its door leading
 * on to the note.
 */
const STANDS: Readonly<
  Record<Screen, { stage: number; alone: string; aside: string; open: string }>
> = {
  phone: {
    stage: 2080,
    alone: '-7,22,1.25,0,80',
    aside: '-7,22,.88,-490,-130',
    open: '22,-6,.92,-456,-190,150,24',
  },
  tablet: {
    stage: 2340,
    alone: '-7,22,.96,0,0',
    aside: '-7,22,.96,-500,0',
    open: '25,-6,.98,-520,24,168,24',
  },
  computer: {
    stage: 2620,
    alone: '-7,22,.96,0,0',
    aside: '-7,22,.96,-500,0',
    open: '25,-6,.98,-520,24,168,24',
  },
};

/** What a visitor can tap: the door's button (the keyboard too), the rest of the box, or the space around it. */
export type DoorPart = 'button' | 'box' | 'stage';

/** The <za-box> element (public/brand/za-box/za-box.js), which only says what was tapped; React keeps whether it is open. */
export function ZaBox({
  isOpen,
  isAside,
  screen,
  label,
  onDoor,
  onShut,
  children,
}: {
  isOpen: boolean;
  /** Closed, it makes room at its right. */
  isAside: boolean;
  screen: Screen;
  label: string;
  onDoor: (part: DoorPart) => void;
  onShut: (isShut: boolean) => void;
  children: ReactNode;
}) {
  const element = useRef<HTMLElement>(null);
  const latest = useRef({ onDoor, onShut });
  useEffect(() => {
    latest.current = { onDoor, onShut };
  });
  useEffect(() => {
    const target = element.current;
    if (!target) return;
    const onBeforeToggle = (event: Event) => {
      event.preventDefault();
      latest.current.onDoor((event as CustomEvent<{ on: DoorPart }>).detail.on);
    };
    const onMove = () => latest.current.onShut(false);
    const onClosed = () => latest.current.onShut(true);
    target.addEventListener('beforetoggle', onBeforeToggle);
    target.addEventListener('toggle', onMove);
    target.addEventListener('closed', onClosed);
    return () => {
      target.removeEventListener('beforetoggle', onBeforeToggle);
      target.removeEventListener('toggle', onMove);
      target.removeEventListener('closed', onClosed);
    };
  }, []);

  const { stage, alone, aside, open } = STANDS[screen];
  return createElement(
    'za-box',
    {
      ref: element,
      open: isOpen,
      'no-drag': isOpen ? '' : undefined,
      label,
      stage,
      pose: open,
      rest: isAside ? aside : alone,
      style: {
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        aspectRatio: 'auto',
        overflow: 'visible',
      },
    },
    children,
  );
}

/** What the open box and its door throw on the floor; closed, the box draws its own. */
export function FloorShadow({ isVisible }: { isVisible: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'absolute inset-0 -z-10 *:absolute *:rounded-[40px] *:transition-opacity *:duration-500',
        !isVisible && '*:opacity-0',
      )}
    >
      <span className="left-[4%] top-[58%] h-[8%] w-[47%] -rotate-[1.5deg] bg-[rgba(58,10,32,.34)] blur-[14px] md:left-[7%] md:top-[77%] md:h-[13%] md:w-[42%] md:blur-[22px] lg:left-[12%] lg:w-[38%]" />
      {/* The door's own, once it is over there. */}
      <span
        className={cn(
          'left-1/2 top-[69%] hidden h-[9%] w-[38%] -rotate-[7deg] bg-[rgba(58,10,32,.26)] blur-[22px] md:block',
          isVisible && 'delay-[450ms]',
        )}
      />
    </div>
  );
}
