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
  new_wish: 'border-violet-300/25 bg-violet-500/[0.18] text-violet-100',
  comment: 'border-sky-300/25 bg-sky-500/[0.16] text-sky-100',
  reaction: 'border-pink-300/25 bg-pink-500/[0.16] text-pink-100',
  status: 'border-amber-300/25 bg-amber-500/[0.14] text-amber-100',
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
        className="glass-soft pressable relative flex size-11 items-center justify-center rounded-[1.05rem] text-white/75 transition hover:border-white/15 hover:bg-white/[0.09] hover:text-white"
        aria-label={unreadCount > 0 ? `Уведомления, непрочитанных: ${unreadCount}` : 'Уведомления'}
      >
        <Bell className="size-5" aria-hidden />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full border-2 border-[#0d0719] bg-gradient-to-br from-rose-400 to-pink-600 px-1 text-[10px] font-bold leading-[1.15rem] text-white shadow-[0_6px_14px_-4px_rgba(244,63,142,0.9)]">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        eyebrow="События пары"
        title="Уведомления"
        description="Новые желания, комментарии и реакции — всё самое важное."
      >
        {unreadCount > 0 ? (
          <div className="mb-3.5 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-white/50">
              <span className="size-1.5 rounded-full bg-pink-400 shadow-[0_0_8px_rgba(244,63,142,0.9)]" aria-hidden="true" />
              Непрочитанных: {unreadCount}
            </span>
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
            <Skeleton className="h-[4.75rem] w-full rounded-[1.35rem]" />
            <Skeleton className="h-[4.75rem] w-full rounded-[1.35rem]" />
            <Skeleton className="h-[4.75rem] w-full rounded-[1.35rem]" />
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
                      'group relative flex items-start gap-2 overflow-hidden rounded-[1.35rem] border p-2.5 transition',
                      unread
                        ? 'border-pink-300/20 bg-gradient-to-br from-violet-500/[0.16] to-pink-500/[0.08] shadow-[0_16px_34px_-24px_rgba(244,63,142,0.75)]'
                        : 'border-white/[0.06] bg-white/[0.025]',
                    )}
                  >
                    {unread ? (
                      <span
                        className="absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-gradient-to-b from-violet-400 to-pink-400"
                        aria-hidden="true"
                      />
                    ) : null}
                    <button
                      type="button"
                      onClick={() => handleOpenItem(notification)}
                      className="flex min-w-0 flex-1 items-start gap-3 rounded-[1rem] p-1 text-left outline-none transition hover:bg-white/[0.03] focus-visible:ring-2 focus-visible:ring-pink-400/60"
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-[0.95rem] border shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]',
                          TYPE_TINT[notification.type] ?? TYPE_TINT.new_wish,
                        )}
                      >
                        <Icon className="size-[17px]" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start gap-2">
                          <span className="line-clamp-2 text-[13px] font-bold leading-snug tracking-[-0.01em] text-white">
                            {notification.title}
                          </span>
                          {unread ? (
                            <span
                              className="mt-1.5 size-1.5 shrink-0 rounded-full bg-pink-400 shadow-[0_0_8px_rgba(244,63,142,0.9)]"
                              aria-label="Непрочитанное"
                            />
                          ) : null}
                        </span>
                        <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-white/55">
                          {notification.body}
                        </span>
                        <span className="mt-1.5 block text-[11px] leading-none text-white/35">
                          {formatRelative(notification.created_at)}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(notification)}
                      disabled={deletingId === notification.id}
                      className="pressable flex size-9 shrink-0 items-center justify-center rounded-full text-white/30 transition hover:bg-white/[0.07] hover:text-rose-200 disabled:opacity-40"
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
