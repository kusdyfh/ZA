'use client';

import {
  useEffect,
  useId,
  useRef,
  type CSSProperties,
  type RefObject,
} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Check, Gift, Info, ShoppingBag } from 'lucide-react';
import { cn, nameIn, type HomepageTexts } from '@za/shared';
import type { CardWords } from '@/features/greeting-card/words';
import { priceOf, type PackedPiece } from './contents';
import type { Box } from './use-box';
import type { BoxWords } from './words';

/** Every size here is in em, so the note grows and shrinks with the box it is stuck to. */
const RULE = 'border-b border-[rgba(36,31,35,.13)]';

/** A shadow at either end of the list while there is more of it that way; the paper-colored layers scroll along and cover it. */
const MORE_THIS_WAY: CSSProperties = {
  background: [
    'linear-gradient(#f9f3e3 40%, rgba(249,243,227,0)) top / 100% 2em no-repeat local',
    'linear-gradient(rgba(249,243,227,0), #f9f3e3 60%) bottom / 100% 2em no-repeat local',
    'radial-gradient(farthest-side at 50% 0, rgba(80,30,55,.3), rgba(80,30,55,0)) top / 100% .8em no-repeat scroll',
    'radial-gradient(farthest-side at 50% 100%, rgba(80,30,55,.3), rgba(80,30,55,0)) bottom / 100% .8em no-repeat scroll',
  ].join(),
};

/**
 * The note that comes with the box: what is in it, and the colors and sizes
 * of the piece that is open on it. It is beside the box, taped inside its
 * door, or over the door on a phone. There is only so much room there: a
 * long list scrolls.
 */
export function Note({
  box,
  texts,
  words,
  isArabic,
  onTakeOut,
  isOnDoor,
  card,
}: {
  box: Box;
  texts: Readonly<HomepageTexts>;
  words: BoxWords;
  isArabic: boolean;
  onTakeOut: (item: PackedPiece) => void;
  /** In the door, which is measured in units of the box (za-box.js). */
  isOnDoor: boolean;
  /** The free greeting card, once it is in the box. */
  card: { words: CardWords; isOwn: boolean; onOpen: () => void } | null;
}) {
  const { packed, problem } = box;
  const list = useRef<HTMLUListElement>(null);
  useOpenLineInView(list, box);
  const prices = packed.map(priceOf);
  const total = prices.reduce((sum, price) => sum + price.amount, 0);
  const amount = words.price(total, packed[0]?.product.currency ?? 'IQD');

  return (
    <div
      dir={isArabic ? 'rtl' : 'ltr'}
      className="text-brand-ink relative isolate"
    >
      {/* A shadow of its own: on a turned note, a filter makes Chrome drop the larger letters. */}
      <span
        aria-hidden="true"
        className="absolute inset-x-[.15em] bottom-0 top-[1.2em] -z-10 shadow-[0_.25em_.7em_rgba(80,30,55,.42)]"
      />
      <Image
        src="/brand/za-box/note-edge.webp"
        alt=""
        width={720}
        height={62}
        unoptimized
        className="block h-auto w-full"
      />
      <div className="-mt-px bg-[linear-gradient(90deg,#fbf4e4,#f8f2e2_55%,#f6f0de)] px-[.9em] pb-[1.1em] lg:px-[1.3em]">
        <h3
          dir="auto"
          className={cn(
            'font-display pb-[.3em] text-[1.45em] font-semibold',
            RULE,
          )}
        >
          {texts['showcase.note']}
        </h3>
        {packed.length === 0 ? (
          <p className={cn('py-[1em] leading-relaxed', RULE)}>{words.empty}</p>
        ) : (
          <>
            <ul
              ref={list}
              // A little wider than the text, so an outline on it isn't cut off.
              className={cn(
                'relative -mx-[.4em] overflow-y-auto overflow-x-hidden px-[.4em] [scrollbar-color:theme(colors.brand-mauve)_transparent] [scrollbar-width:thin]',
                isOnDoor ? 'max-h-[calc(var(--u)*520)]' : 'max-h-[11rem]',
              )}
              style={MORE_THIS_WAY}
            >
              {packed.map((item) => (
                <Line
                  key={item.piece.id}
                  item={item}
                  box={box}
                  words={words}
                  isArabic={isArabic}
                  isTight={packed.length > 3}
                  onTakeOut={onTakeOut}
                />
              ))}
            </ul>
            {card && <CardLine {...card} />}
            <p className="text-brand-plum mt-[.35em] flex items-baseline justify-between gap-[1em] pt-[.45em] font-bold">
              <span>
                {words.total}{' '}
                <span className="block text-[.86em] font-medium md:inline">
                  ({words.count(packed.length)})
                </span>
              </span>
              <span className="whitespace-nowrap">
                {prices.some((price) => price.isLeast)
                  ? words.from(amount)
                  : amount}
              </span>
            </p>
          </>
        )}
        <div role="alert">
          {problem && (
            <p className="text-brand-error mt-[.6em] text-[.95em] font-semibold leading-snug">
              {words[problem]}{' '}
              {box.hasFailed && (
                <button
                  type="button"
                  onClick={box.retry}
                  className={cn(SMALL_LINK, 'text-brand-error')}
                >
                  {words.retry}
                </button>
              )}
            </p>
          )}
        </div>
      </div>
      <Image
        src="/brand/za-box/tape.webp"
        alt=""
        width={280}
        height={202}
        unoptimized
        // On the corner away from the title.
        className={cn(
          'pointer-events-none absolute -top-[2.2em] h-auto w-[7.4em]',
          isArabic ? 'left-[3%] -scale-x-100' : 'right-[3%]',
        )}
      />
    </div>
  );
}

