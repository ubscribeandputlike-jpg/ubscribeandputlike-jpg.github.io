import { useQuery } from '@tanstack/react-query';
import { fetchWishes } from '../lib/api';
import type { Wish } from '../types';

export function wishesQueryKey(coupleId: string | null | undefined) {
  return ['wishes', coupleId ?? 'none'] as const;
}

export function useWishes(coupleId: string | null | undefined) {
  return useQuery<Wish[], Error>({
    queryKey: wishesQueryKey(coupleId),
    queryFn: () => fetchWishes(coupleId as string),
    enabled: Boolean(coupleId),
    staleTime: 15_000,
    retry: 1,
  });
}
