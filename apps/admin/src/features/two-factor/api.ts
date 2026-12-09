import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';

/** GET /auth/two-factor — the signed-in staff member's own status. */
export interface TwoFactorStatus {
  enabled: boolean;
  enabledAt: string | null;
}

/** POST /auth/two-factor/setup — shown once; the secret can't be read back later. */
export interface TwoFactorSetup {
  secret: string;
  otpauthUrl: string;
  qrCodeDataUrl: string;
}

const STATUS_KEY = ['two-factor-status'];

export function useTwoFactorStatusQuery() {
  return useQuery({
    queryKey: STATUS_KEY,
    queryFn: () => apiFetch<TwoFactorStatus>('/auth/two-factor'),
  });
}

export function useStartTwoFactorSetupMutation() {
  return useMutation({
    mutationFn: () =>
      apiFetch<TwoFactorSetup>('/auth/two-factor/setup', { method: 'POST' }),
  });
}

export function useEnableTwoFactorMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) =>
      apiFetch<void>('/auth/two-factor/enable', {
        method: 'POST',
        body: { code },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: STATUS_KEY }),
  });
}

export function useDisableTwoFactorMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: { password: string; code: string }) =>
      apiFetch<void>('/auth/two-factor/disable', {
        method: 'POST',
        body: values,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: STATUS_KEY }),
  });
}

/** For staff managers: turns off another staff member's two-step verification (a lost phone). */
export function useResetStaffTwoFactorMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (adminUserId: string) =>
      apiFetch<void>(`/auth/two-factor/users/${adminUserId}`, {
        method: 'DELETE',
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
  });
}
