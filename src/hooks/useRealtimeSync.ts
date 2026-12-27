import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { coupleQueryKey } from './useCouple';
import { wishesQueryKey } from './useWishes';

/**
 * Подписывается на изменения данных пары через Supabase Realtime.
 * RLS применяется и к Realtime: события чужих личных желаний и чужих пар не приходят.
 * При любом изменении инвалидируем нужные React Query кэши (с коротким debounce).
 */
export function useRealtimeSync(coupleId: string | null | undefined, userId: string | null | undefined) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!coupleId || !userId) return;

    const timers = new Map<string, number>();

    const schedule = (key: readonly unknown[]) => {
      const timerKey = JSON.stringify(key);
      const existing = timers.get(timerKey);
      if (existing) window.clearTimeout(existing);
      const timer = window.setTimeout(() => {
        timers.delete(timerKey);
        void queryClient.invalidateQueries({ queryKey: key });
      }, 180);
      timers.set(timerKey, timer);
    };

    const invalidateWishes = () => schedule(wishesQueryKey(coupleId));
    const invalidateCouple = () => schedule(coupleQueryKey(userId));
    const invalidateCategories = () => {
      invalidateCouple();
      invalidateWishes();
    };
    const invalidateMembers = () => {
      invalidateCouple();
      invalidateWishes();
    };

    const channel = supabase
      .channel(`us-two:couple:${coupleId}:${Math.random().toString(36).slice(2, 10)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'wishes', filter: `couple_id=eq.${coupleId}` },
        invalidateWishes,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'wish_photos' },
        invalidateWishes,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'wish_links' },
        invalidateWishes,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'wish_reactions' },
        invalidateWishes,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'wish_comments' },
        invalidateWishes,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'categories', filter: `couple_id=eq.${coupleId}` },
        invalidateCategories,
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'couple_members',
          filter: `couple_id=eq.${coupleId}`,
        },
        invalidateMembers,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'couples', filter: `id=eq.${coupleId}` },
        invalidateCouple,
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, invalidateCouple)
      .subscribe();

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
      void supabase.removeChannel(channel);
    };
  }, [coupleId, userId, queryClient]);
}
