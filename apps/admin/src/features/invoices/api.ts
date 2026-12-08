import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';
import type { InvoiceSettings, InvoiceSettingsResponse } from './types';

const KEY = ['invoice-settings'];

export function useInvoiceSettingsQuery() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => apiFetch<InvoiceSettingsResponse>('/invoice-settings'),
  });
}

export function useUpdateInvoiceSettingsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (settings: InvoiceSettings) =>
      apiFetch<InvoiceSettingsResponse>('/invoice-settings', {
        method: 'PUT',
        body: settings,
      }),
    onSuccess: (saved) => queryClient.setQueryData(KEY, saved),
  });
}
