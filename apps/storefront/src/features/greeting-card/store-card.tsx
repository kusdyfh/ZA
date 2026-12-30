'use client';

import type { HomepageTexts } from '@za/shared';
import { GreetingCard, type GreetingCardField } from '@za/ui';
import { ARABIC_FONT_FAMILIES } from '@/lib/fonts/arabic-fonts';

const CARD_FONTS = {
  ribbon: `${ARABIC_FONT_FAMILIES['aref-ruqaa']}, serif`,
  message: `${ARABIC_FONT_FAMILIES['playpen-sans-arabic']}, cursive`,
};

/** The card with what staff wrote on it (admin → Homepage texts), or with her own words. */
export function StoreCard({
  texts,
  ownMessage,
  field,
  className,
}: {
  texts: Readonly<HomepageTexts>;
  ownMessage: string;
  /** While she writes on it. */
  field?: GreetingCardField;
  className?: string;
}) {
  return (
    <GreetingCard
      ribbon={texts['greetingCard.ribbon']}
      message={ownMessage || texts['greetingCard.message']}
      isOwnMessage={ownMessage !== ''}
      fonts={CARD_FONTS}
      field={field}
      className={className}
    />
  );
}
