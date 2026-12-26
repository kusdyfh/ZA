'use client';

import {
  createElement,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Script from 'next/script';
import { Check } from 'lucide-react';
import { Heading } from '@za/ui';
import { cn, type HomepageTexts } from '@za/shared';
import { useCustomerAuth } from '@/lib/auth/auth-context';
import { CHECKOUT_SIGN_IN_PATH } from '@/lib/auth/return-to';
import { useBoxProducts } from './api';
import { BoxInside } from './box-inside';
import { MAX_PIECES, priceOf } from './contents';
import { Note } from './note';
import { arrangeRail, isArabicText, type BoxProduct } from './outfits';
import { Rail } from './rail';
import { useBox, type Box } from './use-box';
import { boxWords, type BoxWords } from './words';

/** How <za-box> stands, closed and open (see its header): beside its door on a wide screen, filling a small one. */
const WIDE = { stage: 2620, pose: '25,-6,.98,-520,24,168,24' };
const NARROW = { stage: 1240, pose: '22,-6,1.02,-40,0,160,24' };

const PILL =
  'rounded-brand-pill bg-brand-plum text-brand-paper hover:bg-brand-berry focus-visible:outline-brand-ink inline-flex items-center justify-center text-center font-semibold transition-[background-color,transform] duration-150 active:scale-[.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-colors';

/**
 * "Pack your box": the visitor takes outfits off the rail and they go into
 * the box the order ships in, and into the cart with it (use-box.ts). Closing
 * the box leads on to checkout. The products are the ones staff ticked for
 * this place; with none, there is no section.
 */
export function PackBoxSection({ texts }: { texts: Readonly<HomepageTexts> }) {
  const products = useBoxProducts();
  return products.length > 0 ? (
    <PackBox products={products} texts={texts} />
  ) : null;
}

function PackBox({
  products,
  texts,
}: {
  products: BoxProduct[];
  texts: Readonly<HomepageTexts>;
}) {
  const titleId = useId();
  const isArabic = isArabicText(texts['showcase.title']);
  const words = boxWords(isArabic);
  const rail = useMemo(() => arrangeRail(products), [products]);
  const box = useBox(products);

  const area = useRef<HTMLDivElement>(null);
  const isNear = useSeen(area, '800px', 0);
  const isInView = useSeen(area, '0px', 0.3);
  const [isTouched, setTouched] = useState(false);
  const [script, setScript] = useState<'loading' | 'ready' | 'failed'>(
    'loading',
  );
  const [isDoorShut, setDoorShut] = useState(true);
  const isWide = useMediaQuery('(min-width: 1024px)');
  // The note is taped inside the door on a wide screen; otherwise it lies under the box.
  const isOnDoor = isWide && script !== 'failed';

  // Opens by itself the first time it is seen, unless it was left closed.
  const isRevealed = isInView || isTouched || box.isClosed;
  const isOpen = isRevealed && !box.isClosed;
  const isReady = box.isClosed && isDoorShut && box.isInStep;
  const packedIds = new Set(
    isRevealed ? box.packed.map((item) => item.outfit.id) : [],
  );

  // Brings the visitor to the sizes: at once when the box can't be closed
  // without one, and on a small screen, where the note lies below the box,
  // gently once she has seen the outfit go in.
  const { openPieceId, problem } = box;
  const isSizeAsked = problem === 'chooseSize';
  const isSizeBelow =
    isTouched &&
    !isWide &&
    box.packed.some(
      ({ piece, size }) =>
        piece.id === openPieceId && !size && !piece.isSuggestion,
    );
  useEffect(() => {
    const size = area.current?.querySelector<HTMLElement>(
      `[data-size-of="${openPieceId}"]`,
    );
    if (isSizeAsked) size?.focus();
    if (isSizeAsked || !isSizeBelow) return;
    const timer = window.setTimeout(
      () =>
        size?.scrollIntoView({
          block: 'nearest',
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
            .matches
            ? 'auto'
            : 'smooth',
        }),
      650,
    );
    return () => window.clearTimeout(timer);
  }, [isSizeAsked, isSizeBelow, openPieceId]);

  function onDoor(on: 'button' | 'box' | 'stage') {
    if (on === 'stage') return;
    if (isOpen) {
      // A tap on the open box means nothing; its own door button, by keyboard, shuts it.
      if (on === 'button') box.close();
    } else {
      setTouched(true);
      box.reopen();
    }
  }

  const inside = <BoxInside packed={box.packed} isRevealed={isRevealed} />;
  const closeRow = <CloseRow box={box} label={texts['showcase.close']} />;

  return (
    <section
      aria-labelledby={titleId}
      dir={isArabic ? 'rtl' : 'ltr'}
      lang={isArabic ? 'ar' : undefined}
      className="py-section-y relative overflow-hidden supports-[overflow:clip]:overflow-clip"
    >
      <div className="mb-6 px-4 text-center">
        <p dir="auto" className="font-script text-brand-berry text-2xl">
          {texts['showcase.eyebrow']}
        </p>
        <Heading
          id={titleId}
          level={2}
          as="h2"
          dir="auto"
          className="text-brand-ink dark:text-brand-ink"
        >
          {texts['showcase.title']}
        </Heading>
      </div>

      <div className="mx-auto max-w-[70rem]">
        <Rail
          items={rail}
          packedIds={packedIds}
          limit={MAX_PIECES}
          isArabic={isArabic}
          words={words}
          onPick={(outfit) => {
            setTouched(true);
            return box.pick(outfit);
          }}
        />
      </div>

      {/* Smaller on a low screen, so the rail and the box are seen together. */}
      <div
        ref={area}
        className="mx-auto mt-2 max-w-[34rem] lg:mt-20 lg:max-w-[clamp(60rem,calc((100vh-19rem)*2.11),76rem)]"
      >
        <div className="relative isolate aspect-[1240/1300] w-full lg:aspect-[2620/1240]">
          <FloorShadow isVisible={isOpen && script === 'ready'} />
          {isNear && (
            <Script
              src="/brand/za-box/za-box.js"
              onReady={() => setScript('ready')}
              onError={() => setScript('failed')}
            />
          )}
          {script === 'ready' && (
            <ZaBox
              isOpen={isOpen}
              isWide={isWide}
              // Once opened, it shuts in place, leaving room for what comes next.
              isAside={isRevealed}
              label={texts['showcase.note']}
              onDoor={onDoor}
              onShut={setDoorShut}
            >
              <div slot="mid">{inside}</div>
              {isOnDoor && (
                <div
                  slot="door"
                  // By the hinge in both languages: the door's flap covers its other side.
                  dir="ltr"
                  inert={box.isClosed}
                  className="flex cursor-default flex-col items-start text-[length:calc(var(--u)*35)]"
                >
                  <Note
                    box={box}
                    texts={texts}
                    words={words}
                    isArabic={isArabic}
                    isOnDoor
                    className="ml-[calc(var(--u)*50)] mt-[calc(var(--u)*88)] w-[66%] -rotate-2"
                  />
                  <div className="ml-[calc(var(--u)*70)] mt-[1em]">
                    {closeRow}
                  </div>
                </div>
              )}
            </ZaBox>
          )}
          {script === 'failed' && (
            <div className="rounded-brand-sm absolute inset-[6%] mx-auto max-w-[30rem] border-[10px] border-[#cf7ba1] bg-[#be648b] lg:inset-y-0">
              {inside}
            </div>
          )}
          {isOnDoor && isReady && (
            <div className="absolute inset-y-0 right-[4%] flex w-[42%] items-center justify-center">
              <ReadyCard box={box} texts={texts} words={words} />
            </div>
          )}
        </div>

        <div
          className={cn(
            'mx-auto max-w-md px-5 pt-8',
            // Until the page has loaded it doesn't know how wide it is.
            script !== 'failed' && 'lg:hidden',
          )}
        >
          {!isOnDoor &&
            (isReady ? (
              <ReadyCard box={box} texts={texts} words={words} />
            ) : (
              <div
                inert={box.isClosed}
                className={cn(
                  'transition-opacity duration-200',
                  box.isClosed && 'opacity-50',
                )}
              >
                <Note
                  box={box}
                  texts={texts}
                  words={words}
                  isArabic={isArabic}
                />
                <div className="mt-5 flex justify-center">{closeRow}</div>
              </div>
            ))}
        </div>
        <p role="status" className="sr-only">
          {box.isClosed && !box.isInStep && words.adding}
        </p>
      </div>

      <p className="mt-8 text-center">
        <Link
          href="/shop"
          dir="auto"
          className="rounded-brand-pill border-brand-plum text-brand-plum hover:bg-brand-plum hover:text-brand-paper inline-block border px-5 py-2 text-sm font-semibold"
        >
          {texts['showcase.viewAll']}
        </Link>
      </p>
    </section>
  );
}

function CloseRow({ box, label }: { box: Box; label: string }) {
  if (box.packed.length === 0) return null;
  return (
    <div className="flex items-center gap-[.8em]">
      <Image
        src="/brand/za-box/lock.webp"
        alt=""
        width={200}
        height={253}
        unoptimized
        className="h-auto w-[3.1em]"
      />
      <button
        type="button"
        dir="auto"
        onClick={box.close}
        className={cn(PILL, 'min-h-[max(2.7em,40px)] px-[1.5em] text-[1.06em]')}
      >
        {label}
      </button>
    </div>
  );
}

/** Where the door was, once the box is shut and its pieces are in the cart. */
function ReadyCard({
  box,
  texts,
  words,
}: {
  box: Box;
  texts: Readonly<HomepageTexts>;
  words: BoxWords;
}) {
  const { isAuthenticated } = useCustomerAuth();
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => card.current?.focus({ preventScroll: true }), []);
  const total = box.packed.reduce((sum, item) => sum + priceOf(item).amount, 0);

  return (
    <div
      ref={card}
      tabIndex={-1}
      className="motion-safe:animate-brand-fade-up flex flex-col items-center gap-4 text-center outline-none"
    >
      <h3
        dir="auto"
        className="font-display text-brand-plum text-3xl font-semibold lg:text-4xl"
      >
        {texts['showcase.ready']}
      </h3>
      <p className="text-brand-ink text-lg font-medium">
        {words.count(box.packed.length)} ·{' '}
        {words.price(total, box.packed[0]?.product.currency ?? 'IQD')}
      </p>
      <p className="text-brand-success-text flex items-center gap-2 text-base font-semibold">
        <Check className="h-5 w-5" aria-hidden="true" />
        {words.allInCart}
      </p>
      <Link
        href={isAuthenticated ? '/checkout' : CHECKOUT_SIGN_IN_PATH}
        dir="auto"
        className={cn(PILL, 'min-h-12 px-8 text-base')}
      >
        {texts['showcase.checkout']}
      </Link>
      <p className="text-brand-plum flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm font-semibold">
        {[
          { label: words.reopen, onClick: box.reopen },
          { label: words.another, onClick: box.startOver },
        ].map(({ label, onClick }) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            className="focus-visible:outline-brand-plum py-2 underline underline-offset-4 focus-visible:outline focus-visible:outline-2"
          >
            {label}
          </button>
        ))}
      </p>
    </div>
  );
}

