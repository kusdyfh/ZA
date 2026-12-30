'use client';

import { useState } from 'react';
import { useHomepageTexts } from '@/features/cms/homepage-texts';
import { useGreetingCardMessage } from '@/lib/cart/greeting-card-message';
import { CardDialog } from './card-dialog';
import { StoreCard } from './store-card';
import { cardWords } from './words';

const LINK =
  'text-brand-plum focus-visible:outline-brand-plum py-1 text-sm font-semibold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 dark:text-neutral-100';

/**
 * At checkout: what she wrote for the card in her box, to look over or to
 * take back. Nothing, when the card says what the store wrote.
 */
export function CardSummary() {
  const [ownMessage, saveOwnMessage] = useGreetingCardMessage();
  // It stays while it is open, also once she has gone back to the store's words.
  const [isOpen, setOpen] = useState(false);
  return ownMessage || isOpen ? (
    <OwnCard
      ownMessage={ownMessage}
      onSave={saveOwnMessage}
      isOpen={isOpen}
      setOpen={setOpen}
    />
  ) : null;
}

function OwnCard({
  ownMessage,
  onSave,
  isOpen,
  setOpen,
}: {
  ownMessage: string;
  onSave: (text: string) => void;
  isOpen: boolean;
  setOpen: (isOpen: boolean) => void;
}) {
  const texts = useHomepageTexts();
  const words = cardWords(false);

  return (
    <div className="border-brand-petal-100 flex items-center gap-4 border-t pt-3 dark:border-neutral-800">
      <div className="w-16 shrink-0">
        <StoreCard texts={texts} ownMessage={ownMessage} />
      </div>
      <div className="min-w-0 grow">
        <p className="text-brand-ink text-sm dark:text-neutral-300">
          {words.says}
        </p>
        <p
          dir="auto"
          className="text-brand-ink whitespace-pre-line break-words font-semibold dark:text-neutral-50"
        >
          {ownMessage || texts['greetingCard.message']}
        </p>
        <div className="flex flex-wrap gap-x-4">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
            className={LINK}
          >
            {words.change}
          </button>
          {ownMessage && (
            <button type="button" onClick={() => onSave('')} className={LINK}>
              {words.backToStore}
            </button>
          )}
        </div>
      </div>
      {isOpen && (
        <CardDialog
          texts={texts}
          words={words}
          isArabic={false}
          ownMessage={ownMessage}
          onSave={onSave}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
