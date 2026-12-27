'use client';

import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Heading, useToast } from '@za/ui';
import { isArabicText, nameIn, type DollSettings } from '@za/shared';
import { boxWords } from '@/features/box/words';
import { useAddCartItemMutation } from '@/features/cart/api';
import { useCartDrawer } from '@/lib/cart/cart-drawer-context';
import { useCartToken } from '@/lib/cart/use-cart-token';
import { useDolls, useHasScrubInCart } from './api';
import { Cabinet } from './cabinet';
import { LargeDoll } from './doll-picture';
import { priceOf, shownInCabinet, type ShownDoll } from './dolls';
import { Slip } from './slip';

/**
 * The store's dolls in a small medicine cabinet. A doll the visitor picks
 * comes out of it and stands in front, beside a prescription written for
 * her that puts her in the cart. Its words, and whether it is shown at all,
 * are set on the admin's Dolls page; with no doll, there is no section.
 */
export function DollCabinetSection() {
  const store = useDolls();
  return store?.settings.cabinetEnabled ? <DollCabinet {...store} /> : null;
}

/** The same cabinet as a page of its own, where a scrub's page sends for its doll. */
export function DollCabinetPage({ dollId }: { dollId?: string }) {
  const store = useDolls();
  return store && <DollCabinet {...store} firstId={dollId} headingAs="h1" />;
}

function DollCabinet({
  dolls: all,
  settings,
  firstId = null,
  headingAs = 'h2',
}: {
  dolls: ShownDoll[];
  settings: DollSettings;
  /** The doll who is out in front to begin with. */
  firstId?: string | null;
  headingAs?: 'h1' | 'h2';
}) {
  const dolls = shownInCabinet(all, firstId);
  const titleId = useId();
  const { texts } = settings;
  const isArabic = isArabicText(texts.title);
  const words = boxWords(isArabic);

  const [chosenId, setChosenId] = useState(firstId);
  const chosen =
    dolls.find((doll) => doll.id === chosenId) ??
    dolls.find((doll) => doll.inStock) ??
    dolls[0]!;
  /** Where the doll who was just picked stood. */
  const [start, setStart] = useState<DOMRect | null>(null);

  const hasScrub = useHasScrubInCart();
  const cartToken = useCartToken();
  const addToCart = useAddCartItemMutation(cartToken);
  const { open } = useCartDrawer();
  const { showToast } = useToast();
  function add() {
    addToCart.mutate(
      { variantId: chosen.id, quantity: 1 },
      {
        onSuccess: () => {
          showToast({ tone: 'success', title: words.inCart });
          open();
        },
        onError: () => showToast({ tone: 'danger', title: words.notAdded }),
      },
    );
  }

  return (
    <section
      aria-labelledby={titleId}
      dir={isArabic ? 'rtl' : 'ltr'}
      lang={isArabic ? 'ar' : undefined}
      className="py-section-y relative overflow-hidden supports-[overflow:clip]:overflow-clip"
    >
      <div className="mb-8 px-4 text-center">
        {texts.eyebrow && (
          <p dir="auto" className="font-script text-brand-berry text-2xl">
            {texts.eyebrow}
          </p>
        )}
        <Heading
          id={titleId}
          level={2}
          as={headingAs}
          dir="auto"
          className="text-brand-ink dark:text-brand-ink"
        >
          {texts.title}
        </Heading>
      </div>

      {/* Its left and right are the cabinet's own in both languages: the door opens to the right. */}
      <div
        dir="ltr"
        className="mx-auto grid max-w-[69rem] grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] items-end gap-y-8 px-3.5 md:grid-cols-[minmax(0,46fr)_minmax(0,24fr)_minmax(0,30fr)] md:px-6 lg:grid-cols-[minmax(0,51fr)_minmax(0,25fr)_minmax(0,24fr)]"
      >
        <div
          dir={isArabic ? 'rtl' : 'ltr'}
          className="col-span-2 md:col-span-1"
        >
          <Cabinet
            dolls={dolls}
            chosenId={chosen.id}
            settings={settings}
            labelledBy={titleId}
            onChoose={(doll, from) => {
              setChosenId(doll.id);
              setStart(from?.getBoundingClientRect() ?? null);
            }}
          />
        </div>
        <Front
          key={chosen.id}
          doll={chosen}
          name={nameIn(chosen.name, isArabic)}
          start={start}
        />
        <div
          dir={isArabic ? 'rtl' : 'ltr'}
          // Under the cabinet on a phone, with the doll to its right; beyond her on a wider screen.
          className="relative z-20 col-start-1 row-start-2 md:col-start-auto md:row-start-auto md:mt-[30%] md:self-start"
        >
          <Slip
            doll={chosen}
            settings={settings}
            price={(amount) => priceOf(amount, chosen.currency, isArabic)}
            hasScrub={hasScrub}
            isAdding={addToCart.isPending}
            onAdd={add}
          />
        </div>
      </div>
    </section>
  );
}

/** The doll in front of the cabinet. Picked by hand, she comes from her place on the shelf. */
function Front({
  doll,
  name,
  start,
}: {
  doll: ShownDoll;
  name: string;
  start: DOMRect | null;
}) {
  const figure = useRef<HTMLDivElement>(null);
  // She sets off once, as she appears: each doll is an element of her own.
  const [from] = useState(start);
  useLayoutEffect(() => {
    const element = figure.current;
    if (!from || !element || typeof element.animate !== 'function') return;
    const end = element.getBoundingClientRect();
    const isStill = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const flight = element.animate(
      isStill
        ? { opacity: [0, 1] }
        : {
            transform: [
              `translate(${from.left - end.left}px, ${from.top - end.top}px) scale(${from.width / end.width})`,
              'none',
            ],
          },
      {
        duration: isStill ? 200 : 520,
        easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
      },
    );
    return () => flight.cancel();
  }, [from]);

  return (
    <div
      ref={figure}
      className="pointer-events-none relative z-10 -ml-[16%] origin-top-left md:-mx-[9%]"
    >
      <LargeDoll photos={doll.photos} alt={name} />
    </div>
  );
}
