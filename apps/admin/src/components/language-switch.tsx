'use client';

import { useRouter } from 'next/navigation';
import { Languages } from 'lucide-react';
import { cn } from '@za/shared';
import { useLocale, useMessages } from '@/lib/i18n';
import { shellMessages } from './shell-messages';

/** Flips the dashboard between Arabic and English; the choice is kept per browser. */
export function LanguageSwitch({ className }: { className?: string }) {
  const router = useRouter();
  const { locale, setLocale } = useLocale();
  const m = useMessages(shellMessages);
  const next = locale === 'ar' ? 'en' : 'ar';

  return (
    <button
      type="button"
      onClick={() => {
        setLocale(next);
        // Re-render the server parts (the browser-tab title) in the new language.
        router.refresh();
      }}
      aria-label={m.switchLanguage}
      title={m.switchLanguage}
      lang={next}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-full border border-neutral-300 px-3 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100',
        'dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800',
        className,
      )}
    >
      <Languages className="h-4 w-4" aria-hidden="true" />
      <span>{m.otherLanguage}</span>
    </button>
  );
}
