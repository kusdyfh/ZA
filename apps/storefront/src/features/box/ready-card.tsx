'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { cn, type HomepageTexts } from '@za/shared';
import { useCustomerAuth } from '@/lib/auth/auth-context';
import { CHECKOUT_SIGN_IN_PATH } from '@/lib/auth/return-to';
import { priceOf } from './contents';
import type { Box } from './use-box';
import type { BoxWords } from './words';

const PILL =
  'rounded-brand-pill bg-brand-plum text-brand-paper hover:bg-brand-berry focus-visible:outline-brand-ink inline-flex items-center justify-center text-center font-semibold transition-[background-color,transform] duration-150 active:scale-[.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-colors';

/** The lock and the button that close the box. Sizes are in em, like the note's. */
export function CloseRow({
  box,
  label,
  className,
}: {
  box: Box;
  label: string;
  className?: string;
}) {
  if (box.packed.length === 0) return null;
  return (
    <div className={cn('flex items-center gap-[.8em]', className)}>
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

/** Where the note was, once the box is shut and its pieces are in the cart. */
export function ReadyCard({
  box,
  texts,
  words,
  isNews,
}: {
  box: Box;
  texts: Readonly<HomepageTexts>;
  words: BoxWords;
  /** She has just shut the box: the keyboard, and what is read aloud, go on from here. */
  isNews: boolean;
}) {
  const { isAuthenticated } = useCustomerAuth();
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isNews) card.current?.focus({ preventScroll: true });
  }, [isNews]);
  const total = box.packed.reduce((sum, item) => sum + priceOf(item).amount, 0);

  return (
    <div
      ref={card}
      tabIndex={-1}
      className="motion-safe:animate-brand-fade-up flex flex-col items-center gap-2.5 text-center outline-none md:gap-4"
    >
      <h3
        dir="auto"
        className="font-display text-brand-plum text-2xl font-semibold leading-tight md:text-3xl lg:text-4xl"
      >
        {texts['showcase.ready']}
      </h3>
      <p className="text-brand-ink font-medium md:text-lg">
        {words.count(box.packed.length)} ·{' '}
        <span className="whitespace-nowrap">
          {words.price(total, box.packed[0]?.product.currency ?? 'IQD')}
        </span>
      </p>
      <p className="text-brand-success-text text-sm font-semibold leading-snug md:text-base">
        <Check
          className="me-1.5 inline h-[1.2em] w-[1.2em] align-[-.2em]"
          aria-hidden="true"
        />
        {words.allInCart}
      </p>
      <Link
        href={isAuthenticated ? '/checkout' : CHECKOUT_SIGN_IN_PATH}
        dir="auto"
        className={cn(PILL, 'min-h-12 px-6 text-base md:px-8')}
      >
        {texts['showcase.checkout']}
      </Link>
      <p className="text-brand-plum flex flex-wrap justify-center gap-x-6 text-sm font-semibold">
        {[
          { label: words.reopen, onClick: () => box.open() },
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
