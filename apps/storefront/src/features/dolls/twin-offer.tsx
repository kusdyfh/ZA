'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { cn, dollPriceWithScrub, isArabicText } from '@za/shared';
import { useDolls, useHasScrubInCart } from './api';
import { ShelfDoll } from './doll-picture';
import { matchDoll, priceOf, type ScrubColor } from './dolls';

/**
 * The doll in the scrub's color (or the nearest to it), over the button on the
 * scrub's page. It leads to the cabinet's page with her out in front. Her card
 * is in the language staff wrote it in, whatever the page around it is in.
 * Nothing on a doll's own page, when the store doesn't offer them, or when no
 * doll is left in stock.
 */
export function TwinCard({
  slug,
  color,
}: {
  slug: string;
  color: ScrubColor | null;
}) {
  const store = useDolls();
  const hasScrub = useHasScrubInCart();
  if (
    !store?.settings.twinEnabled ||
    store.dolls.some((doll) => doll.slug === slug)
  ) {
    return null;
  }
  const match = matchDoll(store.dolls, color);
  if (!match) return null;

  const { doll, isSameColor } = match;
  const { texts, discount } = store.settings;
  const isArabic = isArabicText(texts.twinTitle);
  const text = isSameColor ? texts.twinText : texts.friendText;
  const withScrub = dollPriceWithScrub(doll.price, discount);
  const isCheaper = withScrub < doll.price;
  const price = (amount: number) => priceOf(amount, doll.currency, isArabic);

  return (
    <Link
      href={`/dolls?doll=${encodeURIComponent(doll.id)}`}
      dir={isArabic ? 'rtl' : 'ltr'}
      lang={isArabic ? 'ar' : undefined}
      // A strip of the store's gingham around the card.
      className="focus-visible:outline-brand-plum group block rounded-[20px] bg-[#fff8f3] bg-[linear-gradient(90deg,rgba(236,146,166,.4)_50%,transparent_50%),linear-gradient(rgba(236,146,166,.4)_50%,transparent_50%)] bg-[length:28px_28px] p-[7px] outline-offset-2 transition-transform duration-150 focus-visible:outline focus-visible:outline-2 active:scale-[.985] motion-reduce:transition-none"
    >
      <span className="text-brand-ink flex items-center gap-3 rounded-[14px] bg-[#fffcf9]/90 p-2.5 sm:gap-4 sm:p-3">
        <span className="relative block h-[4.6rem] w-[4.6rem] shrink-0 overflow-hidden rounded-[16px] bg-[#fff3ec] shadow-[0_5px_12px_rgba(112,64,96,.18)] sm:h-[5.6rem] sm:w-[5.6rem]">
          {/* As far down as her coat. */}
          <ShelfDoll
            photos={doll.photos}
            className="absolute left-1/2 top-[-4%] h-auto w-[132%] max-w-none -translate-x-1/2"
          />
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-display block text-[17px] font-bold leading-snug sm:text-xl">
            {isSameColor ? texts.twinTitle : texts.friendTitle}
          </span>{' '}
          {text && (
            <span className="block text-[13.5px] leading-normal text-[#5b4d56] sm:text-[15px]">
              {text}
            </span>
          )}{' '}
          <span className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm font-bold sm:text-base">
            {hasScrub && isCheaper ? (
              <s className="text-[0.9em] font-medium text-[#7d6875]">
                {price(doll.price)}
              </s>
            ) : (
              <span className="text-brand-plum">{price(doll.price)}</span>
            )}{' '}
            {isCheaper && (
              <span className="text-[#c2405f]">
                {!hasScrub && (
                  <span className="text-brand-berry text-[0.9em] font-semibold">
                    {texts.withScrub}{' '}
                  </span>
                )}
                {price(withScrub)}
              </span>
            )}
          </span>
        </span>
        <span
          aria-hidden="true"
          className="bg-brand-plum text-brand-paper grid h-9 w-9 shrink-0 place-items-center rounded-full"
        >
          <ArrowRight
            className={cn(
              'h-5 w-5 transition-transform duration-200 motion-reduce:transition-none',
              isArabic
                ? '-scale-x-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-x-0.5'
                : '[@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5',
            )}
          />
        </span>
      </span>
    </Link>
  );
}
