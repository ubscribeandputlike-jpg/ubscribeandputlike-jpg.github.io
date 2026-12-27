import { useMemo, useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CalendarDays,
  Check,
  ExternalLink,
  Inbox,
  Link2,
  Lock,
  MessageCircle,
  Pencil,
  RefreshCw,
  Send,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { WishComment, WishStatus } from '../types';
import { REACTION_EMOJIS, STATUS_META, STATUS_OPTIONS } from '../lib/constants';
import { useToast } from '../context/ToastContext';
import { useAppData } from '../hooks/useAppData';
import { wishesQueryKey } from '../hooks/useWishes';
import {
  addComment,
  deleteComment,
  deleteWish,
  toggleReaction,
  updateWishStatus,
  updateWishVisibility,
} from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import { formatDate, formatDateTime, formatRelative } from '../lib/format';
import { cn, hostnameOf, pluralize } from '../lib/utils';
import { PhotoGallery } from '../components/PhotoGallery';
import { WishFormModal } from '../components/WishFormModal';
import { Avatar } from '../components/ui/Avatar';
import { PriorityBadge, StatusBadge, VisibilityBadge } from '../components/ui/Badges';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { Spinner } from '../components/ui/Spinner';

function DetailSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Загружаем желание">
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-56 w-full rounded-[1.75rem]" />
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-36 w-full rounded-[1.75rem]" />
    </div>
  );
}

