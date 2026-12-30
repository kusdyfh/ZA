import { useSyncExternalStore } from 'react';
import { cleanGreetingCardMessage } from '@za/shared';

const STORAGE_KEY = 'za-greeting-card';
const listeners = new Set<() => void>();
/** The words as last read or written: where storage is refused, they last as long as the page. */
let own: string | null = null;

function read(): string {
  if (own === null) {
    try {
      own = cleanGreetingCardMessage(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      own = '';
    }
  }
  return own;
}

export function saveGreetingCardMessage(text: string): void {
  own = cleanGreetingCardMessage(text);
  try {
    if (own) window.localStorage.setItem(STORAGE_KEY, own);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Kept for this page only.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    own = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

/**
 * What she wrote for the greeting card in her box; empty while it says what
 * the store wrote. It is kept in her browser, with the cart, until it goes
 * along with an order or she signs out.
 */
export function useGreetingCardMessage(): [string, (text: string) => void] {
  const message = useSyncExternalStore(subscribe, read, () => '');
  return [message, saveGreetingCardMessage];
}
