import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronRight,
  Heart,
  HeartHandshake,
  Lock,
  MessageCircle,
  Plus,
  RefreshCw,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import type { ActivityItem } from '../types';
import { useToast } from '../context/ToastContext';
import { useAppData, useAppShell } from '../hooks/useAppData';
import { buildActivity } from '../lib/activity';
import { getErrorMessage } from '../lib/errors';
import { formatRelative, formatToday } from '../lib/format';
import { cn, pluralize } from '../lib/utils';
import { InviteCard } from '../components/InviteCard';
import { NotificationsBell } from '../components/NotificationsBell';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { EmptyState } from '../components/ui/EmptyState';
import { WishCardSkeleton } from '../components/ui/Skeleton';

const ACTIVITY_META: Record<ActivityItem['type'], { icon: typeof Sparkles; tint: string }> = {
  wish: { icon: Sparkles, tint: 'border-violet-300/20 bg-violet-500/15 text-violet-100' },
  comment: { icon: MessageCircle, tint: 'border-sky-300/20 bg-sky-500/15 text-sky-100' },
  done: { icon: CheckCircle2, tint: 'border-emerald-300/20 bg-emerald-500/15 text-emerald-100' },
};

function activityText(item: ActivityItem): ReactNode {
  const actor = item.actor?.display_name ?? 'Партнёр';
  switch (item.type) {
    case 'wish':
      return (
        <>
          <span className="font-semibold text-white">{actor}</span> добавил(а) желание «
          {item.wishTitle}»
        </>
      );
    case 'comment':
      return (
        <>
          <span className="font-semibold text-white">{actor}</span> прокомментировал(а) «
          {item.wishTitle}»
        </>
      );
    case 'done':
      return <>Желание «{item.wishTitle}» исполнилось 🎉</>;
  }
}

