import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  normalizeDollSettings,
  toDolls,
  type DollProduct,
  type DollSettings,
} from '@za/shared';
import { apiFetch } from '@/lib/api/client';

export interface DollSettingsResponse {
  /** All of them: the original texts and no discount until they are saved. */
  settings: DollSettings;
  /** Null while nothing was saved. */
  updatedAt: string | null;
}

const SETTINGS_KEY = ['dolls', 'settings'];

/** Fills in anything the API didn't send (an API older than this dashboard). */
function complete(response: {
  settings: unknown;
  updatedAt: string | null;
}): DollSettingsResponse {
  return {
    settings: normalizeDollSettings(response.settings),
    updatedAt: response.updatedAt,
  };
}

export function useDollSettingsQuery() {
  return useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: async () =>
      complete(await apiFetch<DollSettingsResponse>('/dolls/settings')),
  });
}

export function useUpdateDollSettingsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (settings: DollSettings) =>
      complete(
        await apiFetch<DollSettingsResponse>('/dolls/settings', {
          method: 'PUT',
          body: { settings },
        }),
      ),
    onSuccess: (saved) => queryClient.setQueryData(SETTINGS_KEY, saved),
  });
}

/** The dolls as the store shows them: the published products ticked for the cabinet, one doll for each color. */
export function useDollsQuery() {
  return useQuery({
    queryKey: ['dolls', 'list'],
    queryFn: async () =>
      toDolls(
        await apiFetch<DollProduct[]>(
          '/catalog/storefront/product-options?placement=DOLL_CABINET&limit=20',
        ),
      ),
  });
}
