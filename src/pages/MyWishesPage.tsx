import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Lock, Plus, Search, SearchX, Share2, Sparkles, Users, X } from 'lucide-react';
import type { Visibility, Wish } from '../types';
import { useToast } from '../context/ToastContext';
import { useAppData, useAppShell } from '../hooks/useAppData';
import { wishesQueryKey } from '../hooks/useWishes';
import { updateWishVisibility } from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import { pluralize } from '../lib/utils';
import { WishCompactRow } from '../components/WishCompactRow';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { WishRowSkeleton } from '../components/ui/Skeleton';

type Scope = 'shared' | 'mine';
type VisibilityFilter = 'all' | Visibility;

const SCOPE_OPTIONS: Array<{ value: Scope; label: string; icon: typeof Users }> = [
  { value: 'shared', label: 'Наши желания', icon: Users },
  { value: 'mine', label: 'Мои желания', icon: Lock },
];

export function MyWishesPage() {
  const {
    couple,
    partner,
    myWishes,
    myPersonalWishes,
    wishesQuery,
  } = useAppData();
  const { openCreateWish } = useAppShell();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [visibility, setVisibility] = useState<VisibilityFilter>('all');
  const [shareTarget, setShareTarget] = useState<Wish | null>(null);
  const [sharing, setSharing] = useState(false);

  const sharedMineCount = myWishes.length - myPersonalWishes.length;
  const partnerName = partner?.profile?.display_name ?? 'партнёр';

  const visibilityOptions: Array<{ value: VisibilityFilter; label: string }> = [
    { value: 'all', label: `Все (${myWishes.length})` },
    { value: 'personal', label: `Личные (${myPersonalWishes.length})` },
    { value: 'shared', label: `Общие (${sharedMineCount})` },
  ];

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return myWishes.filter((wish) => {
      if (visibility !== 'all' && wish.visibility !== visibility) return false;
      if (needle !== '') {
        const haystack = [
          wish.title,
          wish.description,
          wish.category?.name ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [myWishes, visibility, search]);

  const filteredActive = visibility !== 'all' || search.trim() !== '';

  const resetFilters = () => {
    setVisibility('all');
    setSearch('');
  };

  const handleShare = async () => {
    if (!shareTarget || !couple) return;
    setSharing(true);
    try {
      await updateWishVisibility(shareTarget.id, 'shared');
      await queryClient.invalidateQueries({ queryKey: wishesQueryKey(couple.id) });
      showToast({
        title: 'Желание открыто партнёру',
        description: partner
          ? `${partnerName} теперь видит его и может комментировать.`
          : 'Партнёр увидит его, как только присоединится к паре.',
        tone: 'success',
      });
      setShareTarget(null);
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

  return (
    <div>
      <PageHeader
        eyebrow="Твоё"
        title="Мои"
        titleAccent="желания"
        subtitle={
          myWishes.length > 0
            ? `${myWishes.length} ${pluralize(myWishes.length, ['желание', 'желания', 'желаний'])} · ${myPersonalWishes.length} ${pluralize(myPersonalWishes.length, ['личное', 'личных', 'личных'])} · ${sharedMineCount} ${pluralize(sharedMineCount, ['общее', 'общих', 'общих'])}`
            : 'Личные и общие желания, которые создал(а) ты'
        }
        actions={
          <Button
            size="icon"
            className="btn-brand ring-gradient"
            onClick={() => openCreateWish()}
            aria-label="Добавить желание"
            leftIcon={<Plus className="size-5" strokeWidth={2.4} aria-hidden />}
          />
        }
      />

      <SegmentedControl
        options={SCOPE_OPTIONS}
        value="mine"
        ariaLabel="Чьи желания показать"
        onChange={(next) => {
          if (next === 'shared') navigate('/app/wishes');
        }}
        className="mb-4"
      />

      <div className="glass-soft space-y-3 rounded-[1.75rem] p-3">
        <div className="surface-inset flex min-h-[3.1rem] items-center gap-2.5 rounded-[1.15rem] px-3.5 transition focus-within:border-pink-300/45 focus-within:bg-white/[0.07] focus-within:shadow-[0_0_0_4px_rgba(244,63,142,0.11)]">
          <Search className="size-[18px] shrink-0 text-pink-200/60" aria-hidden />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Поиск желаний…"
            aria-label="Поиск среди моих желаний"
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

        <SegmentedControl
          options={visibilityOptions}
          value={visibility}
          onChange={setVisibility}
          ariaLabel="Фильтр по видимости"
          size="sm"
        />
        {myPersonalWishes.length > 0 ? (
          <p className="flex items-start gap-2 px-1 text-[11px] leading-relaxed text-white/42">
            <Lock className="mt-0.5 size-3.5 shrink-0 text-pink-200/70" aria-hidden />
            Личные желания видит только автор. Кнопка «Открыть партнёру» сделает желание общим.
          </p>
        ) : null}
      </div>

      <div className="mt-4">
        {wishesQuery.isLoading ? (
          <div className="space-y-2">
            <WishRowSkeleton />
            <WishRowSkeleton />
            <WishRowSkeleton />
          </div>
        ) : wishesQuery.isError ? (
          <ErrorState
            description={getErrorMessage(wishesQuery.error)}
            onRetry={() => void wishesQuery.refetch()}
          />
        ) : myWishes.length === 0 ? (
          <EmptyState
            compact
            icon={Sparkles}
            title="У тебя пока нет желаний"
            description="Запиши то, чего хочется: маленькую радость, большое приключение или что-то, о чём пока знаешь только ты."
            action={
              <Button
                fullWidth
                onClick={() => openCreateWish()}
                leftIcon={<Plus className="size-[18px]" aria-hidden />}
              >
                Создать желание
              </Button>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            compact
            icon={SearchX}
            title="Ничего не нашлось"
            description="Среди твоих желаний нет подходящих под фильтр. Попробуй изменить запрос или сбросить фильтры."
            action={
              <Button variant="secondary" fullWidth onClick={resetFilters}>
                Сбросить фильтры
              </Button>
            }
          />
        ) : (
          <>
            {filteredActive ? (
              <p className="mb-3 px-1 text-xs text-white/45">
                Показано: {filtered.length} {pluralize(filtered.length, ['желание', 'желания', 'желаний'])}
              </p>
            ) : null}
            <div className="space-y-2">
              {filtered.map((wish) => (
                <WishCompactRow
                  key={wish.id}
                  wish={wish}
                  showVisibility
                  footerAction={
                    wish.visibility === 'personal' ? (
                      <Button
                        variant="soft"
                        size="sm"
                        fullWidth
                        onClick={() => setShareTarget(wish)}
                        leftIcon={<Share2 className="size-3.5" aria-hidden />}
                        className="min-h-9 border-white/[0.08] bg-white/[0.035] text-xs hover:border-pink-300/25 hover:bg-white/[0.07]"
                      >
                        Открыть партнёру
                      </Button>
                    ) : undefined
                  }
                />
              ))}
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={shareTarget !== null}
        onClose={() => {
          if (!sharing) setShareTarget(null);
        }}
        onConfirm={() => void handleShare()}
        loading={sharing}
        tone="primary"
        title="Открыть желание партнёру?"
        confirmLabel="Открыть партнёру"
        description={
          <>
            Желание <span className="font-semibold text-white">«{shareTarget?.title ?? ''}»</span>{' '}
            станет общим: {partner ? `${partnerName} увидит его` : 'партнёр увидит его, когда присоединится к паре'},
            сможет ставить реакции, комментировать и менять статус. Вернуть личную видимость
            потом будет нельзя.
          </>
        }
      />
    </div>
  );
}
