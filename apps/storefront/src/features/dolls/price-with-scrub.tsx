'use client';

import { dollPriceWithScrub, isArabicText } from '@za/shared';
import { useDolls } from './api';
import { priceOf } from './dolls';

/**
 * Under the price on a doll's own page: what she costs with a scrub. Nothing
 * on a scrub's page, or while the store takes nothing off.
 */
export function PriceWithScrub({
  slug,
  colorId,
}: {
  slug: string;
  colorId: string | null;
}) {
  const store = useDolls();
  const doll = store?.dolls.find(
    (item) => item.slug === slug && (item.color?.id ?? null) === colorId,
  );
  if (!store || !doll) return null;
  const { discount, texts } = store.settings;
  const price = dollPriceWithScrub(doll.price, discount);
  if (price === doll.price) return null;
  const isArabic = isArabicText(texts.withScrub);
  return (
    <p
      dir={isArabic ? 'rtl' : 'ltr'}
      lang={isArabic ? 'ar' : undefined}
      className="text-brand-berry mt-1 w-fit font-semibold"
    >
      {texts.withScrub}{' '}
      <strong className="whitespace-nowrap font-bold text-[#c2405f]">
        {priceOf(price, doll.currency, isArabic)}
      </strong>
    </p>
  );
}
