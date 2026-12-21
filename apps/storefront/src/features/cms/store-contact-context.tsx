'use client';

import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import type { StoreContact } from '@za/shared';
import { NO_STORE_CONTACT } from './store-contact';

const StoreContactContext =
  createContext<Readonly<StoreContact>>(NO_STORE_CONTACT);

/** Hands the contacts the root layout read on the server to every page below it. */
export function StoreContactProvider({
  contact,
  children,
}: {
  contact: Readonly<StoreContact>;
  children: ReactNode;
}) {
  return (
    <StoreContactContext.Provider value={contact}>
      {children}
    </StoreContactContext.Provider>
  );
}

/** How customers reach the store; an empty field means "don't show it". */
export function useStoreContact(): Readonly<StoreContact> {
  return useContext(StoreContactContext);
}