/** The <za-box> element (public/brand/za-box/za-box.js), which only says what was tapped; React keeps whether it is open. */
function ZaBox({
  isOpen,
  isWide,
  isAside,
  label,
  onDoor,
  onShut,
  children,
}: {
  isOpen: boolean;
  isWide: boolean;
  isAside: boolean;
  label: string;
  onDoor: (on: 'button' | 'box' | 'stage') => void;
  onShut: (isShut: boolean) => void;
  children: React.ReactNode;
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
      latest.current.onDoor(
        (event as CustomEvent<{ on: 'button' | 'box' | 'stage' }>).detail.on,
      );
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

  const { stage, pose } = isWide ? WIDE : NARROW;
  return createElement(
    'za-box',
    {
      ref: element,
      open: isOpen,
      'no-drag': isOpen ? '' : undefined,
      label,
      stage,
      pose,
      rest: isWide ? `-7,22,.96,${isAside ? -500 : 0},0` : '-8,20,.95,0,0',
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
function FloorShadow({ isVisible }: { isVisible: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'absolute inset-0 -z-10 transition-opacity duration-500',
        isVisible ? 'opacity-100' : 'opacity-0',
      )}
    >
      <span className="absolute left-[4%] top-[80%] h-[12%] w-[88%] -rotate-[1.5deg] rounded-[40px] bg-[rgba(58,10,32,.34)] blur-[22px] lg:left-[12%] lg:top-[77%] lg:h-[13%] lg:w-[38%]" />
      <span className="absolute left-1/2 top-[69%] hidden h-[9%] w-[38%] -rotate-[7deg] rounded-[40px] bg-[rgba(58,10,32,.26)] blur-[22px] lg:block" />
    </div>
  );
}

/** True from the moment the element has come this near, or this far into view. */
function useSeen(
  ref: RefObject<HTMLElement | null>,
  rootMargin: string,
  threshold: number,
): boolean {
  const [isSeen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current || isSeen) return;
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => entry?.isIntersecting && setSeen(true),
      { rootMargin, threshold },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, rootMargin, threshold, isSeen]);
  return isSeen;
}

/** False on the server and until the page has loaded. */
function useMediaQuery(query: string): boolean {
  const [isMatch, setMatch] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const list = window.matchMedia(query);
    const update = () => setMatch(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query]);
  return isMatch;
}
