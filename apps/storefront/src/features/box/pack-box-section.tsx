'use client';

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import Script from 'next/script';
import { Heading } from '@za/ui';
import { cn, isArabicText, type HomepageTexts } from '@za/shared';
import { CardDialog } from '@/features/greeting-card/card-dialog';
import { cardWords } from '@/features/greeting-card/words';
import { useGreetingCardMessage } from '@/lib/cart/greeting-card-message';
import { AirborneOutfit } from './airborne-outfit';
import { useBoxProducts } from './api';
import { AirborneCard, BoxCard, useCardPlace } from './box-card';
import { BoxInside } from './box-inside';
import { MAX_PIECES } from './contents';
import { Note } from './note';
import { arrangeRail, type BoxProduct } from './outfits';
import { Rail } from './rail';
import { CloseRow, ReadyCard } from './ready-card';
import { useBox } from './use-box';
import { useMoves } from './use-moves';
import { boxWords } from './words';
import { FloorShadow, ZaBox, type DoorPart, type Screen } from './za-box';

/**
 * "Pack your box": the visitor takes outfits off the rail, by a tap or by
 * hand, and they go into the box the order ships in, and into the cart with
 * it (use-box.ts). With the first one comes the free greeting card, for her
 * to write on (box-card.tsx). Closing the box leads on to checkout. The products are
 * the ones staff ticked for this place; with none, there is no section.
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
  const items = useMemo(() => arrangeRail(products), [products]);

  const box = useBox(products);
  const rail = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const moves = useMoves({ box, rail, area });

  const isNear = useNear(area);
  const [script, setScript] = useState<'loading' | 'ready' | 'failed'>(
    'loading',
  );
  const screen = useScreen();
  // The note is taped inside the door, or over it on a phone, where the door is too small for it.
  const isOnDoor = screen !== 'phone' && script !== 'failed';

  const isEmpty = box.packed.length === 0;
  // It stays open under an outfit that is on its way.
  const isOpen = !box.isClosed || moves.trips.length > 0;
  const [isDoorShut, setDoorShut] = useState(true);
  const isReady = !isOpen && !isEmpty && isDoorShut && box.isInStep;
  // A box that was shut before the page loaded is no news.
  const [wasOpen, setWasOpen] = useState(false);
  if (isOpen && !wasOpen) setWasOpen(true);
  const [isInvited, setInvited] = useState(false);

  const cardButton = useRef<HTMLButtonElement>(null);
  const [ownMessage, saveOwnMessage] = useGreetingCardMessage();
  const aboutCard = cardWords(isArabic);
  const { place: cardPlace, land: landCard } = useCardPlace({
    hasPieces: !isEmpty,
    isPieceComing: box.packed.some(({ piece }) =>
      moves.awayPieces.has(piece.id),
    ),
    isOpen,
  });
  const isCardIn = cardPlace === 'in';
  /** Where the card is on the screen while it is looked at closely; null while it isn't. */
  const [closeUpFrom, setCloseUpFrom] = useState<DOMRect | null>(null);
  const lookAtCard = () =>
    setCloseUpFrom(cardButton.current?.getBoundingClientRect() ?? null);

  // A box that can't be closed yet asks for the size it waits for.
  const { openPieceId, problem } = box;
  useEffect(() => {
    if (problem !== 'chooseSize') return;
    area.current
      ?.querySelector<HTMLElement>(`[data-size-of="${openPieceId}"]`)
      ?.focus();
  }, [problem, openPieceId]);

  function onDoor(part: DoorPart) {
    if (part === 'stage') return;
    if (isOpen) {
      // A tap on the open box means nothing; its own door button, by keyboard, shuts it.
      if (part === 'button') box.close();
    } else if (isEmpty) {
      setInvited(true);
      moves.invite();
    } else {
      box.open();
    }
  }

  const inside = (
    <>
      <BoxInside packed={box.packed} awayIds={moves.awayPieces} />
      <BoxCard
        texts={texts}
        ownMessage={ownMessage}
        place={cardPlace}
        isOpen={isOpen}
        label={aboutCard.open}
        onOpen={lookAtCard}
        cardRef={cardButton}
      />
    </>
  );
  const note = (
    <Note
      box={box}
      texts={texts}
      words={words}
      isArabic={isArabic}
      onTakeOut={moves.takeOutByNote}
      isOnDoor={isOnDoor}
      card={
        isCardIn
          ? {
              words: aboutCard,
              isOwn: ownMessage !== '',
              onOpen: lookAtCard,
            }
          : null
      }
    />
  );
  const closeLabel = texts['showcase.close'];
  // What lies beside the box comes once its door has swung over there.
  const besideTheBox = cn(
    'ease-brand absolute transition-[transform,opacity,visibility] motion-reduce:transition-opacity',
    isOpen
      ? 'opacity-100 delay-[450ms] duration-500'
      : 'invisible opacity-0 duration-200',
  );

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

      <div ref={moves.watchTouch}>
        <div ref={rail} className="mx-auto max-w-[70rem]">
          <Rail
            items={items}
            packedIds={new Set(box.packed.map((item) => item.outfit.id))}
            awayIds={moves.awayOutfits}
            wantedId={moves.wantedOutfit}
            notice={moves.isFull ? words.full(MAX_PIECES) : null}
            isArabic={isArabic}
            words={words}
            onTap={moves.onHanger}
            onDown={moves.onHangerDown}
          />
        </div>

        {/* Smaller on a low screen, so the rail and the box are seen together. */}
        <div
          ref={area}
          {...moves.boxHandlers}
          // Its left and right are the box's own in both languages: the door opens to the right.
          dir="ltr"
          className={cn(
            'relative isolate mx-auto mt-2 h-[clamp(22rem,66vw,24rem)] max-w-[34rem] scroll-mb-3 scroll-mt-20 md:mt-16 md:aspect-[2340/1240] md:h-auto md:max-w-none lg:mt-20 lg:aspect-[2620/1240] lg:max-w-[clamp(60rem,calc((100vh-19rem)*2.11),76rem)] lg:-scroll-mb-12',
            '[&[data-over-outfit]_za-box[open]::part(stage)]:cursor-grab [&_za-box[open]::part(stage)]:cursor-default',
            moves.isCarrying &&
              'cursor-grabbing [&_za-box[open]::part(stage)]:cursor-grabbing',
          )}
        >
          <p
            dir={isArabic ? 'rtl' : 'ltr'}
            aria-hidden={isInvited}
            className={cn(
              'text-brand-plum pointer-events-none absolute inset-x-4 top-1 text-center font-medium transition-opacity duration-300 md:-top-9 lg:-top-11 lg:text-lg',
              (isOpen || !isEmpty) && 'opacity-0',
            )}
          >
            {isEmpty && words.start}
          </p>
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
              isAside={!isEmpty || isOpen}
              screen={screen}
              label={texts['showcase.note']}
              onDoor={onDoor}
              onShut={setDoorShut}
            >
              <div slot="mid">{inside}</div>
              {isOnDoor && (
                <div
                  slot="door"
                  data-note
                  inert={!isOpen}
                  className="flex cursor-default flex-col items-start text-[length:max(calc(var(--u)*35),13px)]"
                >
                  <div className="ml-[calc(var(--u)*50)] mt-[calc(var(--u)*88)] w-[66%] -rotate-2">
                    {note}
                  </div>
                  <CloseRow
                    box={box}
                    label={closeLabel}
                    className="ml-[calc(var(--u)*70)] mt-[1em]"
                  />
                </div>
              )}
            </ZaBox>
          )}
          {script === 'failed' && (
            <div className="rounded-brand-sm absolute left-[3%] top-2 aspect-[1034/1102] w-[46%] max-w-[26rem] border-[8px] border-[#cf7ba1] bg-[#be648b] md:left-[8%]">
              {inside}
            </div>
          )}

          {!isOnDoor && (
            <>
              <div
                data-note
                inert={!isOpen}
                className={cn(
                  'right-[2%] top-1 w-[48%] text-[13px] md:right-[8%] md:w-[24rem] md:text-base',
                  isOpen ? '-rotate-1' : '-translate-x-3',
                  besideTheBox,
                )}
              >
                {note}
              </div>
              <div
                inert={!isOpen}
                className={cn(
                  'bottom-2 left-0 flex w-[52%] justify-center text-[13px]',
                  besideTheBox,
                )}
              >
                <CloseRow box={box} label={closeLabel} />
              </div>
            </>
          )}
          {isReady && (
            <div
              dir={isArabic ? 'rtl' : 'ltr'}
              data-note
              className="absolute inset-y-0 right-[2%] flex w-[46%] items-center justify-center md:right-[4%] md:w-[42%]"
            >
              <ReadyCard
                box={box}
                texts={texts}
                words={words}
                isNews={wasOpen}
              />
            </div>
          )}
        </div>
      </div>

      <p role="status" className="sr-only">
        {box.isClosed && !box.isInStep
          ? words.adding
          : isInvited && isEmpty && words.start}
      </p>
      <p role="status" className="sr-only">
        {isCardIn && isOpen && aboutCard.arrived}
      </p>

      <p className="mt-8 text-center">
        <Link
          href="/shop"
          dir="auto"
          className="rounded-brand-pill border-brand-plum text-brand-plum hover:bg-brand-plum hover:text-brand-paper inline-block border px-5 py-2 text-sm font-semibold"
        >
          {texts['showcase.viewAll']}
        </Link>
      </p>

      {closeUpFrom && (
        <CardDialog
          texts={texts}
          words={aboutCard}
          isArabic={isArabic}
          ownMessage={ownMessage}
          onSave={saveOwnMessage}
          onClose={() => setCloseUpFrom(null)}
          from={closeUpFrom}
        />
      )}

      {(moves.trips.length > 0 || cardPlace === 'flying') &&
        createPortal(
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
          >
            {moves.trips.map((trip) => (
              <AirborneOutfit
                key={trip.id}
                outfit={trip.outfit}
                start={trip.start}
                largest={trip.largest}
                hand={moves.hand}
                flight={trip.flight}
                onLand={() => moves.land(trip)}
              />
            ))}
            {cardPlace === 'flying' && (
              <AirborneCard
                texts={texts}
                ownMessage={ownMessage}
                target={cardButton}
                onLand={landCard}
              />
            )}
          </div>,
          document.body,
        )}
    </section>
  );
}

/** True from the moment the element has come this near to the screen. */
function useNear(ref: RefObject<HTMLElement | null>): boolean {
  const [isNear, setNear] = useState(false);
  useEffect(() => {
    if (!ref.current || isNear) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => entry?.isIntersecting && setNear(true),
      { rootMargin: '800px' },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, isNear]);
  return isNear;
}

/** A phone on the server and until the page has loaded. */
function useScreen(): Screen {
  const [screen, setScreen] = useState<Screen>('phone');
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    // As in tailwind’s md and lg.
    const tablet = window.matchMedia('(min-width: 768px)');
    const computer = window.matchMedia('(min-width: 1024px)');
    const update = () =>
      setScreen(
        computer.matches ? 'computer' : tablet.matches ? 'tablet' : 'phone',
      );
    update();
    tablet.addEventListener('change', update);
    computer.addEventListener('change', update);
    return () => {
      tablet.removeEventListener('change', update);
      computer.removeEventListener('change', update);
    };
  }, []);
  return screen;
}