export function HomePage() {
  const { profile, couple, partner, categories, sharedWishes, myPersonalWishes, wishesQuery } =
    useAppData();
  const { openCreateWish } = useAppShell();
  const { showToast } = useToast();

  const activity = useMemo(() => buildActivity(sharedWishes, 4), [sharedWishes]);

  const stats = [
    { label: 'общих', value: sharedWishes.length, tone: 'text-white' },
    {
      label: 'в планах',
      value: sharedWishes.filter((wish) => wish.status === 'planned').length,
      tone: 'text-sky-100',
    },
    {
      label: 'сбылось',
      value: sharedWishes.filter((wish) => wish.status === 'done').length,
      tone: 'text-emerald-100',
    },
  ];

  const partnerName = partner?.profile?.display_name ?? 'партнёр';

  const retryWishes = () => {
    void wishesQuery.refetch().catch((error: unknown) => {
      showToast({
        title: 'Не удалось обновить желания',
        description: getErrorMessage(error),
        tone: 'error',
      });
    });
  };

  return (
    <div>
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow mb-1">{formatToday()}</p>
          <h1 className="font-display text-[1.65rem] font-semibold leading-[1.14] tracking-[-0.02em] text-white">
            Привет,{' '}
            <span className="text-gradient-pink italic">{profile?.display_name ?? 'родной'}</span>
          </h1>
        </div>
        <div className="shrink-0 pt-0.5">
          <NotificationsBell />
        </div>
      </header>

      {/* Карточка пары */}
      <section className="relative overflow-hidden rounded-[1.75rem] border border-pink-300/15 bg-gradient-to-br from-violet-600/28 via-[#160a2a]/85 to-pink-600/18 p-4 shadow-[0_24px_60px_-38px_rgba(236,72,153,0.7)] backdrop-blur-xl">
        <div
          className="pointer-events-none absolute -right-10 -top-12 size-36 rounded-full bg-pink-500/25 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="eyebrow">Наша пара</p>
              <h2 className="mt-1 truncate font-display text-[1.55rem] font-semibold italic leading-tight tracking-[-0.02em] text-white">
                {couple?.name ?? 'Наша история'}
              </h2>
              <p className="mt-1 truncate text-xs text-white/52">
                {partner
                  ? `${profile?.display_name ?? 'Ты'} и ${partnerName}`
                  : 'Пока только ты — пригласи партнёра'}
              </p>
            </div>
            <div className="flex shrink-0 items-center">
              {profile ? (
                <Avatar emoji={profile.avatar_emoji} color={profile.avatar_color} size="md" ring />
              ) : null}
              <span className="z-10 -mx-1.5 flex size-7 items-center justify-center rounded-full border border-white/20 bg-[#160a2a]">
                <Heart className="size-3.5 fill-pink-400 text-pink-300" aria-hidden />
              </span>
              {partner?.profile ? (
                <Avatar
                  emoji={partner.profile.avatar_emoji}
                  color={partner.profile.avatar_color}
                  size="md"
                  ring
                />
              ) : (
                <span className="flex size-10 items-center justify-center rounded-[0.95rem] border border-dashed border-white/25 bg-white/5 text-white/45">
                  <UserPlus className="size-4" aria-hidden />
                </span>
              )}
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-3 gap-2">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-white/10 bg-white/[0.055] px-2.5 py-2"
              >
                <p className={cn('text-lg font-extrabold leading-none', stat.tone)}>{stat.value}</p>
                <p className="mt-1 text-[11px] font-medium leading-none text-white/48">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Приглашение партнёра, пока участник один */}
      {!partner && couple ? <InviteCard couple={couple} className="mt-3" /> : null}

      {/* Быстрые действия */}
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => openCreateWish()}
          className="pressable flex min-h-[3.25rem] items-center justify-center gap-2 rounded-2xl border border-white/15 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500 px-3 text-sm font-semibold text-white shadow-[0_16px_38px_-16px_rgba(236,72,153,0.85)]"
        >
          <Plus className="size-[18px]" strokeWidth={2.3} aria-hidden />
          Добавить желание
        </button>
        <Link
          to="/app/mine"
          className="glass-soft pressable flex min-h-[3.25rem] items-center justify-center gap-2 rounded-2xl px-3 text-sm font-semibold text-white/85 hover:bg-white/10"
        >
          <Lock className="size-4 text-pink-200" aria-hidden />
          Мои желания
          {myPersonalWishes.length > 0 ? (
            <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-bold leading-none text-pink-100">
              {myPersonalWishes.length}
            </span>
          ) : null}
        </Link>
      </div>

      {/* Категории */}
      {categories.length > 0 ? (
        <section className="mt-5">
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <h2 className="section-title">Категории</h2>
            <Link
              to="/app/wishes"
              className="pressable inline-flex min-h-8 shrink-0 items-center gap-0.5 rounded-lg px-1.5 text-xs font-semibold text-pink-200/80 transition hover:text-pink-100"
            >
              Все желания
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          </div>
          <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1">
            {categories.map((category) => {
              const count = sharedWishes.filter((wish) => wish.category_id === category.id).length;
              return (
                <Link
                  key={category.id}
                  to={`/app/category/${category.id}`}
                  className="glass-soft pressable flex w-[7rem] shrink-0 flex-col gap-2 rounded-2xl p-2.5 hover:bg-white/[0.08]"
                >
                  <CategoryIcon emoji={category.emoji} color={category.color} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-bold leading-tight text-white">
                      {category.name}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-none text-white/45">
                      {count} {pluralize(count, ['желание', 'желания', 'желаний'])}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* События пары */}
      <section className="mt-5">
        {wishesQuery.isLoading ? (
          <div className="space-y-3">
            <WishCardSkeleton />
            <WishCardSkeleton />
          </div>
        ) : wishesQuery.isError ? (
          <div className="glass-soft rounded-[1.5rem] p-4 text-center">
            <p className="text-sm font-semibold text-white">Не удалось загрузить желания</p>
            <p className="mt-1 text-xs leading-relaxed text-white/50">
              {getErrorMessage(wishesQuery.error)}
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-3"
              onClick={retryWishes}
              leftIcon={<RefreshCw className="size-4" aria-hidden />}
            >
              Повторить
            </Button>
          </div>
        ) : sharedWishes.length === 0 ? (
          <EmptyState
            compact
            icon={HeartHandshake}
            title="Пока здесь пусто"
            description="Добавьте первое общее желание — партнёр сразу его увидит, сможет поставить реакцию и оставить комментарий."
            action={
              <Button
                variant="secondary"
                fullWidth
                onClick={() => openCreateWish()}
                leftIcon={<Plus className="size-[18px]" aria-hidden />}
              >
                Создать желание
              </Button>
            }
          />
        ) : (
          <>
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <h2 className="section-title">Последние события</h2>
              <Link
                to="/app/wishes"
                className="pressable inline-flex min-h-8 shrink-0 items-center gap-0.5 rounded-lg px-1.5 text-xs font-semibold text-pink-200/80 transition hover:text-pink-100"
              >
                К желаниям
                <ChevronRight className="size-4" aria-hidden />
              </Link>
            </div>
            <div className="glass-soft overflow-hidden rounded-[1.5rem]">
              {activity.map((item, index) => {
                const meta = ACTIVITY_META[item.type];
                const Icon = meta.icon;
                return (
                  <Link
                    key={item.id}
                    to={`/app/wish/${item.wishId}`}
                    className={cn(
                      'pressable flex items-center gap-3 px-3.5 py-3 transition hover:bg-white/[0.05]',
                      index > 0 && 'border-t border-white/[0.06]',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-8 shrink-0 items-center justify-center rounded-xl border',
                        meta.tint,
                      )}
                    >
                      <Icon className="size-3.5" aria-hidden />
                    </span>
                    <p className="min-w-0 flex-1 text-[13px] leading-snug text-white/72">
                      {activityText(item)}
                    </p>
                    <span className="shrink-0 text-[11px] text-white/35">
                      {formatRelative(item.at)}
                    </span>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
