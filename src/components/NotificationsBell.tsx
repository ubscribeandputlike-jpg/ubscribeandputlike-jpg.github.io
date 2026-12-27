import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  BellOff,
  CheckCheck,
  Heart,
  MessageCircle,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { AppNotification, NotificationType } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  deleteNotification,
  markAllNotificationsRead,
  markNotificationRead,
} from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import { formatRelative } from '../lib/format';
import { notificationsQueryKey, useNotifications } from '../hooks/useNotifications';
import { cn } from '../lib/utils';
import { Button } from './ui/Button';
import { EmptyState } from './ui/EmptyState';
import { Modal } from './ui/Modal';
import { Skeleton } from './ui/Skeleton';

const TYPE_ICON: Record<NotificationType, typeof Sparkles> = {
  new_wish: Sparkles,
  comment: MessageCircle,
  reaction: Heart,
  status: RefreshCw,
};

const TYPE_TINT: Record<NotificationType, string> = {
  new_wish: 'border-violet-300/20 bg-violet-500/15 text-violet-100',
  comment: 'border-sky-300/20 bg-sky-500/15 text-sky-100',
  reaction: 'border-pink-300/20 bg-pink-500/15 text-pink-100',
  status: 'border-amber-300/20 bg-amber-500/15 text-amber-100',
};

export function NotificationsBell() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const notificationsQuery = useNotifications(user?.id);
  const notifications = notificationsQuery.data ?? [];
  const unreadCount = notifications.filter((item) => !item.read_at).length;

  const refresh = () => queryClient.invalidateQueries({ queryKey: notificationsQueryKey(user?.id) });

  const handleOpenItem = (notification: AppNotification) => {
    setOpen(false);
    if (!notification.read_at) {
      void markNotificationRead(notification.id)
        .then(refresh)
        .catch(() => {
          // некритично: уведомление просто останется непрочитанным
        });
    }
    if (notification.wish_id) {
      navigate(`/app/wish/${notification.wish_id}`);
    }
  };

  const handleMarkAll = async () => {
    if (!user || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await markAllNotificationsRead(user.id);
      await refresh();
    } catch (error) {
      showToast({ title: 'Не удалось отметить уведомления', description: getErrorMessage(error), tone: 'error' });
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async (notification: AppNotification) => {
    setDeletingId(notification.id);
    try {
      await deleteNotification(notification.id);
      await refresh();
    } catch (error) {
      showToast({ title: 'Не удалось удалить уведомление', description: getErrorMessage(error), tone: 'error' });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="glass-soft pressable relative flex size-11 items-center justify-center rounded-2xl text-white/75 transition hover:bg-white/10 hover:text-white"
        aria-label={unreadCount > 0 ? `Уведомления, непрочитанных: ${unreadCount}` : 'Уведомления'}
      >
        <Bell className="size-5" aria-hidden />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full border-2 border-[#0d0719] bg-gradient-to-br from-rose-400 to-pink-600 px-1 text-[10px] font-bold leading-[1.15rem] text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Уведомления"
        description="События вашей пары: новые желания, комментарии и реакции."
      >
        {unreadCount > 0 ? (
          <div className="mb-3 flex justify-end">
            <Button
              variant="soft"
              size="sm"
              onClick={handleMarkAll}
              loading={markingAll}
              leftIcon={<CheckCheck className="size-4" aria-hidden />}
            >
              Прочитать все
            </Button>
          </div>
        ) : null}

        {notificationsQuery.isLoading ? (
          <div className="space-y-2.5">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : notificationsQuery.isError ? (
          <EmptyState
            icon={BellOff}
            title="Не удалось загрузить уведомления"
            description={getErrorMessage(notificationsQuery.error)}
            compact
            action={
              <Button variant="secondary" onClick={() => void notificationsQuery.refetch()}>
                Повторить
              </Button>
            }
          />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={BellOff}
            title="Пока тихо"
            description="Здесь появятся события, когда партнёр добавит желание, комментарий или реакцию."
            compact
          />
        ) : (
          <ul className="space-y-2.5">
            {notifications.map((notification) => {
              const Icon = TYPE_ICON[notification.type] ?? Sparkles;
              const unread = !notification.read_at;
              return (
                <li key={notification.id}>
                  <div
                    className={cn(
                      'group flex items-start gap-3 rounded-2xl border p-3 transition',
                      unread
                        ? 'border-pink-300/18 bg-gradient-to-br from-violet-500/12 to-pink-500/8'
                        : 'border-white/7 bg-white/[0.025]',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenItem(notification)}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border',
                          TYPE_TINT[notification.type] ?? TYPE_TINT.new_wish,
                        )}
                      >
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-[13px] font-bold text-white">
                            {notification.title}
                          </span>
                          {unread ? (
                            <span className="size-1.5 shrink-0 rounded-full bg-pink-400" aria-label="Непрочитанное" />
                          ) : null}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-white/55">
                          {notification.body}
                        </span>
                        <span className="mt-1 block text-[11px] text-white/32">
                          {formatRelative(notification.created_at)}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(notification)}
                      disabled={deletingId === notification.id}
                      className="pressable flex size-9 shrink-0 items-center justify-center rounded-xl text-white/30 transition hover:bg-white/8 hover:text-rose-200 disabled:opacity-40"
                      aria-label="Удалить уведомление"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Modal>
    </>
  );
}
