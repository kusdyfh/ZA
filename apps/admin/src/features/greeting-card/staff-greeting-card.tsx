import { useQuery } from '@tanstack/react-query';
import { normalizeHomepageTexts, type HomepageTexts } from '@za/shared';
import { GreetingCard } from '@za/ui';
import { ARABIC_FONT_FAMILIES } from '@/features/store-fonts/arabic-fonts';
import { apiFetch } from '@/lib/api/client';

/** As on the store (its features/greeting-card/store-card.tsx). */
const FONTS = {
  ribbon: `${ARABIC_FONT_FAMILIES['aref-ruqaa']}, serif`,
  message: `${ARABIC_FONT_FAMILIES['playpen-sans-arabic']}, cursive`,
};

/**
 * What the store writes on its card, for whoever packs an order: read from
 * the store's own address, as the homepage texts themselves are only open to
 * staff who may change them.
 */
export function useStoreCardTexts() {
  return useQuery({
    queryKey: ['greeting-card-texts'],
    queryFn: async () => {
      const { texts } = await apiFetch<{ texts: unknown }>(
        '/storefront/cms/homepage-texts',
      );
      return normalizeHomepageTexts(texts);
    },
  });
}

/** The card just as the customer saw it: the store's words, or her own. */
export function StaffGreetingCard({
  texts,
  ownMessage = null,
  className,
}: {
  texts: Pick<HomepageTexts, 'greetingCard.ribbon' | 'greetingCard.message'>;
  ownMessage?: string | null;
  className?: string;
}) {
  return (
    <GreetingCard
      ribbon={texts['greetingCard.ribbon']}
      message={ownMessage ?? texts['greetingCard.message']}
      isOwnMessage={ownMessage !== null}
      fonts={FONTS}
      className={className}
    />
  );
}
