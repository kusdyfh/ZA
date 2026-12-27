import { useQuery } from '@tanstack/react-query';
import { apiFetchPaginated, buildQueryString } from '@/lib/api/client';
import type { ListParams } from '@/lib/api/list-params';

export interface Color {
  id: string;
  name: string;
  hexCode: string;
}

export function colorsQueryOptions(params: ListParams = {}) {
  return {
    queryKey: ['colors', params] as const,
    queryFn: () =>
      apiFetchPaginated<Color>(`/catalog/colors${buildQueryString(params)}`, {
        auth: false,
      }),
  };
}

export function useColorsQuery(params: ListParams = {}) {
  return useQuery(colorsQueryOptions(params));
}