export function WishDetailPage() {
  const { wishId } = useParams<{ wishId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { user, couple, categories, wishes, wishesQuery, partner } = useAppData();

  const wish = wishes.find((item) => item.id === wishId) ?? null;
  const isAuthor = Boolean(wish && user && wish.author_id === user.id);
  const canChangeStatus = Boolean(wish && (isAuthor || wish.visibility === 'shared'));

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [statusPending, setStatusPending] = useState<WishStatus | null>(null);
  const [reactionPending, setReactionPending] = useState<string | null>(null);
  const [commentBody, setCommentBody] = useState('');
  const [commentSending, setCommentSending] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [deleteCommentTarget, setDeleteCommentTarget] = useState<WishComment | null>(null);
  const [deletingComment, setDeletingComment] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [sharing, setSharing] = useState(false);

  const reactionGroups = useMemo(
    () =>
      REACTION_EMOJIS.map((emoji) => {
        const items = wish?.reactions.filter((reaction) => reaction.emoji === emoji) ?? [];
        return {
          emoji,
          count: items.length,
          mine: Boolean(user && items.some((reaction) => reaction.user_id === user.id)),
        };
      }),
    [wish, user],
  );

  const refreshWishes = () =>
    couple ? queryClient.invalidateQueries({ queryKey: wishesQueryKey(couple.id) }) : Promise.resolve();

  const goBack = () => {
    if (location.key !== 'default') navigate(-1);
    else navigate('/app/wishes');
  };

  if (wishesQuery.isLoading && !wish) {
    return (
      <div>
        <PageHeader title="Желание" onBack={goBack} />
        <DetailSkeleton />
      </div>
    );
  }

  if (!wish) {
    if (wishesQuery.isError) {
      return (
        <div>
          <PageHeader title="Желание" onBack={goBack} />
          <div className="glass-soft rounded-[1.75rem] p-5 text-center">
            <span className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl border border-amber-300/20 bg-amber-500/12 text-amber-200">
              <AlertTriangle className="size-5" aria-hidden />
            </span>
            <p className="text-sm font-semibold text-white">Не удалось загрузить желание</p>
            <p className="mt-1.5 text-xs leading-relaxed text-white/50">
              {getErrorMessage(wishesQuery.error)}
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={() => void wishesQuery.refetch()}
              leftIcon={<RefreshCw className="size-4" aria-hidden />}
            >
              Повторить
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div>
        <PageHeader title="Желание" onBack={goBack} />
        <EmptyState
          icon={Inbox}
          title="Желание недоступно"
          description="Возможно, его удалили или это личное желание партнёра: такие желания видит только автор. Общие желания пары всегда доступны обоим."
          action={
            <Button fullWidth onClick={() => navigate('/app/wishes', { replace: true })}>
              К желаниям
            </Button>
          }
        />
      </div>
    );
  }

  const statusHint = STATUS_OPTIONS.find((option) => option.value === wish.status)?.hint ?? '';

  const handleStatus = async (status: WishStatus) => {
    if (!wish || statusPending || wish.status === status || !canChangeStatus) return;
    setStatusPending(status);
    try {
      await updateWishStatus(wish.id, status);
      await refreshWishes();
      showToast({
        title: status === 'done' ? 'Мечта исполнилась! 🎉' : `Статус: ${STATUS_META[status].label}`,
        description:
          status === 'done'
            ? 'Желание появится в разделе «Исполнено».'
            : statusHintFor(status),
        tone: 'success',
      });
    } catch (error) {
      showToast({
        title: 'Не удалось изменить статус',
        description: getErrorMessage(error),
        tone: 'error',
      });
    } finally {
      setStatusPending(null);
    }
  };

  const handleReaction = async (emoji: string) => {
    if (!wish || !user || reactionPending) return;
    const active = wish.reactions.some(
      (reaction) => reaction.user_id === user.id && reaction.emoji === emoji,
    );
    setReactionPending(emoji);
    try {
      await toggleReaction(wish.id, user.id, emoji, active);
      await refreshWishes();
    } catch (error) {
      showToast({
        title: 'Не удалось поставить реакцию',
        description: getErrorMessage(error),
        tone: 'error',
      });
    } finally {
      setReactionPending(null);
    }
  };

  const handleAddComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!wish || !user || commentSending) return;
    const text = commentBody.trim();
    if (!text) return;
    if (text.length > 2000) {
      setCommentError('Комментарий — не длиннее 2000 символов.');
      return;
    }
    setCommentSending(true);
    setCommentError(null);
    try {
      await addComment(wish.id, user.id, text);
      setCommentBody('');
      await refreshWishes();
    } catch (error) {
      setCommentError(getErrorMessage(error));
    } finally {
      setCommentSending(false);
    }
  };

  const handleDeleteComment = async () => {
    if (!deleteCommentTarget || deletingComment) return;
    setDeletingComment(true);
    try {
      await deleteComment(deleteCommentTarget.id);
      await refreshWishes();
      setDeleteCommentTarget(null);
      showToast({ title: 'Комментарий удалён', tone: 'success' });
    } catch (error) {
      showToast({
        title: 'Не удалось удалить комментарий',
        description: getErrorMessage(error),
        tone: 'error',
      });
    } finally {
      setDeletingComment(false);
    }
  };

  const handleDeleteWish = async () => {
    if (!wish || deleting) return;
    setDeleting(true);
    try {
      await deleteWish(wish.id);
      setDeleteOpen(false);
      navigate('/app/wishes', { replace: true });
      void refreshWishes();
      showToast({
        title: 'Желание удалено',
        description: 'Фото и комментарии к нему тоже удалены.',
        tone: 'success',
      });
    } catch (error) {
      showToast({
        title: 'Не удалось удалить желание',
        description: getErrorMessage(error),
        tone: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleShare = async () => {
    if (!wish || sharing) return;
    setSharing(true);
    try {
      await updateWishVisibility(wish.id, 'shared');
      await refreshWishes();
      setShareOpen(false);
      showToast({
        title: 'Желание открыто партнёру',
        description: partner?.profile
          ? `${partner.profile.display_name} теперь видит его и может комментировать.`
          : 'Партнёр увидит его, как только присоединится к паре.',
        tone: 'success',
      });
    } catch (error) {
      showToast({
        title: 'Не удалось открыть желание',
        description: getErrorMessage(error),
        tone: 'error',
      });
    } finally {
      setSharing(false);
    }
  };

  const partnerName = partner?.profile?.display_name ?? 'партнёр';

  return (
    <div>
      <PageHeader
        eyebrow={wish.category?.name ?? 'Без категории'}
        title="Желание"
        onBack={goBack}
        actions={
          isAuthor ? (
            <>
              <Button
                variant="secondary"
                size="icon"
                onClick={() => setEditOpen(true)}
                aria-label="Редактировать желание"
                leftIcon={<Pencil className="size-[18px]" aria-hidden />}
              />
              <Button
                variant="secondary"
                size="icon"
                onClick={() => setDeleteOpen(true)}
                aria-label="Удалить желание"
                className="text-rose-200/85 hover:border-rose-300/25 hover:bg-rose-500/15"
                leftIcon={<Trash2 className="size-[18px]" aria-hidden />}
              />
            </>
          ) : undefined
        }
      />

      <PhotoGallery
        photos={wish.photos}
        fallbackEmoji={wish.category?.emoji}
        fallbackColor={wish.category?.color}
      />

      <section className="mt-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={wish.status} />
          <VisibilityBadge visibility={wish.visibility} />
          <PriorityBadge priority={wish.priority} />
        </div>

        <h2 className="mt-3 break-words font-display text-[1.9rem] font-semibold leading-[1.15] tracking-[-0.02em] text-white">
          {wish.title}
        </h2>

        <div className="mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <Avatar
            emoji={wish.author?.avatar_emoji}
            color={wish.author?.avatar_color}
            size="sm"
          />
          <span className="text-[13px] font-semibold text-white/80">
            {wish.author?.display_name ?? 'Участник'}
            {isAuthor ? <span className="ml-1.5 text-[11px] font-medium text-pink-200/60">это ты</span> : null}
          </span>
          <span className="text-white/20" aria-hidden="true">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs text-white/42">
            <CalendarDays className="size-3.5" aria-hidden />
            {formatRelative(wish.created_at)}
          </span>
          {wish.updated_at !== wish.created_at ? (
            <>
              <span className="text-white/20" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-white/32">обновлено {formatRelative(wish.updated_at)}</span>
            </>
          ) : null}
        </div>
      </section>

      {isAuthor && wish.visibility === 'personal' ? (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-white/10 bg-gradient-to-r from-slate-500/15 to-violet-500/15 px-4 py-3.5 min-[420px]:flex-row min-[420px]:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            <Lock className="mt-0.5 size-4 shrink-0 text-pink-100" aria-hidden />
            <p className="text-xs leading-relaxed text-white/60">
              <span className="font-semibold text-white">Личное желание.</span> {partnerName} его не
              видит. Откройте, когда будете готовы поделиться.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="shrink-0"
            onClick={() => setShareOpen(true)}
            leftIcon={<Share2 className="size-4" aria-hidden />}
          >
            Открыть партнёру
          </Button>
        </div>
      ) : null}

      <div className="mt-4 space-y-4">
        {wish.description ? (
          <section className="glass rounded-[1.75rem] p-4">
            <h3 className="text-sm font-bold text-white">Описание</h3>
            <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-white/70">
              {wish.description}
            </p>
          </section>
        ) : null}

        {/* Статус */}
        <section className="glass rounded-[1.75rem] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white">Статус</h3>
            <StatusBadge status={wish.status} />
          </div>
          <div className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3">
            {STATUS_OPTIONS.map((option) => {
              const active = option.value === wish.status;
              const pending = statusPending === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  disabled={!canChangeStatus || statusPending !== null}
                  onClick={() => void handleStatus(option.value)}
                  className={cn(
                    'pressable flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border px-2.5 text-[13px] font-semibold transition disabled:cursor-not-allowed',
                    active
                      ? 'border-white/20 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500 text-white shadow-[0_14px_32px_-16px_rgba(236,72,153,0.95)]'
                      : 'border-white/10 bg-white/[0.045] text-white/65 hover:bg-white/10 hover:text-white',
                    !canChangeStatus && 'opacity-55',
                    statusPending !== null && !active && !pending && 'opacity-45',
                  )}
                >
                  {pending ? (
                    <Spinner className="size-4" />
                  ) : active ? (
                    <Check className="size-4 shrink-0" aria-hidden />
                  ) : (
                    <span
                      className={cn('size-1.5 shrink-0 rounded-full', STATUS_META[option.value].dot)}
                      aria-hidden="true"
                    />
                  )}
                  <span className="truncate">{option.label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-white/45">
            {statusHint}
            {isAuthor && wish.visibility === 'personal'
              ? ' Это личное желание: статус виден только вам.'
              : ''}
            {!isAuthor && wish.visibility === 'shared'
              ? ` Вы можете менять статус общего желания — ${partnerName} увидит новое значение.`
              : ''}
          </p>
          {wish.status === 'done' && wish.completed_at ? (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-500/12 px-3 py-1 text-[11px] font-semibold text-emerald-100">
              <Sparkles className="size-3.5" aria-hidden />
              Сбылось {formatDate(wish.completed_at)}
            </p>
          ) : null}
        </section>

        {/* Ссылки */}
        {wish.links.length > 0 ? (
          <section className="glass rounded-[1.75rem] p-4">
            <h3 className="text-sm font-bold text-white">Ссылки</h3>
            <div className="mt-3 space-y-2.5">
              {wish.links.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pressable flex items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.04] px-3.5 py-3 transition hover:border-white/14 hover:bg-white/[0.08]"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-pink-100">
                    <Link2 className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-white">
                      {link.title || hostnameOf(link.url)}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-white/40">
                      {hostnameOf(link.url)}
                    </span>
                  </span>
                  <ExternalLink className="size-4 shrink-0 text-white/35" aria-hidden />
                </a>
              ))}
            </div>
          </section>
        ) : null}

        {/* Реакции */}
        <section className="glass rounded-[1.75rem] p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white">Реакции</h3>
            {wish.reactions.length > 0 ? (
              <span className="text-[11px] font-medium text-white/40">
                {wish.reactions.length}{' '}
                {pluralize(wish.reactions.length, ['реакция', 'реакции', 'реакций'])}
              </span>
            ) : null}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {reactionGroups.map((group) => (
              <button
                key={group.emoji}
                type="button"
                aria-pressed={group.mine}
                aria-label={`Реакция ${group.emoji}${group.count > 0 ? `, всего ${group.count}` : ''}`}
                disabled={reactionPending !== null}
                onClick={() => void handleReaction(group.emoji)}
                className={cn(
                  'pressable inline-flex min-h-11 items-center gap-1.5 rounded-2xl border px-3 text-lg leading-none transition disabled:cursor-not-allowed',
                  group.mine
                    ? 'border-pink-300/40 bg-gradient-to-r from-violet-500/35 to-pink-500/35 text-white shadow-[0_10px_26px_-14px_rgba(236,72,153,0.9)]'
                    : 'border-white/8 bg-white/[0.045] hover:border-white/16 hover:bg-white/10',
                  reactionPending !== null && reactionPending !== group.emoji && 'opacity-50',
                )}
              >
                <span aria-hidden="true" className={cn(reactionPending === group.emoji && 'opacity-60')}>
                  {group.emoji}
                </span>
                {group.count > 0 ? (
                  <span
                    className={cn(
                      'text-xs font-bold tabular-nums',
                      group.mine ? 'text-white' : 'text-white/55',
                    )}
                  >
                    {group.count}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-white/40">
            Нажмите на эмодзи, чтобы поставить или убрать свою реакцию.
            {wish.visibility === 'shared' ? ' Партнёр увидит её сразу.' : ''}
          </p>
        </section>

        {/* Комментарии */}
        <section className="glass rounded-[1.75rem] p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <MessageCircle className="size-4 text-pink-200" aria-hidden />
            Комментарии
            {wish.comments.length > 0 ? (
              <span className="font-medium text-white/40">· {wish.comments.length}</span>
            ) : null}
          </h3>

          {wish.comments.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-dashed border-white/10 px-4 py-5 text-center text-xs leading-relaxed text-white/40">
              {wish.visibility === 'shared'
                ? 'Комментариев пока нет. Напишите первым(ой) — партнёр получит уведомление.'
                : 'Здесь можно оставить заметку к личному желанию — её видите только вы.'}
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {wish.comments.map((comment) => {
                const mine = comment.author_id === user?.id;
                return (
                  <li
                    key={comment.id}
                    className="flex items-start gap-3 rounded-2xl border border-white/6 bg-white/[0.03] p-3"
                  >
                    <Avatar
                      emoji={comment.author?.avatar_emoji}
                      color={comment.author?.avatar_color}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="min-w-0 truncate text-[13px] font-bold text-white">
                          {comment.author?.display_name ?? 'Участник'}
                          {mine ? (
                            <span className="ml-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-pink-200/60">
                              ты
                            </span>
                          ) : null}
                        </p>
                        <span
                          className="shrink-0 text-[11px] text-white/35"
                          title={formatDateTime(comment.created_at)}
                        >
                          {formatRelative(comment.created_at)}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-line break-words text-[13px] leading-relaxed text-white/70">
                        {comment.body}
                      </p>
                    </div>
                    {mine ? (
                      <button
                        type="button"
                        onClick={() => setDeleteCommentTarget(comment)}
                        aria-label="Удалить комментарий"
                        className="pressable -mr-1 -mt-1 flex size-9 shrink-0 items-center justify-center rounded-xl text-white/35 transition hover:bg-rose-500/12 hover:text-rose-200"
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}

          <form onSubmit={handleAddComment} noValidate className="mt-4">
            <label htmlFor="comment-body" className="sr-only">
              Комментарий
            </label>
            <textarea
              id="comment-body"
              value={commentBody}
              onChange={(event) => {
                setCommentBody(event.target.value);
                if (commentError) setCommentError(null);
              }}
              rows={3}
              maxLength={2000}
              placeholder={
                wish.visibility === 'shared'
                  ? 'Напишите комментарий партнёру…'
                  : 'Заметка к личному желанию…'
              }
              className="glass-input min-h-[5.5rem] resize-y px-4 py-3 text-base sm:text-sm"
              disabled={commentSending}
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[11px] text-white/35">{commentBody.length} / 2000</span>
              <Button
                type="submit"
                size="sm"
                loading={commentSending}
                disabled={!commentBody.trim()}
                leftIcon={<Send className="size-4" aria-hidden />}
              >
                Отправить
              </Button>
            </div>
            {commentError ? (
              <p
                role="alert"
                className="mt-2 rounded-xl border border-rose-400/20 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100"
              >
                {commentError}
              </p>
            ) : null}
          </form>
        </section>
      </div>

      <p className="mt-5 text-center text-[11px] leading-relaxed text-white/30">
        Создано {formatDateTime(wish.created_at)}
        {wish.completed_at ? ` · Исполнено ${formatDate(wish.completed_at)}` : ''}
      </p>

      {editOpen && couple ? (
        <WishFormModal
          open
          onClose={() => setEditOpen(false)}
          coupleId={couple.id}
          categories={categories}
          wish={wish}
          onSaved={() => {
            setEditOpen(false);
            void refreshWishes();
          }}
        />
      ) : null}

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => {
          if (!deleting) setDeleteOpen(false);
        }}
        onConfirm={() => void handleDeleteWish()}
        loading={deleting}
        title="Удалить желание?"
        confirmLabel="Удалить навсегда"
        description={
          <>
            Желание <span className="font-semibold text-white">«{wish.title}»</span> будет удалено
            вместе с фотографиями, ссылками, реакциями и комментариями. Это действие нельзя отменить.
          </>
        }
      />

      <ConfirmDialog
        open={deleteCommentTarget !== null}
        onClose={() => {
          if (!deletingComment) setDeleteCommentTarget(null);
        }}
        onConfirm={() => void handleDeleteComment()}
        loading={deletingComment}
        title="Удалить комментарий?"
        confirmLabel="Удалить"
        description="Комментарий исчезнет для обоих участников пары. Восстановить его не получится."
      />

      <ConfirmDialog
        open={shareOpen}
        onClose={() => {
          if (!sharing) setShareOpen(false);
        }}
        onConfirm={() => void handleShare()}
        loading={sharing}
        tone="primary"
        title="Открыть желание партнёру?"
        confirmLabel="Открыть партнёру"
        description={
          <>
            Желание <span className="font-semibold text-white">«{wish.title}»</span> станет общим:{' '}
            {partner?.profile
              ? `${partnerName} увидит его, сможет комментировать, ставить реакции и менять статус.`
              : 'партнёр увидит его, когда присоединится к паре.'}{' '}
            Снова сделать его личным будет нельзя.
          </>
        }
      />
    </div>
  );
}

function statusHintFor(status: WishStatus): string {
  return STATUS_OPTIONS.find((option) => option.value === status)?.hint ?? '';
}
