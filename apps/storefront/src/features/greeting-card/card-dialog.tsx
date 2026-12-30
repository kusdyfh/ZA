'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from 'react';
import { flushSync } from 'react-dom';
import { X } from 'lucide-react';
import {
  cn,
  GREETING_CARD_MESSAGE_LIMIT,
  type HomepageTexts,
} from '@za/shared';
import { StoreCard } from './store-card';
import type { CardWords } from './words';

const PILL =
  'rounded-brand-pill focus-visible:outline-brand-ink inline-flex min-h-11 items-center justify-center px-6 text-center font-semibold transition-[background-color,transform] duration-150 active:scale-[.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-colors';
const FULL = cn(PILL, 'bg-brand-plum text-brand-paper hover:bg-brand-berry');
const LINED = cn(
  PILL,
  'border-brand-plum text-brand-plum hover:bg-brand-blush border',
);

const EASE = 'cubic-bezier(.22,1,.36,1)';

/**
 * The card up close. It can stay as it is, or she writes on it, right where
 * the store's words were and as they will be printed.
 */
export function CardDialog({
  texts,
  words,
  isArabic,
  ownMessage,
  onSave,
  onClose,
  from,
}: {
  texts: Readonly<HomepageTexts>;
  words: CardWords;
  isArabic: boolean;
  ownMessage: string;
  onSave: (text: string) => void;
  onClose: () => void;
  /** Where the card was on the screen: it comes from there. */
  from?: DOMRect;
}) {
  const titleId = useId();
  const hintId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [isWriting, setWriting] = useState(false);
  const [draft, setDraft] = useState(ownMessage);

  // The page behind it stays where it is.
  useEffect(() => {
    const { style } = document.documentElement;
    const { overflow } = style;
    style.overflow = 'hidden';
    return () => {
      style.overflow = overflow;
    };
  }, []);

  const origin = useRef(from);
  useLayoutEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
    const element = card.current;
    const start = origin.current;
    if (!element || !start || !canMove(element)) return;
    const place = element.getBoundingClientRect();
    const x = start.left + start.width / 2 - place.left - place.width / 2;
    const y = start.top + start.height / 2 - place.top - place.height / 2;
    const scale = start.height / place.height;
    element.animate(
      [
        { transform: `translate(${x}px,${y}px) scale(${scale}) rotate(6deg)` },
        { transform: 'none' },
      ],
      { duration: 460, easing: EASE },
    );
  }, []);

  function write() {
    // Rendered at once: a phone opens its keyboard only for a field focused within the tap.
    flushSync(() => {
      setDraft(ownMessage);
      setWriting(true);
    });
    const { current } = field;
    if (!current) return;
    current.focus();
    current.setSelectionRange(ownMessage.length, ownMessage.length);
    if (canMove(current)) {
      current.animate([{ opacity: 0 }, { opacity: 1 }], 200);
    }
  }

  function stopWriting() {
    flushSync(() => setWriting(false));
    button.current?.focus({ preventScroll: true });
  }

  function save() {
    onSave(draft);
    stopWriting();
    if (card.current && canMove(card.current)) {
      card.current.animate(
        [{ transform: 'scale(.96)' }, { transform: 'none' }],
        { duration: 320, easing: EASE },
      );
    }
  }

  const onBackdrop = (event: MouseEvent) => {
    // A tap beside it closes it, unless there is something she would lose.
    if (event.target === dialog.current && !isWriting) dialog.current?.close();
  };

  return (
    // Escape closes it, and its own buttons do; the tap beside it is a convenience.
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      dir={isArabic ? 'rtl' : 'ltr'}
      lang={isArabic ? 'ar' : 'en'}
      onClose={onClose}
      onClick={onBackdrop}
      className="text-brand-ink backdrop:bg-brand-ink/55 m-auto max-h-[100dvh] w-[min(100vw,26rem)] max-w-none overflow-y-auto overflow-x-hidden bg-transparent p-3 backdrop:animate-[brand-fade-in-only_200ms_ease-out]"
    >
      <div className="rounded-brand-lg bg-brand-paper relative flex flex-col items-center gap-3 px-5 pb-5 pt-4 text-center">
        <h2
          id={titleId}
          className="font-display text-brand-plum px-8 text-xl font-semibold"
        >
          {words.title}
        </h2>
        <button
          type="button"
          aria-label={words.close}
          onClick={() => dialog.current?.close()}
          className="text-brand-plum hover:bg-brand-blush focus-visible:outline-brand-plum absolute end-2 top-2 grid h-11 w-11 place-items-center rounded-full focus-visible:outline focus-visible:outline-2"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div
          ref={card}
          className="shadow-brand-tight aspect-[2/3] w-[min(100%,19rem,calc((100dvh-15.5rem)*2/3))] min-w-44 rounded-[4.4%/2.93%]"
        >
          <StoreCard
            texts={texts}
            ownMessage={ownMessage}
            field={
              isWriting
                ? {
                    ref: field,
                    value: draft,
                    onChange: setDraft,
                    label: words.yourWords,
                    describedBy: hintId,
                    placeholder: words.placeholder,
                    maxLength: GREETING_CARD_MESSAGE_LIMIT,
                  }
                : undefined
            }
          />
        </div>

        <p
          id={hintId}
          className="text-brand-ink/80 max-w-[20rem] text-balance text-sm leading-relaxed"
        >
          {isWriting || ownMessage ? words.writeHint : words.hint}
          {isWriting && (
            <span className="block font-semibold tabular-nums">
              {words.left(GREETING_CARD_MESSAGE_LIMIT - draft.length)}
            </span>
          )}
        </p>

        <div className="flex flex-wrap justify-center gap-2">
          {isWriting ? (
            <>
              <button type="button" onClick={save} className={FULL}>
                {words.save}
              </button>
              <button type="button" onClick={stopWriting} className={LINED}>
                {words.cancel}
              </button>
            </>
          ) : (
            <>
              <button
                ref={button}
                type="button"
                onClick={ownMessage ? () => dialog.current?.close() : write}
                className={FULL}
              >
                {ownMessage ? words.done : words.write}
              </button>
              <button
                type="button"
                onClick={ownMessage ? write : () => dialog.current?.close()}
                className={LINED}
              >
                {ownMessage ? words.change : words.keep}
              </button>
            </>
          )}
        </div>
        {ownMessage && !isWriting && (
          <button
            type="button"
            onClick={() => {
              onSave('');
              button.current?.focus({ preventScroll: true });
            }}
            className="text-brand-plum focus-visible:outline-brand-plum py-1.5 text-sm font-semibold underline underline-offset-4 focus-visible:outline focus-visible:outline-2"
          >
            {words.backToStore}
          </button>
        )}
      </div>
    </dialog>
  );
}

/** Whether it may move: she hasn't asked for less of that, and the browser can. */
function canMove(element: Element): boolean {
  return (
    typeof element.animate === 'function' &&
    !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}
