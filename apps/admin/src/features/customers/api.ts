import { useMutation, useQuery } from '@tanstack/react-query';
import { apiFetch, buildQueryString } from '@/lib/api/client';
import type { Order } from '@/features/orders/types';
import type { Customer } from './types';

export function useCustomerQuery(id: string, enabled: boolean) {
  return useQuery({
    queryKey: ['customers', id],
    queryFn: () => apiFetch<Customer>(`/customers/${id}`),
    enabled,
  });
}

export function useCustomerOrdersQuery(id: string, enabled: boolean) {
  return useQuery({
    queryKey: ['customers', id, 'orders'],
    queryFn: () => apiFetch<Order[]>(`/customers/${id}/orders`),
    enabled,
  });
}

/** Exact matches by email, phone number or customer id. */
export function useCustomerSearchQuery(search: string) {
  return useQuery({
    queryKey: ['customers', 'search', search],
    queryFn: () =>
      apiFetch<Customer[]>(`/customers${buildQueryString({ search })}`),
    enabled: search.length >= 3,
  });
}

export interface PasswordResetLink {
  /** The link's secret, shown once. */
  token: string;
  expiresAt: string;
  /** The account's own number: the only one the link may go to. */
  phone: string;
}

export function useCreatePasswordResetLinkMutation(customerId: string) {
  return useMutation({
    mutationFn: () =>
      apiFetch<PasswordResetLink>(
        `/customers/${customerId}/password-reset-link`,
        { method: 'POST' },
      ),
  });
}
