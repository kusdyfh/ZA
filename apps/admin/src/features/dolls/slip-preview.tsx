import {
  dollPriceWithScrub,
  dollSlipLines,
  isArabicText,
  type Doll,
  type DollSettings,
} from '@za/shared';

/** Prices as the store writes them. */
const price = (amount: number) =>
  amount === 0 ? 'هدية' : `${amount.toLocaleString('en-US')} د.ع`;

/** A doll's prescription in the store's own colors, with what is on the page now, saved or not. */
export function SlipPreview({
  settings,
  doll,
}: {
  settings: DollSettings;
  doll: Pick<Doll, 'id' | 'name' | 'price' | 'inStock'>;
}) {
  const { texts, discount } = settings;
  const withScrub = dollPriceWithScrub(doll.price, discount);

  return (
    <div
      dir={isArabicText(texts.title) ? 'rtl' : 'ltr'}
      className="overflow-hidden rounded-md bg-[#FFF4E6] px-4 py-7 text-[#241F23]"
    >
      <div className="relative mx-auto max-w-[17rem] rotate-[-1.6deg] rounded bg-[#FFFDF8] p-5 shadow-lg before:absolute before:inset-x-0 before:-top-1.5 before:h-[7px] before:-scale-y-100 before:bg-[conic-gradient(from_135deg_at_50%_0,#fffdf8_90deg,transparent_0)] before:bg-[length:12px_7px]">
        <p className="flex items-center justify-between gap-3 border-b-2 border-[#7B4D6D] pb-2 text-2xl font-bold text-[#7B4D6D]">
          {texts.slipTitle}
          <span aria-hidden="true" className="font-serif text-[#D9607F]">
            ℞
          </span>
        </p>
        <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 text-[15px] leading-normal">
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
        <p className="mt-4 inline-block rounded-full border-[1.5px] border-dashed border-[#7B4D6D]/45 px-4 py-1 font-bold text-[#7B4D6D]">
          {price(doll.price)}
        </p>
        {withScrub < doll.price && (
          <p className="mt-2 text-[15px] font-semibold text-[#704060]">
            {texts.withScrub}{' '}
            <strong className="font-bold text-[#C2405F]">
              {price(withScrub)}
            </strong>
          </p>
        )}
        <p
          className={
            doll.inStock
              ? 'mt-4 rounded-full bg-[#7B4D6D] px-4 py-3 text-center text-sm font-bold text-[#FFFCFD]'
              : 'mt-4 rounded-full border border-[#7B4D6D]/40 px-4 py-3 text-center text-sm font-bold text-[#7B4D6D]'
          }
        >
          {doll.inStock ? texts.slipButton : texts.soldOut}
        </p>
      </div>
    </div>
  );
}
