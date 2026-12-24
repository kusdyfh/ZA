import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import {
  apiFetch,
  apiFetchPaginated,
  buildQueryString,
} from '@/lib/api/client';
import type { ListParams } from '@/lib/api/list-params';
import type { Order } from '@/features/orders/types';
import type { Customer, CustomerListItem } from './types';

/** Everyone who signed up, newest first; `search` matches a name, an email or a phone number. */
export function useCustomersQuery(params: ListParams = {}) {
  return useQuery({
    queryKey: ['customers', 'list', params],
    queryFn: () =>
      apiFetchPaginated<CustomerListItem>(
        `/customers${buildQueryString(params)}`,
      ),
    // Typing in the search box keeps the last rows on screen until the new ones arrive.
    placeholderData: keepPreviousData,
  });
}

export function useCustomerQuery(id: string) {
  return useQuery({
    queryKey: ['customers', id],
    queryFn: () => apiFetch<Customer>(`/customers/${id}`),
    enabled: Boolean(id),
  });
}

export function useCustomerOrdersQuery(id: string, enabled: boolean) {
  return useQuery({
    queryKey: ['customers', id, 'orders'],
    queryFn: () => apiFetch<Order[]>(`/customers/${id}/orders`),
    enabled,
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
