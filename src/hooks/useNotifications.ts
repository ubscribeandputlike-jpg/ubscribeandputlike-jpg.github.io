import { useQuery } from '@tanstack/react-query';
import { fetchNotifications } from '../lib/api';
import type { AppNotification } from '../types';

export function notificationsQueryKey(userId: string | null | undefined) {
  return ['notifications', userId ?? 'anonymous'] as const;
}

export function useNotifications(userId: string | null | undefined) {
  return useQuery<AppNotification[], Error>({
    queryKey: notificationsQueryKey(userId),
    queryFn: () => fetchNotifications(userId as string),
    enabled: Boolean(userId),
    staleTime: 20_000,
    retry: 1,
  });
}
