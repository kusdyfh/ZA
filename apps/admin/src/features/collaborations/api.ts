import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { CollaborationRequest, CollaborationStatus } from '@za/shared';
import {
  apiFetch,
  apiFetchPaginated,
  buildQueryString,
} from '@/lib/api/client';
import type { ListParams } from '@/lib/api/list-params';

/** Someone with an audience who left their email on the store. */
export interface Collaboration extends CollaborationRequest {
  id: string;
  status: CollaborationStatus;
  /** Staff's own words about it, or empty. */
  note: string;
  /** When it was last sent. */
  requestedAt: string;
}

export type CollaborationCounts = Record<CollaborationStatus, number>;

const KEY = ['collaborations'];

/** `search` matches part of a username or an email; `sort` is `followers:desc`, or the newest come first. */
export function useCollaborationsQuery(params: ListParams = {}) {
  return useQuery({
    queryKey: [...KEY, 'list', params],
    queryFn: () =>
      apiFetchPaginated<Collaboration>(
        `/cms/collaborations${buildQueryString(params)}`,
      ),
    placeholderData: keepPreviousData,
  });
}

/**
 * How many requests there are of each status. Read again on coming back to
 * the dashboard: it is how staff learn that someone new has written.
 */
export function useCollaborationCountsQuery() {
  return useQuery({
    queryKey: [...KEY, 'counts'],
    queryFn: () => apiFetch<CollaborationCounts>('/cms/collaborations/counts'),
    refetchOnWindowFocus: true,
  });
}

/** Done once the list and the counts show it, even when it failed: the request may be gone. */
function useRefreshCollaborations() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: KEY });
}

export function useUpdateCollaborationMutation() {
  const refresh = useRefreshCollaborations();
  return useMutation({
    mutationFn: ({
      id,
      ...changes
    }: {
      id: string;
      status?: CollaborationStatus;
      note?: string;
    }) =>
      apiFetch<Collaboration>(`/cms/collaborations/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: changes,
      }),
    onSettled: refresh,
  });
}

export function useDeleteCollaborationMutation() {
  const refresh = useRefreshCollaborations();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<void>(`/cms/collaborations/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
    onSettled: refresh,
  });
}
