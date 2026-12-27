import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AppNotification, Profile } from '../types';
import { useToast } from '../context/ToastContext';
import { notificationTypeEnabled } from '../lib/constants';
import { supabase } from '../lib/supabase';
import { notificationsQueryKey } from '../hooks/useNotifications';

/**
 * Слушает Realtime-события уведомлений текущего пользователя:
 * - обновляет список уведомлений;
 * - показывает in-app тост;
 * - при разрешении браузера показывает системное уведомление (пока приложение открыто).
 */
export function NotificationsBridge({ userId, profile }: { userId: string; profile: Profile }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const profileRef = useRef(profile);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    let refreshTimer: number | undefined;

    const channel = supabase
      .channel(`us-two:notifications:${userId}:${Math.random().toString(36).slice(2, 10)}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (refreshTimer) window.clearTimeout(refreshTimer);
          refreshTimer = window.setTimeout(() => {
            void queryClient.invalidateQueries({ queryKey: notificationsQueryKey(userId) });
          }, 120);

          if (payload.eventType !== 'INSERT') return;
          const notification = payload.new as Partial<AppNotification> | null;
          if (!notification?.id || notification.user_id !== userId) return;

          const title = notification.title ?? 'Новое событие';
          const body = notification.body ?? '';
          showToast({ title, description: body, tone: 'info' });

          const currentProfile = profileRef.current;
          if (
            typeof Notification !== 'undefined' &&
            Notification.permission === 'granted' &&
            notification.type &&
            notificationTypeEnabled(currentProfile, notification.type)
          ) {
            try {
              const systemNotification = new Notification(title, {
                body,
                icon: '/icons/icon-192.png',
                badge: '/icons/icon-192.png',
                tag: `us-two-${notification.id}`,
              });
              systemNotification.onclick = () => {
                window.focus();
                systemNotification.close();
              };
            } catch {
              // Некоторые браузеры запрещают конструктор Notification (например, iOS Safari вне PWA).
            }
          }
        },
      )
      .subscribe();

    return () => {
      if (refreshTimer) window.clearTimeout(refreshTimer);
      void supabase.removeChannel(channel);
    };
  }, [userId, queryClient, showToast]);

  return null;
}
