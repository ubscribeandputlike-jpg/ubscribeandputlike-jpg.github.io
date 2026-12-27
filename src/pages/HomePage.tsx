import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Heart,
  HeartHandshake,
  Lock,
  MessageCircle,
  Plus,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import type { ActivityItem } from '../types';
import { useToast } from '../context/ToastContext';
import { useAppData, useAppShell } from '../hooks/useAppData';
import { buildActivity } from '../lib/activity';
import { CATEGORY_COLORS } from '../lib/constants';
import { getErrorMessage } from '../lib/errors';
import { formatDate, formatRelative, formatToday } from '../lib/format';
import { cn, pluralize } from '../lib/utils';
import { InviteCard } from '../components/InviteCard';
import { NotificationsBell } from '../components/NotificationsBell';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { WishCardSkeleton } from '../components/ui/Skeleton';

const ACTIVITY_META: Record<ActivityItem['type'], { icon: typeof Sparkles; tint: string }> = {
  wish: {
    icon: Sparkles,
    tint: 'border-violet-300/25 bg-violet-500/[0.18] text-violet-100',
  },
  comment: {
    icon: MessageCircle,
    tint: 'border-sky-300/25 bg-sky-500/[0.16] text-sky-100',
  },
  done: {
    icon: CheckCircle2,
    tint: 'border-emerald-300/25 bg-emerald-500/[0.16] text-emerald-100',
  },
};

