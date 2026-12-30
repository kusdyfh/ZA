'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { cn } from '@za/shared';

export interface Doors {
  /** On the two doors and their lock. */
  ref: RefObject<HTMLDivElement | null>;
  /** Set once the visitor has reached the cabinet: the lock lets go and the doors swing. */
  isUnlocked: boolean;
  /** They are all the way open: a doll can come out. */
  isOpen: boolean;
  /** For a visitor who already has her hand on a doll. */
  hurry: () => void;
}

/** How much faster the doors are for a visitor who doesn't wait for them. */
const HURRY = 3;

/**
 * The cabinet is locked until its middle, where the lock hangs, is well on
 * the screen. It then opens once and stays open. A visitor who asked for
 * less motion always finds it open.
 */
export function useDoors(): Doors {
  const ref = useRef<HTMLDivElement>(null);
  const [isUnlocked, setUnlocked] = useState(false);
  const [isHurried, setHurried] = useState(false);
  const [isOpen, setOpen] = useState(false);

  useEffect(() => {
    const lock = ref.current?.lastElementChild;
    if (
      !lock ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setUnlocked(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        setUnlocked(true);
        observer.disconnect();
      },
      { rootMargin: '-10% 0px -20% 0px' },
    );
    observer.observe(lock);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isUnlocked) return;
    let isGone = false;
    // The transitions below; none where nothing moves, and then it is open already.
    const swings = ref.current?.getAnimations?.({ subtree: true }) ?? [];
    if (isHurried) swings.forEach((swing) => swing.updatePlaybackRate(HURRY));
    void Promise.allSettled(swings.map(({ finished }) => finished)).then(() => {
      if (!isGone) setOpen(true);
    });
    return () => {
      isGone = true;
    };
  }, [isUnlocked, isHurried]);

  const hurry = useCallback(() => {
    setHurried(true);
    setUnlocked(true);
  }, []);
  return { ref, isUnlocked, isOpen, hurry };
}

/** They stay shut for a moment, so that she sees them before they swing. */
const SWING =
  'duration-[3200ms] delay-[1300ms] ease-[cubic-bezier(.37,0,.63,1)] motion-reduce:transition-none';

/**
 * The two glass doors of the cabinet, held together by a heart-shaped lock.
 * Milky while they are shut, so the dolls behind them are only guessed at.
 * Touches go through them to the dolls.
 */
export function CabinetDoors({ doors }: { doors: Doors }) {
  const { ref, isUnlocked } = doors;
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute -inset-1.5 [perspective:1000px] lg:[perspective:1500px]"
    >
      <Door side="left" isUnlocked={isUnlocked} />
      <Door side="right" isUnlocked={isUnlocked} />
      <Lock isUnlocked={isUnlocked} />
    </div>
  );
}

function Door({
  side,
  isUnlocked,
}: {
  side: 'left' | 'right';
  isUnlocked: boolean;
}) {
  const isLeft = side === 'left';
  return (
    <span
      className={cn(
        'absolute inset-y-0 w-1/2 rounded-[12px] border-[8px] border-[#f2aebf] shadow-[inset_0_0_0_1.5px_rgba(150,70,100,.25),0_1px_3px_rgba(112,64,96,.35)] transition-transform md:border-[10px] lg:border-[12px]',
        'bg-[linear-gradient(115deg,rgba(255,255,255,.05)_0_30%,rgba(255,255,255,.42)_30.5%_40%,rgba(255,255,255,.06)_40.5%_46%,rgba(255,255,255,.3)_46.5%_50%,rgba(255,255,255,.04)_50.5%)]',
        SWING,
        isLeft ? 'left-0 origin-left' : 'right-0 origin-right',
        isUnlocked &&
          (isLeft
            ? '[transform:rotateY(-106deg)]'
            : '[transform:rotateY(106deg)]'),
      )}
    >
      <span
        className={cn(
          'absolute inset-0 rounded-[4px] bg-[linear-gradient(160deg,rgba(255,250,247,.86),rgba(250,222,229,.8))] transition-opacity',
          SWING,
          isUnlocked && 'opacity-0',
        )}
      />
      <span
        className={cn(
          'absolute top-1/2 h-[17%] w-[9px] -translate-y-1/2 rounded-[6px] bg-[linear-gradient(90deg,#fff,#dda9b8)] shadow-[0_1px_2px_rgba(112,64,96,.35)] md:w-3',
          isLeft ? 'right-[-7px]' : 'left-[-7px]',
        )}
      />
    </span>
  );
}

/** The heart that locks the ZA box too: its bow springs open, and it falls off. */
function Lock({ isUnlocked }: { isUnlocked: boolean }) {
  return (
    <span
      className={cn(
        'absolute left-1/2 top-[43%] block w-[13%] -translate-x-1/2 transition-[transform,opacity] delay-[1000ms] duration-[420ms] ease-[cubic-bezier(.55,0,.85,.4)] motion-reduce:transition-none',
        isUnlocked && 'translate-y-[70%] rotate-12 opacity-0',
      )}
    >
      <svg viewBox="0 0 60 78" fill="none" className="block w-full">
        <path
          d="M17 40V20a13 13 0 0 1 26 0v20"
          stroke="#7B4D6D"
          strokeWidth="10"
          className={cn(
            'ease-brand origin-[43px_40px] transition-transform delay-[650ms] duration-300 motion-reduce:transition-none',
            isUnlocked && '[transform:translateY(-8px)_rotate(16deg)]',
          )}
        />
        <path
          d="M17 40V20a13 13 0 0 1 26 0v20"
          stroke="#E9DDE4"
          strokeWidth="6"
          className={cn(
            'ease-brand origin-[43px_40px] transition-transform delay-[650ms] duration-300 motion-reduce:transition-none',
            isUnlocked && '[transform:translateY(-8px)_rotate(16deg)]',
          )}
        />
        <path
          d="M30 75C14 63 4 54 4 43c0-8 6-13 13-13 6 0 10 3 13 8 3-5 7-8 13-8 7 0 13 5 13 13 0 11-10 20-26 32Z"
          fill="#E0718F"
          stroke="#7B4D6D"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M11 43c0-4 2.5-6.5 6-6.5"
          stroke="#fff"
          strokeWidth="3"
          strokeLinecap="round"
          opacity=".75"
        />
        <circle cx="30" cy="49" r="4.2" fill="#5B2F4C" />
        <path
          d="M30 50v9"
          stroke="#5B2F4C"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
