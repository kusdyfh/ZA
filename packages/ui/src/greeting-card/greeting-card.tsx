'use client';

import { useLayoutEffect, useRef, type RefObject } from 'react';
import { cn, isArabicText } from '@za/shared';
import front from './front.svg';

export interface GreetingCardProps {
  /** On the yellow ribbon. */
  ribbon: string;
  /** In the middle. */
  message: string;
  /** Her own words are shown as she typed them; the store's Latin ones in capitals, with a heart for every O. */
  isOwnMessage?: boolean;
  /** The two CSS font families, as each app has loaded them. */
  fonts: { ribbon: string; message: string };
  /** Makes the middle of the card a field to write in, in place of the message. */
  field?: GreetingCardField;
  className?: string;
}

export interface GreetingCardField {
  ref: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (text: string) => void;
  label: string;
  describedBy?: string;
  placeholder: string;
  maxLength: number;
}

/**
 * The card that ships in every box, as the customer sees it on the store and
 * as staff print it. The drawing is a picture and the words are text over
 * it, in shares of the card's width (cqw): one card for every size. The
 * words are set as large as their room allows, also while they are written.
 */
export function GreetingCard({
  ribbon,
  message,
  isOwnMessage = false,
  fonts,
  field,
  className,
}: GreetingCardProps) {
  const middle = field ? field.value || field.placeholder : message;
  const ribbonText = useLargestSize<HTMLParagraphElement>(ribbon, 3, 5);
  const messageText = useLargestSize<HTMLParagraphElement>(
    middle,
    4,
    13,
    field?.ref,
  );
  const isLettered = !field && !isOwnMessage && !isArabicText(message);
  const lettering = {
    fontFamily: fonts.message,
    lineHeight: isArabicText(middle) ? 1.5 : 1.22,
  };

  return (
    <div
      role={field ? undefined : 'img'}
      aria-label={
        field ? undefined : [ribbon, message].filter(Boolean).join('. ')
      }
      className={cn(
        'relative aspect-[2/3] w-full select-none overflow-hidden rounded-[4.4%/2.93%] text-center font-bold text-[#4e2a45] [container-type:inline-size]',
        className,
      )}
    >
      <img
        src={front.src}
        width={front.width}
        height={front.height}
        alt=""
        draggable={false}
        className="absolute inset-0 h-full w-full"
      />
      <Room className="inset-x-[28%] top-[21.7%] h-[8.8%]">
        <p
          ref={ribbonText}
          dir="auto"
          className="w-full [text-wrap:balance]"
          style={{ fontFamily: fonts.ribbon, lineHeight: 1.28 }}
        >
          {ribbon}
        </p>
      </Room>
      <Room
        className={cn(
          'inset-x-[25.5%] top-[38.5%] h-[42%]',
          field &&
            'rounded-[.4rem] outline-dashed outline-2 outline-offset-4 outline-[#7b4d6d]',
        )}
      >
        <p
          ref={messageText}
          dir="auto"
          aria-hidden={field ? true : undefined}
          className={cn(
            'w-full',
            // Behind a field it only measures: unseen, and broken into lines as a field does.
            field
              ? 'invisible absolute inset-x-0 top-0 whitespace-pre-wrap'
              : 'whitespace-pre-line [text-wrap:balance]',
          )}
          style={lettering}
        >
          {isLettered ? (
            <Lettered>{message}</Lettered>
          ) : (
            <Words>{middle}</Words>
          )}
          {/* A line she has only just begun has its height too. */}
          {field && '\u200b'}
        </p>
        {field && (
          <textarea
            ref={field.ref}
            dir="auto"
            aria-label={field.label}
            aria-describedby={field.describedBy}
            placeholder={field.placeholder}
            maxLength={field.maxLength}
            value={field.value}
            onChange={(event) => field.onChange(event.target.value)}
            className="absolute inset-0 h-full w-full select-text resize-none overflow-y-auto bg-transparent p-0 text-center font-bold text-inherit caret-[#a03a68] outline-none [scrollbar-width:none] placeholder:text-[#4e2a45] placeholder:opacity-55"
            style={lettering}
          />
        )}
      </Room>
    </div>
  );
}

function Room({
  className,
  children,
}: {
  className: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn('absolute flex items-center', className)}>
      {children}
    </div>
  );
}

/** Up to this long, a word is made smaller rather than broken. */
const LONGEST_WORD = 14;

/** Each word in one piece, so that the size gives way and not the word. */
function Words({
  children,
  draw = (word) => word,
}: {
  children: string;
  draw?: (word: string) => React.ReactNode;
}) {
  return children.split(/(\s+)/).map((part, index) =>
    index % 2 === 1 ? (
      part
    ) : (
      <span
        key={index}
        className={
          part.length > LONGEST_WORD
            ? '[overflow-wrap:anywhere]'
            : 'whitespace-nowrap'
        }
      >
        {draw(part)}
      </span>
    ),
  );
}

/** The store's own lettering: capitals, with a heart for every O. */
function Lettered({ children }: { children: string }) {
  return (
    <Words
      draw={(word) =>
        word
          .split(/(O)/)
          .map((letters, index) =>
            letters === 'O' ? <Heart key={index} /> : letters,
          )
      }
    >
      {children.toUpperCase()}
    </Words>
  );
}

function Heart() {
  return (
    <svg
      viewBox="-30 -29 60 54"
      fill="none"
      stroke="currentColor"
      strokeWidth="7.4"
      strokeLinejoin="round"
      className="mx-[.03em] inline-block h-[.6em] w-[.66em] overflow-visible align-[-.02em]"
    >
      <path d="M0 22C-13 11-26 1-26-11-26-21-19-26-12-26-6-26-2-22 0-17 2-22 6-26 12-26 19-26 26-21 26-11 26 1 13 11 0 22Z" />
    </svg>
  );
}

/** Sizes are tried in steps this small, in shares of the card's width. */
const STEP = 0.1;

/**
 * Sets a text as large as its parent has room for, between `least` and `most`
 * (cqw), once its font is there too. The size is a share of the card's
 * width, so it holds when the card grows or is printed.
 *
 * A `field` over it follows: the same size, its text in the middle. Not under
 * 16px, as phones zoom in on a smaller field; what is too much then scrolls.
 */
function useLargestSize<T extends HTMLElement>(
  text: string,
  least: number,
  most: number,
  field?: RefObject<HTMLTextAreaElement | null>,
): RefObject<T | null> {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    const room = element?.parentElement;
    if (!element || !room) return;

    const set = (steps: number) => {
      const size = `${(least + steps * STEP).toFixed(1)}cqw`;
      element.style.fontSize = field ? `max(16px, ${size})` : size;
    };
    const fits = () =>
      element.offsetHeight <= room.clientHeight + 1 &&
      element.scrollWidth <= room.clientWidth + 1;
    const fit = () => {
      let low = 0;
      let high = Math.round((most - least) / STEP);
      while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        set(middle);
        if (fits()) low = middle;
        else high = middle - 1;
      }
      set(low);
      if (field?.current) {
        const { style } = field.current;
        const left = room.clientHeight - element.offsetHeight;
        style.fontSize = element.style.fontSize;
        style.paddingTop = `${Math.max(0, left / 2)}px`;
      }
    };

    fit();
    // Not laid out yet, as in a closed dialog: again once it has a size.
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    observer?.observe(room);
    const { fonts } = document as { fonts?: FontFaceSet };
    fonts?.addEventListener('loadingdone', fit);
    return () => {
      observer?.disconnect();
      fonts?.removeEventListener('loadingdone', fit);
    };
  }, [text, least, most, field]);
  return ref;
}
