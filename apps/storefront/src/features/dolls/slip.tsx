'use client';

import { Button } from '@za/ui';
import {
  cn,
  dollPriceWithScrub,
  dollSlipLines,
  type DollSettings,
} from '@za/shared';
import type { ShownDoll } from './dolls';

/** The prescription written for a doll, with her price and the button that puts her in the cart. */
export function Slip({
  doll,
  settings,
  price,
  hasScrub,
  isAdding,
  onAdd,
}: {
  doll: ShownDoll;
  settings: DollSettings;
  /** An amount as the section writes it. */
  price: (amount: number) => string;
  /** A scrub in the cart makes her cheaper already. */
  hasScrub: boolean;
  isAdding: boolean;
  onAdd: () => void;
}) {
  const { texts } = settings;
  const withScrub = dollPriceWithScrub(doll.price, settings.discount);
  const isCheaper = withScrub < doll.price;

  return (
    <div className="relative rotate-[-1.6deg] rounded bg-[#fffdf8] px-3.5 pb-4 pt-3.5 shadow-[0_14px_28px_rgba(112,64,96,.22)] before:absolute before:inset-x-0 before:-top-1.5 before:h-[7px] before:-scale-y-100 before:bg-[conic-gradient(from_135deg_at_50%_0,#fffdf8_90deg,transparent_0)] before:bg-[length:12px_7px] lg:px-5 lg:pb-[22px] lg:pt-5">
      <h3 className="font-display text-brand-plum border-brand-plum flex items-center justify-between gap-2 border-b-2 pb-2 text-[21px] font-bold leading-tight lg:text-[27px]">
        {texts.slipTitle}
        <span
          aria-hidden="true"
          className="font-serif text-[1.1em] leading-none text-[#d9607f]"
        >
          ℞
        </span>
      </h3>
      <div aria-live="polite">
        <dl className="mt-2.5 grid grid-cols-[fit-content(45%)_minmax(0,1fr)] gap-x-2 gap-y-1.5 text-[13.5px] leading-normal lg:mt-3 lg:gap-x-3 lg:gap-y-2 lg:text-base lg:leading-normal">
          {dollSlipLines(settings, doll).map(({ field, label, text }) => (
            <div key={field} className="contents">
              <dt className={label ? 'text-[#7d6875]' : 'hidden'}>{label}</dt>
              <dd
                className={label ? 'font-semibold' : 'col-span-2 font-semibold'}
              >
                {text}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-brand-plum border-brand-plum/45 rounded-brand-pill mt-3 inline-block whitespace-nowrap border-[1.5px] border-dashed px-3 py-1 text-sm font-bold lg:mt-4 lg:px-4 lg:py-1.5 lg:text-base">
          {hasScrub && isCheaper ? (
            <>
              <s className="me-2 text-[0.85em] font-medium text-[#7d6875]">
                {price(doll.price)}
              </s>
              <span className="text-[#c2405f]">{price(withScrub)}</span>
            </>
          ) : (
            price(doll.price)
          )}
        </p>
        {!hasScrub && isCheaper && (
          <p className="text-brand-berry mt-2 text-[13.5px] font-semibold leading-normal lg:text-base">
            {texts.withScrub}{' '}
            <strong className="whitespace-nowrap font-bold text-[#c2405f]">
              {price(withScrub)}
            </strong>
          </p>
        )}
      </div>
      <Button
        onClick={onAdd}
        isLoading={isAdding}
        disabled={!doll.inStock || isAdding}
        className={cn(
          'mt-3 h-auto min-h-11 w-full rounded-full px-3 py-2.5 text-[14.5px] font-bold lg:mt-4 lg:min-h-12 lg:text-[17px]',
          doll.inStock
            ? 'bg-brand-plum text-brand-paper hover:bg-brand-berry disabled:bg-brand-plum disabled:text-brand-paper'
            : 'disabled:text-brand-plum disabled:outline-brand-plum/40 disabled:bg-transparent disabled:outline disabled:outline-1',
        )}
      >
        {doll.inStock ? texts.slipButton : texts.soldOut}
      </Button>
    </div>
  );
}
