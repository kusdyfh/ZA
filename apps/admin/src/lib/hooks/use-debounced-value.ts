import { useEffect, useState } from 'react';

/** `value`, once it has stopped changing for `delayMs` — so a search box asks the API once per pause, not once per key. */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return settled;
}
