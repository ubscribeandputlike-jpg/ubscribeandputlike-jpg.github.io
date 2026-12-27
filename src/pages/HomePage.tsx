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
import { WishCard } from '../components/WishCard';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { EmptyState } from '../components/ui/EmptyState';
import { WishCardSkeleton } from '../components/ui/Skeleton';

const ACTIVITY_META: Record<
  ActivityItem['type'],
  { icon: typeof Sparkles; tint: string }
> = {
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
          <span className="font-semibold text-white">{actor}</span> оставил(а) комментарий к «
          {item.wishTitle}»
        </>
      );
    case 'done':
      return <>Желание «{item.wishTitle}» исполнилось 🎉</>;
  }
}

function SectionHeading({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-[15px] font-bold tracking-[-0.01em] text-white">{title}</h2>
        {hint ? <p className="mt-0.5 text-xs text-white/42">{hint}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function HomePage() {
  const { profile, couple, partner, categories, sharedWishes, myPersonalWishes, wishesQuery } =
    useAppData();
  const { openCreateWish } = useAppShell();
  const { showToast } = useToast();

  const activity = useMemo(() => buildActivity(sharedWishes, 6), [sharedWishes]);
  const planned = useMemo(
    () =>
      sharedWishes
        .filter((wish) => wish.status === 'planned')
        .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
        .slice(0, 2),
    [sharedWishes],
  );

  const doneCount = sharedWishes.filter((wish) => wish.status === 'done').length;
  const progress = sharedWishes.length > 0 ? Math.round((doneCount / sharedWishes.length) * 100) : 0;
  const partnerName = partner?.profile?.display_name ?? 'партнёр';

  const retryWishes = () => {
    void wishesQuery.refetch().catch((error: unknown) => {
      showToast({ title: 'Не удалось обновить желания', description: getErrorMessage(error), tone: 'error' });
    });
  };

  return (
    <div>
      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.22em] text-pink-200/60">
            {formatToday()}
          </p>
          <h1 className="font-display text-[1.8rem] font-semibold leading-[1.12] tracking-[-0.02em] text-white">
            Привет, <span className="text-gradient-pink italic">{profile?.display_name ?? 'родной'}</span>
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-white/50">
            {partner
              ? `Вы с ${partnerName} вместе собираете историю желаний.`
              : 'Твоё личное пространство желаний. Пригласи партнёра, чтобы мечтать вместе.'}
          </p>
        </div>
        <div className="shrink-0 pt-1">
          <NotificationsBell />
        </div>
      </header>

      {/* Карточка пары */}
      <section className="relative overflow-hidden rounded-[1.85rem] border border-pink-300/15 bg-gradient-to-br from-violet-600/30 via-[#160a2a]/85 to-pink-600/20 p-5 shadow-[0_28px_70px_-38px_rgba(236,72,153,0.7)] backdrop-blur-xl">
        <div
          className="pointer-events-none absolute -right-12 -top-14 size-44 rounded-full bg-pink-500/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-16 -left-10 size-40 rounded-full bg-violet-500/25 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-pink-200/60">
            Наша пара
          </p>
          <h2 className="mt-1.5 font-display text-[1.75rem] font-semibold italic leading-tight tracking-[-0.02em] text-white">
            {couple?.name ?? 'Наша история'}
          </h2>

          <div className="mt-4 flex items-center gap-3">
            <div className="flex shrink-0 items-center">
              {profile ? (
                <Avatar emoji={profile.avatar_emoji} color={profile.avatar_color} size="lg" ring />
              ) : null}
              <span className="z-10 -mx-1.5 flex size-8 items-center justify-center rounded-full border border-white/20 bg-[#160a2a]">
                <Heart className="size-4 fill-pink-400 text-pink-300" aria-hidden />
              </span>
              {partner?.profile ? (
                <Avatar
                  emoji={partner.profile.avatar_emoji}
                  color={partner.profile.avatar_color}
                  size="lg"
                  ring
                />
              ) : (
                <span className="flex size-12 items-center justify-center rounded-2xl border border-dashed border-white/25 bg-white/5 text-white/45">
                  <UserPlus className="size-5" aria-hidden />
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">
                {profile?.display_name ?? 'Ты'}
                {partner ? (
                  <>
                    <span className="mx-1.5 font-normal text-white/35">и</span>
                    {partnerName}
                  </>
                ) : null}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-white/50">
                {partner
                  ? 'Вы вдвоём — и все желания под вашим контролем.'
                  : 'Второй участник ещё не присоединился.'}
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2.5">
              <p className="text-[20px] font-extrabold leading-none text-white">{sharedWishes.length}</p>
              <p className="mt-1.5 text-[11px] font-medium leading-tight text-white/48">
                {pluralize(sharedWishes.length, ['общее желание', 'общих желания', 'общих желаний'])}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2.5">
              <p className="text-[20px] font-extrabold leading-none text-sky-100">
                {sharedWishes.filter((wish) => wish.status === 'planned').length}
              </p>
              <p className="mt-1.5 text-[11px] font-medium leading-tight text-white/48">в планах</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2.5">
              <p className="text-[20px] font-extrabold leading-none text-emerald-100">{doneCount}</p>
              <p className="mt-1.5 text-[11px] font-medium leading-tight text-white/48">сбылось</p>
            </div>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-white/45">
              <span>Прогресс общих желаний</span>
              <span className="font-semibold text-white/70">{progress}%</span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-white/10"
              role="progressbar"
              aria-label="Доля исполненных общих желаний"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-400 via-fuchsia-400 to-pink-400 transition-[width] duration-700"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Приглашение партнёра, пока участник один */}
      {!partner ? (
        <InviteCard couple={couple!} className="mt-4" />
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => openCreateWish()}
            className="pressable flex min-h-[3.4rem] items-center justify-center gap-2 rounded-2xl border border-white/12 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500 px-3 text-sm font-semibold text-white shadow-[0_16px_38px_-16px_rgba(236,72,153,0.85)]"
          >
            <Plus className="size-[18px]" aria-hidden />
            Добавить желание
          </button>
          <Link
            to="/app/mine"
            className="glass-soft pressable flex min-h-[3.4rem] items-center justify-center gap-2 rounded-2xl px-3 text-sm font-semibold text-white/85 hover:bg-white/10"
          >
            <Lock className="size-4 text-pink-200" aria-hidden />
            Мои желания
          </Link>
        </div>
      )}

      {/* Категории */}
      {categories.length > 0 ? (
        <section className="mt-7">
          <SectionHeading
            title="Категории"
            hint="Выберите настроение — и посмотрите, что там"
            action={
              <Link
                to="/app/wishes"
                className="pressable inline-flex min-h-9 shrink-0 items-center gap-0.5 rounded-xl px-2 text-xs font-semibold text-pink-200/80 hover:bg-white/6 hover:text-pink-100"
              >
                Все желания
                <ChevronRight className="size-4" aria-hidden />
              </Link>
            }
          />
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
            {categories.map((category) => {
              const count = sharedWishes.filter((wish) => wish.category_id === category.id).length;
              return (
                <Link
                  key={category.id}
                  to={`/app/category/${category.id}`}
                  className="glass-soft pressable flex w-[8.75rem] shrink-0 flex-col gap-3 rounded-[1.5rem] p-3.5 hover:bg-white/[0.08]"
                >
                  <CategoryIcon emoji={category.emoji} color={category.color} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">{category.name}</p>
                    <p className="mt-0.5 text-[11px] text-white/45">
                      {count} {pluralize(count, ['желание', 'желания', 'желаний'])}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {wishesQuery.isLoading ? (
        <div className="mt-7 space-y-3">
          <WishCardSkeleton />
          <WishCardSkeleton />
        </div>
      ) : wishesQuery.isError ? (
        <div className="glass-soft mt-7 rounded-[1.75rem] p-5 text-center">
          <p className="text-sm font-semibold text-white">Не удалось загрузить желания</p>
          <p className="mt-1.5 text-xs leading-relaxed text-white/50">
            {getErrorMessage(wishesQuery.error)}
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-4"
            onClick={retryWishes}
            leftIcon={<RefreshCw className="size-4" aria-hidden />}
          >
            Повторить
          </Button>
        </div>
      ) : (
        <>
          {sharedWishes.length === 0 ? (
            <div className="mt-7">
              <EmptyState
                icon={HeartHandshake}
                title="Здесь появятся ваши общие желания"
                description="Добавьте первое желание: поездку, свидание, подарок или что-то совсем личное. Общие желания видите только вы двое."
                action={
                  <Button
                    fullWidth
                    onClick={() => openCreateWish()}
                    leftIcon={<Plus className="size-[18px]" aria-hidden />}
                  >
                    Добавить желание
                  </Button>
                }
              />
            </div>
          ) : null}

          {planned.length > 0 ? (
            <section className="mt-7">
              <SectionHeading
                title="В планах"
                hint="Уже решили — осталось воплотить"
                action={
                  <Link
                    to="/app/wishes"
                    className="pressable inline-flex min-h-9 shrink-0 items-center gap-0.5 rounded-xl px-2 text-xs font-semibold text-pink-200/80 hover:bg-white/6 hover:text-pink-100"
                  >
                    Все
                    <ChevronRight className="size-4" aria-hidden />
                  </Link>
                }
              />
              <div className="space-y-3">
                {planned.map((wish) => (
                  <WishCard key={wish.id} wish={wish} compact />
                ))}
              </div>
            </section>
          ) : null}

          {activity.length > 0 ? (
            <section className="mt-7">
              <SectionHeading title="Недавняя активность" hint="Что происходило в вашей паре" />
              <div className="space-y-2.5">
                {activity.map((item) => {
                  const meta = ACTIVITY_META[item.type];
                  const Icon = meta.icon;
                  return (
                    <Link
                      key={item.id}
                      to={`/app/wish/${item.wishId}`}
                      className="glass-soft pressable flex items-start gap-3 rounded-2xl p-3.5 hover:bg-white/[0.08]"
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border',
                          meta.tint,
                        )}
                      >
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] leading-snug text-white/78">
                          {activityText(item)}
                        </p>
                        {item.comment ? (
                          <p className="mt-1 line-clamp-2 text-xs italic leading-relaxed text-white/45">
                            «{item.comment}»
                          </p>
                        ) : null}
                        <p className="mt-1 text-[11px] text-white/35">{formatRelative(item.at)}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ) : null}
        </>
      )}

      {/* Личные желания */}
      <Link
        to="/app/mine"
        className="glass pressable mt-7 flex items-center gap-3.5 rounded-[1.6rem] p-4 hover:bg-white/[0.08]"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-white/12 bg-gradient-to-br from-slate-500/40 to-violet-500/30 text-pink-100">
          <Lock className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-white">Мои желания</p>
          <p className="mt-0.5 text-xs leading-relaxed text-white/48">
            {myPersonalWishes.length > 0
              ? `${myPersonalWishes.length} ${pluralize(myPersonalWishes.length, ['личное желание', 'личных желания', 'личных желаний'])} — видно только тебе`
              : 'Личные желания видно только тебе. Можно открыть их партнёру в один клик.'}
          </p>
        </div>
        <ChevronRight className="size-5 shrink-0 text-white/35" aria-hidden />
      </Link>
    </div>
  );
}