/** The card has a line of its own, below the pieces, and costs nothing. */
function CardLine({
  words,
  isOwn,
  onOpen,
}: {
  words: CardWords;
  isOwn: boolean;
  onOpen: () => void;
}) {
  return (
    <p
      className={cn(
        'motion-safe:animate-brand-fade-up flex items-center gap-[.55em] py-[.3em] font-semibold leading-snug',
        RULE,
      )}
    >
      <Gift
        className="text-brand-berry h-[1.1em] w-[1.1em] shrink-0"
        aria-hidden="true"
      />
      <span className="flex grow flex-wrap items-center gap-x-[.7em]">
        {words.name}
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={onOpen}
          className={cn(SMALL_LINK, 'text-[.9em]')}
        >
          {isOwn ? words.change : words.write}
        </button>
      </span>
      <span className="text-brand-success-text whitespace-nowrap text-[.94em]">
        {words.free}
      </span>
    </p>
  );
}

/** Scrolls a list that is longer than its room to the piece she is working on, and leaves the page where it is. */
function useOpenLineInView(
  list: RefObject<HTMLUListElement | null>,
  { openPieceId, packed }: Box,
) {
  const open = packed.find((item) => item.piece.id === openPieceId);
  const variantId = open?.piece.variantId;
  useEffect(() => {
    const room = list.current;
    const line = room?.querySelector('[aria-expanded="true"]')?.closest('li');
    if (!room || !line || room.scrollHeight <= room.clientHeight) return;
    const end = line.offsetTop + line.offsetHeight - room.clientHeight;
    room.scrollTo({
      top: Math.min(line.offsetTop, Math.max(room.scrollTop, end)),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    });
  }, [list, openPieceId, variantId, packed.length]);
}

function Line({
  item,
  box,
  words,
  isArabic,
  isTight,
  onTakeOut,
}: {
  item: PackedPiece;
  box: Box;
  words: BoxWords;
  isArabic: boolean;
  isTight: boolean;
  onTakeOut: (item: PackedPiece) => void;
}) {
  const id = useId();
  const { piece, product, outfit, size } = item;
  const isOpen = box.openPieceId === piece.id;
  const price = priceOf(item);
  const amount = words.price(price.amount, product.currency);

  return (
    <li className={RULE}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={() => box.showPiece(piece.id)}
        className={cn(
          'focus-visible:outline-brand-plum flex w-full items-center gap-[.55em] text-start font-semibold leading-snug focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px]',
          isTight ? 'min-h-[2em] py-[.15em]' : 'min-h-[2.5em] py-[.35em]',
        )}
      >
        {outfit.color && (
          <Dot hex={outfit.color.hex} className="h-[.95em] w-[.95em]" />
        )}
        <span className="grow">
          {nameIn(product.name, isArabic)}{' '}
          {outfit.color && nameIn(outfit.color.name, isArabic)}{' '}
          {size?.label && <bdi className="text-brand-plum">{size.label}</bdi>}
        </span>
        <span className="whitespace-nowrap text-[.94em]">
          {price.isLeast ? words.from(amount) : amount}
        </span>
      </button>
      {isOpen && (
        <div id={id} className="flex flex-col gap-[.55em] pb-[.75em]">
          <Choices item={item} box={box} words={words} isArabic={isArabic} />
          {!size && (
            <p className="text-brand-berry text-[.9em] font-semibold">
              {words.sizeForCart}
            </p>
          )}
          {outfit.color?.note && (
            <p
              dir="auto"
              className="bg-brand-gold-tint flex items-start gap-[.4em] rounded-[.6em] px-[.6em] py-[.35em] text-[.88em] leading-snug"
            >
              <Info
                className="text-brand-berry mt-[.15em] h-[1.1em] w-[1.1em] shrink-0"
                aria-hidden="true"
              />
              {outfit.color.note}
            </p>
          )}
          <p className="flex flex-wrap items-center gap-x-[.65em] text-[.9em] font-semibold md:gap-x-[1.3em]">
            {/* Said once it is there, and again when a new size has taken the old one's place. */}
            <span role="status" className="contents">
              {size && !box.hasFailed && (
                <CartState
                  isIn={piece.inCart?.variantId === size.variantId}
                  words={words}
                />
              )}
            </span>
            <Link href={`/products/${product.slug}`} className={SMALL_LINK}>
              {words.details}
            </Link>
            <button
              type="button"
              onClick={() => onTakeOut(item)}
              className={SMALL_LINK}
            >
              {words.remove}
            </button>
          </p>
        </div>
      )}
    </li>
  );
}

