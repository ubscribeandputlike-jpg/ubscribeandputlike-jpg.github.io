import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  HeartHandshake,
  Lock,
  Plus,
  Search,
  SearchX,
  SlidersHorizontal,
  Sparkles,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import type { Profile, Wish, WishPriority, WishStatus } from '../types';
import { PRIORITY_OPTIONS, STATUS_OPTIONS, STATUS_META } from '../lib/constants';
import { getErrorMessage } from '../lib/errors';
import { cn, pluralize } from '../lib/utils';
import { useAppData, useAppShell } from '../hooks/useAppData';
import { WishCompactRow } from '../components/WishCompactRow';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Skeleton, WishRowSkeleton } from '../components/ui/Skeleton';

type Scope = 'shared' | 'mine';
type StatusFilter = WishStatus | 'all';
type PriorityFilter = WishPriority | 'all';

const SCOPE_OPTIONS: Array<{ value: Scope; label: string; icon: typeof Users }> = [
  { value: 'shared', label: 'Наши желания', icon: Users },
  { value: 'mine', label: 'Мои желания', icon: Lock },
];

function AuthorSection({
  title,
  profile,
  wishes,
  emptyHint,
}: {
  title: string;
  profile: Profile | null | undefined;
  wishes: Wish[];
  emptyHint: string;
}) {
  return (
    <section>
      <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {profile ? (
            <Avatar emoji={profile.avatar_emoji} color={profile.avatar_color} size="sm" />
          ) : (
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-pink-100/70">
              <UserRound className="size-4" aria-hidden />
            </span>
          )}
          <h2 className="truncate text-[15px] font-bold tracking-[-0.015em] text-white">{title}</h2>
          <span className="shrink-0 rounded-full border border-white/[0.08] bg-white/[0.05] px-2 py-0.5 text-[10px] font-bold leading-none tabular-nums text-pink-100/75">
            {wishes.length}
          </span>
        </div>
      </div>

      {wishes.length > 0 ? (
        <div className="space-y-2">
          {wishes.map((wish) => (
            <WishCompactRow key={wish.id} wish={wish} />
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-2.5 rounded-[1.35rem] border border-dashed border-white/10 bg-white/[0.018] px-3.5 py-3 text-xs leading-snug text-white/45">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-[0.75rem] border border-white/10 bg-white/[0.04] text-pink-100/60">
            <Sparkles className="size-3.5" aria-hidden />
          </span>
          <span>{emptyHint}</span>
        </div>
      )}
    </section>
  );
}

export function WishesPage() {
  const { user, profile, partner, categories, sharedWishes, wishesQuery } = useAppData();
  const { openCreateWish } = useAppShell();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [categoryId, setCategoryId] = useState('');
  const [priority, setPriority] = useState<PriorityFilter>('all');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const advancedCount = (categoryId !== '' ? 1 : 0) + (priority !== 'all' ? 1 : 0);
  const filtersActive = search.trim() !== '' || status !== 'all' || advancedCount > 0;

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: sharedWishes.length,
      new: 0,
      discussing: 0,
      planned: 0,
      done: 0,
      postponed: 0,
    };
    for (const wish of sharedWishes) counts[wish.status] += 1;
    return counts;
  }, [sharedWishes]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return sharedWishes.filter((wish) => {
      if (status !== 'all' && wish.status !== status) return false;
      if (categoryId !== '' && wish.category_id !== categoryId) return false;
      if (priority !== 'all' && wish.priority !== priority) return false;
      if (needle !== '') {
        const haystack = [
          wish.title,
          wish.description,
          wish.category?.name ?? '',
          wish.author?.display_name ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [sharedWishes, search, status, categoryId, priority]);

  const mineWishes = useMemo(
    () => filtered.filter((wish) => wish.author_id === user?.id),
    [filtered, user?.id],
  );

  const partnerWishes = useMemo(
    () => filtered.filter((wish) => wish.author_id !== user?.id),
    [filtered, user?.id],
  );

  const partnerName = partner?.profile?.display_name ?? 'Партнёр';
  const showMineSection = mineWishes.length > 0 || !filtersActive;
  const showPartnerSection = Boolean(partner) && (partnerWishes.length > 0 || !filtersActive);

  const resetFilters = () => {
    setSearch('');
    setStatus('all');
    setCategoryId('');
    setPriority('all');
  };

  return (
    <div>
      <PageHeader
        eyebrow="Вместе"
        title="Наши"
        titleAccent="желания"
        subtitle={
          sharedWishes.length > 0
            ? `${sharedWishes.length} ${pluralize(sharedWishes.length, ['общее желание', 'общих желания', 'общих желаний'])} · видите только вы двое`
            : 'Общие мечты, которые вы копите вдвоём'
        }
        actions={
          <Button
            size="icon"
            className="btn-brand ring-gradient"
            onClick={() => openCreateWish({ categoryId: categoryId || null })}
            aria-label="Добавить желание"
            leftIcon={<Plus className="size-5" strokeWidth={2.4} aria-hidden />}
          />
        }
      />

      <SegmentedControl
        options={SCOPE_OPTIONS}
        value="shared"
        ariaLabel="Чьи желания показать"
        onChange={(next) => {
          if (next === 'mine') navigate('/app/mine');
        }}
        className="mb-4"
      />

      <div className="glass-soft space-y-3 rounded-[1.75rem] p-3">
        <div className="flex items-center gap-2">
          <div className="surface-inset flex min-h-[3.1rem] min-w-0 flex-1 items-center gap-2.5 rounded-[1.15rem] px-3.5 transition focus-within:border-pink-300/45 focus-within:bg-white/[0.07] focus-within:shadow-[0_0_0_4px_rgba(244,63,142,0.11)]">
            <Search className="size-[18px] shrink-0 text-pink-200/60" aria-hidden />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Поиск желаний…"
              aria-label="Поиск по общим желаниям"
              className="min-w-0 flex-1 bg-transparent py-2 text-base text-white outline-none placeholder:text-white/35"
              autoComplete="off"
              enterKeyHint="search"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Очистить поиск"
                className="pressable -mr-1.5 flex size-9 shrink-0 items-center justify-center rounded-full text-white/45 transition hover:bg-white/[0.08] hover:text-white"
              >
                <X className="size-4" aria-hidden />
              </button>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((value) => !value)}
            aria-expanded={showAdvanced}
            aria-label="Категория и приоритет"
            className={cn(
              'pressable relative flex size-[3.1rem] shrink-0 items-center justify-center rounded-[1.15rem] border transition',
              advancedCount > 0 || showAdvanced
                ? 'btn-brand border-white/15 text-white'
                : 'surface-inset text-white/60 hover:bg-white/[0.07] hover:text-white',
            )}
          >
            <SlidersHorizontal className="size-[18px]" aria-hidden />
            {advancedCount > 0 ? (
              <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-gradient-to-br from-rose-400 to-pink-600 text-[10px] font-bold text-white shadow-[0_6px_14px_-4px_rgba(244,63,142,0.9)]">
                {advancedCount}
              </span>
            ) : null}
          </button>
        </div>

        {showAdvanced ? (
          <div className="grid animate-fade-up grid-cols-1 gap-2.5 px-0.5 pt-0.5 min-[430px]:grid-cols-2">
            <div>
              <label
                htmlFor="wishes-category-filter"
                className="mb-1.5 block text-[11px] font-semibold tracking-[0.02em] text-white/45"
              >
                Категория
              </label>
              <div className="relative">
                <select
                  id="wishes-category-filter"
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  className="glass-input min-h-12 appearance-none pl-3.5 pr-9 text-base"
                >
                  <option value="">Все категории</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.emoji} {category.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-white/40"
                  aria-hidden
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="wishes-priority-filter"
                className="mb-1.5 block text-[11px] font-semibold tracking-[0.02em] text-white/45"
              >
                Приоритет
              </label>
              <div className="relative">
                <select
                  id="wishes-priority-filter"
                  value={priority}
                  onChange={(event) => setPriority(event.target.value as PriorityFilter)}
                  className="glass-input min-h-12 appearance-none pl-3.5 pr-9 text-base"
                >
                  <option value="all">Любой</option>
                  {PRIORITY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-white/40"
                  aria-hidden
                />
              </div>
            </div>
          </div>
        ) : null}

        <div
          className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto overscroll-x-contain px-1 pb-0.5"
          role="group"
          aria-label="Фильтр по статусу"
        >
          {[{ value: 'all' as const, label: 'Все' }, ...STATUS_OPTIONS].map((option) => {
            const active = status === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setStatus(option.value)}
                className={cn(
                  'pressable inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition',
                  active
                    ? 'btn-brand border-white/15 text-white'
                    : 'border-white/[0.08] bg-white/[0.035] text-white/60 hover:bg-white/[0.07] hover:text-white/85',
                )}
              >
                {option.value !== 'all' ? (
                  <span
                    className={cn('size-1.5 rounded-full', STATUS_META[option.value].dot)}
                    aria-hidden="true"
                  />
                ) : null}
                {option.label}
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums',
                    active ? 'bg-white/20 text-white' : 'bg-white/[0.07] text-white/45',
                  )}
                >
                  {statusCounts[option.value]}
                </span>
              </button>
            );
          })}
        </div>

        {filtersActive ? (
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs text-white/45">
              Найдено: {filtered.length}{' '}
              {pluralize(filtered.length, ['желание', 'желания', 'желаний'])}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="pressable inline-flex min-h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-pink-100/85 transition hover:bg-white/[0.07] hover:text-pink-50"
            >
              <X className="size-3.5" aria-hidden />
              Сбросить
            </button>
          </div>
        ) : null}
      </div>

      <div className="mt-5">
        {wishesQuery.isLoading ? (
          <div className="space-y-5">
            {[0, 1].map((section) => (
              <div key={section}>
                <div className="mb-2.5 flex items-center gap-2.5 px-0.5">
                  <Skeleton className="size-8 rounded-xl" />
                  <Skeleton className="h-4 w-24 rounded-full" />
                  <Skeleton className="h-4 w-7 rounded-full" />
                </div>
                <div className="space-y-2">
                  <WishRowSkeleton />
                  <WishRowSkeleton />
                </div>
              </div>
            ))}
          </div>
        ) : wishesQuery.isError ? (
          <ErrorState
            description={getErrorMessage(wishesQuery.error)}
            onRetry={() => void wishesQuery.refetch()}
          />
        ) : sharedWishes.length === 0 ? (
          <EmptyState
            compact
            icon={HeartHandshake}
            title="Общих желаний пока нет"
            description="Создайте желание с видимостью «Общее» — партнёр увидит его, сможет прокомментировать и вместе с вами менять статус."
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
        ) : filtered.length === 0 ? (
          <EmptyState
            compact
            icon={SearchX}
            title="Ничего не нашлось"
            description="Попробуйте изменить запрос или сбросить фильтры."
            action={
              <Button variant="secondary" fullWidth onClick={resetFilters}>
                Сбросить фильтры
              </Button>
            }
          />
        ) : (
          <div className="space-y-5">
            {showMineSection ? (
              <AuthorSection
                title="Ты"
                profile={profile}
                wishes={mineWishes}
                emptyHint="Ты пока не добавил(а) общие желания"
              />
            ) : null}

            {showPartnerSection ? (
              <AuthorSection
                title={partnerName}
                profile={partner?.profile}
                wishes={partnerWishes}
                emptyHint={`${partnerName} пока не добавил(а) общие желания`}
              />
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
