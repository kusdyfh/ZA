'use client';

import { createContext, useContext, type ReactNode } from 'react';

/**
 * The words the shared components say on their own (screen-reader labels,
 * pagination, default empty and error states). English by default, so an
 * app that never sets a provider (the storefront) is unchanged; the admin
 * passes its Arabic set through <UiStringsProvider>.
 */
export interface UiStrings {
  loading: string;
  close: string;
  closeDialog: string;
  dismissNotification: string;
  breadcrumb: string;
  rowsPerPage: string;
  previousPage: string;
  nextPage: string;
  pageOf: (page: number, total: number) => string;
  nothingHereYet: string;
  errorTitle: string;
  errorDescription: string;
  accessDeniedTitle: string;
  accessDeniedDescription: string;
  quantity: string;
  decreaseQuantity: string;
  increaseQuantity: string;
  switchToLightMode: string;
  switchToDarkMode: string;
}

export const ENGLISH_UI_STRINGS: UiStrings = {
  loading: 'Loading',
  close: 'Close',
  closeDialog: 'Close dialog',
  dismissNotification: 'Dismiss notification',
  breadcrumb: 'Breadcrumb',
  rowsPerPage: 'Rows per page',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  pageOf: (page, total) => `Page ${page} of ${total}`,
  nothingHereYet: 'Nothing here yet',
  errorTitle: 'Something went wrong',
  errorDescription: 'Try again, or come back later.',
  accessDeniedTitle: 'Access denied',
  accessDeniedDescription:
    "You don't have permission to view this — ask an admin to grant you access.",
  quantity: 'Quantity',
  decreaseQuantity: 'Decrease quantity',
  increaseQuantity: 'Increase quantity',
  switchToLightMode: 'Switch to light mode',
  switchToDarkMode: 'Switch to dark mode',
};

const UiStringsContext = createContext<UiStrings>(ENGLISH_UI_STRINGS);

export function UiStringsProvider({
  strings,
  children,
}: {
  strings: UiStrings;
  children: ReactNode;
}) {
  return (
    <UiStringsContext.Provider value={strings}>
      {children}
    </UiStringsContext.Provider>
  );
}

export function useUiStrings(): UiStrings {
  return useContext(UiStringsContext);
}
