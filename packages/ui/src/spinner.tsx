'use client';

import { cn } from '@za/shared';
import { useUiStrings } from './ui-strings';

export function Spinner({ className }: { className?: string }) {
  const strings = useUiStrings();
  return (
    <span
      role="status"
      aria-label={strings.loading}
      className={cn(
        'inline-block h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent text-pink-500',
        className,
      )}
    />
  );
}
