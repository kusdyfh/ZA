import { useToast } from '@za/ui';
import { useMessages } from '@/lib/i18n';
import { collaborationMessages } from './messages';

/** Copies a text to the clipboard and says so. */
export function useCopy() {
  const m = useMessages(collaborationMessages);
  const { showToast } = useToast();
  return async (text: string, copied: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast({ tone: 'success', title: copied });
    } catch {
      showToast({ tone: 'danger', title: m.couldNotCopy });
    }
  };
}
