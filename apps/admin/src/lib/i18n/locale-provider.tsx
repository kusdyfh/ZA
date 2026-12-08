'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { z } from 'zod';
import { ENGLISH_UI_STRINGS, UiStringsProvider } from '@za/ui';
import { describeApiError } from './api-errors';
import { LOCALE_COOKIE, directionOf, type Locale } from './config';
import type { MessageSet } from './define-messages';
import { createFormatters, type Formatters } from './format';
import { ARABIC_UI_STRINGS } from './ui-strings';
import { arabicZodErrorMap } from './zod-arabic';

function applyZodLanguage(locale: Locale) {
  z.setErrorMap(locale === 'ar' ? arabicZodErrorMap : z.defaultErrorMap);
}

interface LocaleContextValue {
  locale: Locale;
  dir: 'rtl' | 'ltr';
  setLocale: (locale: Locale) => void;
  format: Formatters;
}

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

/**
 * English when no provider is mounted — what component tests render, so
 * they keep reading the English copy they were written against.
 */
const LocaleContext = createContext<LocaleContextValue>({
  locale: 'en',
  dir: 'ltr',
  setLocale: () => undefined,
  format: createFormatters('en'),
});

export function LocaleProvider({
  initialLocale,
  children,
}: {
  /** Read from the cookie by the root layout, so the first paint is already right. */
  initialLocale: Locale;
  children: ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    // Form validation reads zod's global error map; set it before any form mounts.
    applyZodLanguage(initialLocale);
    return initialLocale;
  });

  const setLocale = useCallback((next: Locale) => {
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${ONE_YEAR_IN_SECONDS}; samesite=lax`;
    document.documentElement.lang = next;
    document.documentElement.dir = directionOf(next);
    applyZodLanguage(next);
    setLocaleState(next);
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      dir: directionOf(locale),
      setLocale,
      format: createFormatters(locale),
    }),
    [locale, setLocale],
  );

  return (
    <LocaleContext.Provider value={value}>
      <UiStringsProvider
        strings={locale === 'ar' ? ARABIC_UI_STRINGS : ENGLISH_UI_STRINGS}
      >
        {children}
      </UiStringsProvider>
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}

/** The copy for the current language from a feature's `defineMessages(en, ar)` set. */
export function useMessages<T>(messages: MessageSet<T>): T {
  return messages[useContext(LocaleContext).locale];
}

/** Dates, numbers and money in the current language. */
export function useFormat(): Formatters {
  return useContext(LocaleContext).format;
}

/** `(error) => message`: a failed request explained in the current language. */
export function useApiErrorMessage(): (error: unknown) => string {
  const { locale } = useContext(LocaleContext);
  return useCallback(
    (error: unknown) => describeApiError(error, locale),
    [locale],
  );
}
