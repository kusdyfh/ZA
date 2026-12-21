import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { normalizeStoreContact, type StoreContact } from '@za/shared';
import { apiFetch } from '@/lib/api/client';

export interface StoreContactResponse {
  /** The contacts: the defaults until they are first saved. */
  contact: StoreContact;
  /** Null while the defaults are in use (never saved). */
  updatedAt: string | null;
}

const KEY = ['store-contact'];

/** Fills in anything the API didn't send (an API older than this dashboard). */
function complete(response: {
  contact: unknown;
  updatedAt: string | null;
}): StoreContactResponse {
  return {
    contact: normalizeStoreContact(response.contact),
    updatedAt: response.updatedAt,
  };
}

export function useStoreContactQuery() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () =>
      complete(await apiFetch<StoreContactResponse>('/cms/store-contact')),
  });
}

export function useUpdateStoreContactMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (contact: StoreContact) =>
      complete(
        await apiFetch<StoreContactResponse>('/cms/store-contact', {
          method: 'PUT',
          body: { contact },
        }),
      ),
    onSuccess: (saved) => queryClient.setQueryData(KEY, saved),
  });
}