function activityText(item: ActivityItem): ReactNode {
  const actor = item.actor?.display_name ?? 'Партнёр';
  switch (item.type) {
    case 'wish':
      return (
        <>
          <span className="font-bold text-white">{actor}</span> добавил(а) желание «
          {item.wishTitle}»
        </>
      );
    case 'comment':
      return (
        <>
          <span className="font-bold text-white">{actor}</span> прокомментировал(а) «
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
    {
      label: 'общих',
      value: sharedWishes.length,
      icon: Heart,
      tone: 'text-white',
      iconTone: 'text-pink-200',
    },
    {
      label: 'в планах',
      value: sharedWishes.filter((wish) => wish.status === 'planned').length,
      icon: CalendarDays,
      tone: 'text-sky-100',
      iconTone: 'text-sky-200',
    },
    {
      label: 'сбылось',
      value: sharedWishes.filter((wish) => wish.status === 'done').length,
      icon: Sparkles,
      tone: 'text-emerald-100',
      iconTone: 'text-emerald-200',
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
      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow mb-2 flex items-center gap-2">
            <span
              className="size-1.5 shrink-0 rounded-full bg-gradient-to-r from-violet-400 to-pink-400 shadow-[0_0_10px_rgba(244,63,142,0.85)]"
              aria-hidden="true"
            />
            <span className="truncate">{formatToday()}</span>
          </p>
          <h1 className="font-display text-[2.05rem] font-semibold leading-[1.04] tracking-[-0.025em] text-white">
            Привет,{' '}
            <span className="text-gradient-pink italic">{profile?.display_name ?? 'родной'}</span>
          </h1>
        </div>
        <div className="shrink-0 pt-0.5">
          <NotificationsBell />
        </div>
      </header>

      {/* Карточка пары */}
      <section className="ring-gradient relative overflow-hidden rounded-[2rem] border border-pink-200/[0.12] bg-[#140a28]/80 p-5 shadow-[0_34px_74px_-38px_rgba(244,63,142,0.55)] backdrop-blur-2xl">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(95%_85%_at_0%_0%,rgba(124,58,237,0.52),transparent_58%),radial-gradient(80%_70%_at_100%_0%,rgba(244,63,142,0.32),transparent_60%),radial-gradient(70%_60%_at_50%_115%,rgba(56,130,246,0.16),transparent_65%)]"
          aria-hidden="true"
        />
        <Heart
          className="pointer-events-none absolute -bottom-12 -right-8 size-48 -rotate-12 text-white/[0.045]"
          strokeWidth={1}
          aria-hidden="true"
        />
        <Sparkles
          className="pointer-events-none absolute right-[42%] top-5 size-4 text-pink-100/30"
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute right-[3.6rem] top-[2.6rem] size-1 rounded-full bg-pink-100/60 shadow-[0_0_10px_rgba(251,207,232,0.9)]"
          aria-hidden="true"
        />

        <div className="relative">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 pt-0.5">
              <p className="eyebrow flex items-center gap-2 text-pink-100/70">
                <span
                  className="h-px w-4 bg-gradient-to-r from-pink-300/80 to-transparent"
                  aria-hidden="true"
                />
                Наша пара
              </p>
              <h2 className="text-gradient mt-2 truncate font-display text-[2rem] font-semibold italic leading-none tracking-[-0.025em]">
                {couple?.name ?? 'Наша история'}
              </h2>
              <p className="mt-2.5 truncate text-[12.5px] font-medium text-white/58">
                {partner
                  ? `${profile?.display_name ?? 'Ты'} и ${partnerName}`
                  : 'Пригласи партнёра'}
              </p>
            </div>

            <div className="flex shrink-0 items-center pt-1">
              {profile ? (
                <Avatar emoji={profile.avatar_emoji} color={profile.avatar_color} size="md" ring />
              ) : null}
              <span className="z-10 -mx-2 flex size-7 items-center justify-center rounded-full border border-white/20 bg-[#170b2c] shadow-[0_8px_20px_-8px_rgba(0,0,0,0.85)]">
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
                <span className="flex size-10 items-center justify-center rounded-[0.95rem] border border-dashed border-white/25 bg-white/[0.05] text-white/45">
                  <UserPlus className="size-4" aria-hidden />
                </span>
              )}
            </div>
          </div>

          {couple ? (
            <p className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/[0.08] bg-black/20 px-2.5 py-1 text-[11px] font-medium leading-none text-white/55">
              <CalendarDays className="size-3.5 shrink-0 text-pink-200/70" aria-hidden />
              <span className="truncate">Вместе с {formatDate(couple.created_at)}</span>
            </p>
          ) : null}

          <div className="mt-4 grid grid-cols-3 gap-2">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="surface-inset rounded-[1.15rem] px-2.5 py-2.5 backdrop-blur-md"
                >
                  <div className="flex items-center gap-1.5">
                    <Icon className={cn('size-3.5 shrink-0', stat.iconTone)} aria-hidden />
                    <p
                      className={cn(
                        'text-[1.35rem] font-extrabold leading-none tracking-[-0.03em] tabular-nums',
                        stat.tone,
                      )}
                    >
                      {stat.value}
                    </p>
                  </div>
                  <p className="mt-1.5 truncate text-[11px] font-medium leading-none text-white/48">
                    {stat.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Приглашение партнёра, пока участник один */}
      {!partner && couple ? <InviteCard couple={couple} className="mt-3.5" /> : null}

      {/* Быстрые действия */}
      <div className="mt-3.5 mb-6 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => openCreateWish()}
          className="btn-brand pressable ring-gradient group relative flex min-h-[5.35rem] flex-col items-start justify-between overflow-hidden rounded-[1.45rem] p-3.5 text-left text-white"
        >
          <span
            className="pointer-events-none absolute -right-6 -top-8 size-24 rounded-full bg-white/25 blur-2xl"
            aria-hidden="true"
          />
          <span className="relative flex w-full items-start justify-between">
            <span className="flex size-9 items-center justify-center rounded-[0.85rem] border border-white/25 bg-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]">
              <Plus className="size-[18px]" strokeWidth={2.6} aria-hidden />
            </span>
            <ArrowUpRight
              className="size-4 text-white/70 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden
            />
          </span>
          <span className="relative mt-3 text-[13.5px] font-bold leading-tight tracking-[-0.01em]">
            Добавить желание
          </span>
        </button>

        <Link
          to="/app/mine"
          className="glass-soft pressable group relative flex min-h-[5.35rem] flex-col items-start justify-between overflow-hidden rounded-[1.45rem] p-3.5 text-left text-white hover:border-white/15 hover:bg-white/[0.07]"
        >
          <span
            className="pointer-events-none absolute -right-8 -top-10 size-24 rounded-full bg-violet-500/20 blur-2xl"
            aria-hidden="true"
          />
          <span className="relative flex w-full items-start justify-between gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[0.85rem] border border-white/10 bg-white/[0.07] text-pink-100">
              <Lock className="size-[17px]" aria-hidden />
            </span>
            {myPersonalWishes.length > 0 ? (
              <span className="rounded-full border border-pink-300/20 bg-pink-500/[0.16] px-2 py-1 text-[10px] font-bold leading-none text-pink-50">
                {myPersonalWishes.length}{' '}
                {pluralize(myPersonalWishes.length, ['личное', 'личных', 'личных'])}
              </span>
            ) : (
              <ArrowUpRight
                className="size-4 text-white/35 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white/70"
                aria-hidden
              />
            )}
          </span>
          <span className="relative mt-3 text-[13.5px] font-bold leading-tight tracking-[-0.01em] text-white/90">
            Мои желания
          </span>
        </Link>
      </div>

      {/* Категории */}
      {categories.length > 0 ? (
        <section className="mb-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="section-title">Категории</h2>
            <Link
              to="/app/wishes"
              className="pressable inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.04] px-3 text-[11.5px] font-semibold text-pink-100/80 transition hover:bg-white/[0.08] hover:text-pink-50"
            >
              Все желания
              <ChevronRight className="size-3.5" aria-hidden />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {categories.map((category) => {
              const count = sharedWishes.filter((wish) => wish.category_id === category.id).length;
              const palette = CATEGORY_COLORS[category.color] ?? CATEGORY_COLORS.violet;
              return (
                <Link
                  key={category.id}
                  to={`/app/category/${category.id}`}
                  className="glass-soft pressable group relative flex min-h-[6.4rem] flex-col justify-between overflow-hidden rounded-[1.55rem] p-3.5 hover:border-white/[0.14] hover:bg-white/[0.065]"
                >
                  <span
                    className={cn(
                      'pointer-events-none absolute -left-8 -top-12 size-32 rounded-full bg-gradient-to-br opacity-30 blur-2xl transition-opacity duration-500 group-hover:opacity-50',
                      palette.gradient,
                    )}
                    aria-hidden="true"
                  />
                  <span
                    className="pointer-events-none absolute -bottom-5 -right-2 select-none text-[5.2rem] leading-none opacity-[0.14] transition duration-500 group-hover:scale-110 group-hover:opacity-[0.2]"
                    aria-hidden="true"
                  >
                    {category.emoji}
                  </span>
                  <span className="relative flex items-start justify-between">
                    <CategoryIcon emoji={category.emoji} color={category.color} size="md" />
                    <span className="flex size-7 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.05] text-white/40 transition group-hover:bg-white/10 group-hover:text-white">
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    </span>
                  </span>
                  <span className="relative mt-3 block min-w-0">
                    <span className="block truncate text-sm font-bold leading-tight tracking-[-0.01em] text-white">
                      {category.name}
                    </span>
                    <span className="mt-1 block text-[11px] leading-none text-white/45">
                      {count} {pluralize(count, ['желание', 'желания', 'желаний'])}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* События пары */}
      <section>
        {wishesQuery.isLoading ? (
          <div className="space-y-3.5">
            <div className="mb-3 h-5 w-40 rounded-full skeleton" aria-hidden="true" />
            <WishCardSkeleton />
            <WishCardSkeleton />
          </div>
        ) : wishesQuery.isError ? (
          <ErrorState description={getErrorMessage(wishesQuery.error)} onRetry={retryWishes} />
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
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="section-title">Последние события</h2>
              <Link
                to="/app/wishes"
                className="pressable inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.04] px-3 text-[11.5px] font-semibold text-pink-100/80 transition hover:bg-white/[0.08] hover:text-pink-50"
              >
                К желаниям
                <ChevronRight className="size-3.5" aria-hidden />
              </Link>
            </div>
            <div className="glass-soft overflow-hidden rounded-[1.75rem] p-1.5">
              {activity.map((item) => {
                const meta = ACTIVITY_META[item.type];
                const Icon = meta.icon;
                return (
                  <Link
                    key={item.id}
                    to={`/app/wish/${item.wishId}`}
                    className="pressable group flex items-center gap-3 rounded-[1.35rem] px-3 py-3 transition hover:bg-white/[0.05] active:bg-white/[0.07]"
                  >
                    <span
                      className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-[0.95rem] border shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]',
                        meta.tint,
                      )}
                    >
                      <Icon className="size-[17px]" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[13px] leading-snug text-white/70">
                        {activityText(item)}
                      </p>
                      <p className="mt-1 text-[11px] leading-none text-white/45">
                        {formatRelative(item.at)}
                      </p>
                    </div>
                    <ChevronRight
                      className="size-4 shrink-0 text-white/20 transition group-hover:translate-x-0.5 group-hover:text-white/55"
                      aria-hidden
                    />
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
