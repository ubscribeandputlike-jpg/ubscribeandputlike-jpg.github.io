import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { fetchCoupleContext } from '../lib/api';
import type { CoupleContext } from '../types';

export function coupleQueryKey(userId: string | null | undefined) {
  return ['couple', userId ?? 'anonymous'] as const;
}

export function useCoupleContext() {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  return useQuery<CoupleContext | null, Error>({
    queryKey: coupleQueryKey(userId),
    queryFn: () => fetchCoupleContext(userId as string),
    enabled: Boolean(userId),
    staleTime: 20_000,
    retry: 1,
  });
}
