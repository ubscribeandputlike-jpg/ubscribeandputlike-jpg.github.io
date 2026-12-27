import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  HeartHandshake,
  Lock,
  Plus,
  RefreshCw,
  Search,
  SearchX,
  Users,
  X,
} from 'lucide-react';
import type { WishPriority, WishStatus } from '../types';
import {
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  STATUS_META,
} from '../lib/constants';
import { getErrorMessage } from '../lib/errors';
import { cn, pluralize } from '../lib/utils';
import { useAppData, useAppShell } from '../hooks/useAppData';
import { WishCard } from '../components/WishCard';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { WishCardSkeleton } from '../components/ui/Skeleton';

type Scope = 'shared' | 'mine';
type StatusFilter = WishStatus | 'all';
type PriorityFilter = WishPriority | 'all';

const SCOPE_OPTIONS: Array<{ value: Scope; label: string; icon: typeof Users }> = [
  { value: 'shared', label: 'Наши желания', icon: Users },
  { value: 'mine', label: 'Мои желания', icon: Lock },
];

export function WishesPage() {
  const { categories, sharedWishes, wishesQuery } = useAppData();
  const { openCreateWish } = useAppShell();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [categoryId, setCategoryId] = useState('');
  const [priority, setPriority] = useState<PriorityFilter>('all');

  const filtersActive = search.trim() !== '' || status !== 'all' || categoryId !== '' || priority !== 'all';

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

  const resetFilters = () => {
    setSearch('');
    setStatus('all');
    setCategoryId('');
    setPriority('all');
  };

  const createWithFilters = () => {
    openCreateWish({ categoryId: categoryId || null });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Вместе"
        title="Наши желания"
        subtitle={
          sharedWishes.length > 0
            ? `${sharedWishes.length} ${pluralize(sharedWishes.length, ['общее желание', 'общих желания', 'общих желаний'])} — видите только вы двое`
            : 'Общие мечты, которые вы копите вдвоём'
        }
        actions={
          <Button
            size="icon"
            onClick={createWithFilters}
            aria-label="Добавить желание"
            leftIcon={<Plus className="size-5" strokeWidth={2.3} aria-hidden />}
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

      <div className="glass-soft space-y-3 rounded-[1.6rem] p-3.5">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-white/35"
            aria-hidden
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Поиск по названию, описанию, категории…"
            aria-label="Поиск по общим желаниям"
            className="glass-input min-h-12 pl-11 pr-11 text-base sm:text-sm"
            autoComplete="off"
            enterKeyHint="search"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Очистить поиск"
              className="pressable absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-xl text-white/45 transition hover:bg-white/8 hover:text-white"
            >
              <X className="size-4" aria-hidden />
            </button>
          ) : null}
        </div>

        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5" role="group" aria-label="Фильтр по статусу">
          {[{ value: 'all' as const, label: 'Все' }, ...STATUS_OPTIONS].map((option) => {
            const active = status === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setStatus(option.value)}
                className={cn(
                  'pressable inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition',
                  active
                    ? 'border-white/20 bg-gradient-to-r from-violet-500/90 to-pink-500/90 text-white shadow-[0_10px_24px_-12px_rgba(236,72,153,0.9)]'
                    : 'border-white/8 bg-white/[0.045] text-white/55 hover:bg-white/8 hover:text-white/80',
                )}
              >
                {option.value !== 'all' ? (
                  <span
                    className={cn('size-1.5 rounded-full', STATUS_META[option.value].dot)}
                    aria-hidden="true"
                  />
                ) : null}
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="wishes-category-filter"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-white/40"
            >
              Категория
            </label>
            <div className="relative">
              <select
                id="wishes-category-filter"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className="glass-input min-h-11 appearance-none pl-3.5 pr-9 text-[13px] font-medium"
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
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-white/40"
            >
              Приоритет
            </label>
            <div className="relative">
              <select
                id="wishes-priority-filter"
                value={priority}
                onChange={(event) => setPriority(event.target.value as PriorityFilter)}
                className="glass-input min-h-11 appearance-none pl-3.5 pr-9 text-[13px] font-medium"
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

        {filtersActive ? (
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-xs text-white/45">
              Найдено: {filtered.length} {pluralize(filtered.length, ['желание', 'желания', 'желаний'])}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="pressable inline-flex min-h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-pink-200/85 transition hover:bg-white/8 hover:text-pink-100"
            >
              <X className="size-3.5" aria-hidden />
              Сбросить фильтры
            </button>
          </div>
        ) : null}
      </div>

      <div className="mt-5">
        {wishesQuery.isLoading ? (
          <div className="space-y-3.5">
            <WishCardSkeleton />
            <WishCardSkeleton />
            <WishCardSkeleton />
          </div>
        ) : wishesQuery.isError ? (
          <div className="glass-soft rounded-[1.75rem] p-5 text-center">
            <p className="text-sm font-semibold text-white">Не удалось загрузить желания</p>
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
        ) : sharedWishes.length === 0 ? (
          <EmptyState
            icon={HeartHandshake}
            title="Общих желаний пока нет"
            description="Создайте желание с видимостью «Общее» — его увидит партнёр, сможет прокомментировать, поставить реакцию и вместе с вами менять статус."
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
            icon={SearchX}
            title="Ничего не нашлось"
            description="Попробуйте изменить запрос или сбросить фильтры — возможно, это желание в другой категории или с другим статусом."
            action={
              <Button variant="secondary" fullWidth onClick={resetFilters}>
                Сбросить фильтры
              </Button>
            }
          />
        ) : (
          <div className="space-y-3.5">
            {filtered.map((wish) => (
              <WishCard key={wish.id} wish={wish} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