function CartState({ isIn, words }: { isIn: boolean; words: BoxWords }) {
  const Icon = isIn ? Check : ShoppingBag;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-[.35em] whitespace-nowrap',
        isIn ? 'text-brand-success-text' : 'text-brand-ink/75',
      )}
    >
      <Icon className="h-[1.15em] w-[1.15em]" aria-hidden="true" />
      {isIn ? words.inCart : words.adding}
    </span>
  );
}

const SMALL_LINK =
  'text-brand-plum decoration-brand-dusty hover:decoration-brand-plum focus-visible:outline-brand-plum py-[.3em] underline underline-offset-[.25em] focus-visible:outline focus-visible:outline-2';

/** Every color the product comes in, also those with no hanger, and the sizes of the one picked. */
function Choices({
  item,
  box,
  words,
  isArabic,
}: {
  item: PackedPiece;
  box: Box;
  words: BoxWords;
  isArabic: boolean;
}) {
  const { piece, product, outfit } = item;
  const colors = product.outfits.filter((other) => other.color);
  const hasSizes = outfit.sizes.some((size) => size.label !== null);

  return (
    <>
      {colors.length > 1 && (
        <Row label={words.color}>
          {colors.map((other) => {
            const isPicked = other.id === outfit.id;
            return (
              <button
                key={other.id}
                type="button"
                role="radio"
                aria-checked={isPicked}
                aria-label={nameIn(other.color!.name, isArabic)}
                title={nameIn(other.color!.name, isArabic)}
                onClick={() => box.chooseColor(item, other)}
                className={cn(
                  'focus-visible:outline-brand-plum grid h-[max(1.65em,24px)] w-[max(1.65em,24px)] place-items-center rounded-full border-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1',
                  isPicked ? 'border-brand-plum' : 'border-transparent',
                )}
              >
                <Dot
                  hex={other.color!.hex}
                  className="h-[calc(100%-4px)] w-[calc(100%-4px)]"
                />
              </button>
            );
          })}
        </Row>
      )}
      {hasSizes && (
        <Row label={words.size}>
          {outfit.sizes.map((size) => {
            const isPicked = size.variantId === piece.variantId;
            return (
              <button
                key={size.variantId}
                type="button"
                role="radio"
                aria-checked={isPicked}
                data-size-of={piece.id}
                onClick={() => box.chooseSize(item, size.variantId)}
                className={cn(
                  'focus-visible:outline-brand-plum min-h-[max(1.9em,24px)] min-w-[2.7em] scroll-mb-24 rounded-full border px-[.7em] text-[.95em] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1',
                  isPicked
                    ? 'border-brand-plum bg-brand-plum text-brand-paper'
                    : box.problem === 'chooseSize'
                      ? 'border-brand-error text-brand-error'
                      : 'border-brand-mauve text-brand-ink hover:border-brand-plum',
                )}
              >
                {size.label ?? words.oneSize}
              </button>
            );
          })}
        </Row>
      )}
    </>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-[.7em]">
      <span
        // Phones and tablets have no room for it, and colors and sizes speak for themselves.
        className="text-brand-ink/75 hidden min-w-[3em] text-[.88em] lg:inline"
        aria-hidden="true"
      >
        {label}
      </span>
      <div
        role="radiogroup"
        aria-label={label}
        className="flex flex-wrap items-center gap-[.35em]"
      >
        {children}
      </div>
    </div>
  );
}

function Dot({ hex, className }: { hex: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'block shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgba(36,31,35,.18)]',
        className,
      )}
      style={{ backgroundColor: hex }}
    />
  );
}
