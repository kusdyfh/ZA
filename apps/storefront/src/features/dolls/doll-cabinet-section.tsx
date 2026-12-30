'use client';

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { Heading, useToast } from '@za/ui';
import { cn, isArabicText, nameIn, type DollSettings } from '@za/shared';
import { boxWords } from '@/features/box/words';
import { useAddCartItemMutation } from '@/features/cart/api';
import { useCartDrawer } from '@/lib/cart/cart-drawer-context';
import { useCartToken } from '@/lib/cart/use-cart-token';
import { useDolls, useHasScrubInCart } from './api';
import { Cabinet } from './cabinet';
import { LargeDoll } from './doll-picture';
import { priceOf, shownInCabinet, type ShownDoll } from './dolls';
import { useDoors } from './doors';
import { Slip } from './slip';

/**
 * The store's dolls in a small medicine cabinet, locked until the visitor
 * reaches it. None comes out by herself: the one she picks stands in front,
 * beside a prescription written for her that puts her in the cart. Its words, and whether it is shown at all,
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
  /** The doll she already picked, on a scrub's page: she comes out as soon as the doors are open. */
  firstId?: string | null;
  headingAs?: 'h1' | 'h2';
}) {
  const dolls = shownInCabinet(all, firstId);
  const titleId = useId();
  const { texts } = settings;
  const isArabic = isArabicText(texts.title);
  const words = boxWords(isArabic);

  const [chosenId, setChosenId] = useState(firstId);
  const chosen = dolls.find((doll) => doll.id === chosenId) ?? null;
  const [isByHand, setByHand] = useState(true);
  const doors = useDoors();
  const section = useRef<HTMLElement>(null);

  const hasScrub = useHasScrubInCart();
  const cartToken = useCartToken();
  const addToCart = useAddCartItemMutation(cartToken);
  const { open } = useCartDrawer();
  const { showToast } = useToast();
  function add() {
    if (!chosen) return;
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
      ref={section}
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

      {/* Its left and right are the cabinet's own in both languages. */}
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
            chosenId={chosen?.id ?? null}
            doors={doors}
            settings={settings}
            labelledBy={titleId}
            onChoose={(doll, isByHand) => {
              setChosenId(doll.id);
              setByHand(isByHand);
              if (!doors.isOpen) doors.hurry();
            }}
          />
        </div>
        {chosen && doors.isOpen ? (
          <Front
            key={chosen.id}
            doll={chosen}
            name={nameIn(chosen.name, isArabic)}
            section={isByHand ? section : null}
          />
        ) : (
          <EmptyPlace
            hint={chosen ? '' : texts.pick}
            isShown={doors.isOpen}
            isArabic={isArabic}
          />
        )}
        <div
          dir={isArabic ? 'rtl' : 'ltr'}
          // Under the cabinet on a phone, with the doll to its right; beyond her on a wider screen.
          className="relative z-20 col-start-1 row-start-2 self-start md:col-start-auto md:row-start-auto md:mt-[30%]"
        >
          <Slip
            doll={chosen}
            settings={settings}
            price={(amount, currency) => priceOf(amount, currency, isArabic)}
            hasScrub={hasScrub}
            isAdding={addToCart.isPending}
            onAdd={add}
          />
        </div>
      </div>
    </section>
  );
}

/**
 * Where a doll will stand, as large as she is so that nothing moves when she
 * comes. Until then it says how to call one.
 */
function EmptyPlace({
  hint,
  isShown,
  isArabic,
}: {
  hint: string;
  isShown: boolean;
  isArabic: boolean;
}) {
  return (
    <div className="relative -ml-[16%] md:-mx-[9%]">
      <div className="aspect-[640/840]" />
      {hint && (
        <p
          dir={isArabic ? 'rtl' : 'ltr'}
          className={cn(
            'text-brand-berry absolute inset-x-[14%] top-[6%] flex flex-col items-center gap-2 text-balance text-center text-[17px] font-bold leading-snug transition-opacity duration-500 md:left-[46%] md:right-[-4%] md:top-[34%] lg:text-xl lg:leading-snug',
            !isShown && 'opacity-0',
          )}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 60 60"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-12 md:-rotate-90 lg:w-14"
          >
            <path d="M44 54C46 36 38 22 18 12M31 7 16 11l5 15" />
          </svg>
          {hint}
        </p>
      )}
    </div>
  );
}

/** The doll in front of the cabinet. Picked by hand, she comes from her place on the shelf. */
function Front({
  doll,
  name,
  section,
}: {
  doll: ShownDoll;
  name: string;
  /** Where her shelf is; null for one who doesn't travel. */
  section: RefObject<HTMLElement | null> | null;
}) {
  const figure = useRef<HTMLDivElement>(null);
  // She sets off once, as she appears: each doll is an element of her own.
  const [shelves] = useState(section);
  const { id } = doll;
  useLayoutEffect(() => {
    const element = figure.current;
    const from = shelves?.current
      ?.querySelector(`[data-doll="${id}"] img`)
      ?.getBoundingClientRect();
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
  }, [shelves, id]);

  return (
    <div
      ref={figure}
      className="pointer-events-none relative z-10 -ml-[16%] origin-top-left md:-mx-[9%]"
    >
      <LargeDoll photos={doll.photos} alt={name} />
    </div>
  );
}
