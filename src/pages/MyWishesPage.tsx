import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Lock, Plus, RefreshCw, Search, SearchX, Share2, Sparkles, Users, X } from 'lucide-react';
import type { Visibility, Wish } from '../types';
import { useToast } from '../context/ToastContext';
import { useAppData, useAppShell } from '../hooks/useAppData';
import { wishesQueryKey } from '../hooks/useWishes';
import { updateWishVisibility } from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import { pluralize } from '../lib/utils';
import { WishCard } from '../components/WishCard';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { WishCardSkeleton } from '../components/ui/Skeleton';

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
        title="Мои желания"
        subtitle={
          myWishes.length > 0
            ? `${myWishes.length} ${pluralize(myWishes.length, ['желание', 'желания', 'желаний'])}: ${myPersonalWishes.length} ${pluralize(myPersonalWishes.length, ['личное', 'личных', 'личных'])} и ${sharedMineCount} ${pluralize(sharedMineCount, ['общее', 'общих', 'общих'])}`
            : 'Личные и общие желания, которые создал(а) ты'
        }
        actions={
          <Button
            size="icon"
            onClick={() => openCreateWish()}
            aria-label="Добавить желание"
            leftIcon={<Plus className="size-5" strokeWidth={2.3} aria-hidden />}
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

      <div className="mb-4 flex items-start gap-3 rounded-2xl border border-white/8 bg-white/[0.04] px-4 py-3">
        <Lock className="mt-0.5 size-4 shrink-0 text-pink-200/80" aria-hidden />
        <p className="text-xs leading-relaxed text-white/50">
          Личные желания видит только автор. Когда будешь готов(а) — нажми «Открыть партнёру»: желание
          появится в общих, и партнёр сможет его комментировать.
        </p>
      </div>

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
            placeholder="Поиск среди моих желаний…"
            aria-label="Поиск среди моих желаний"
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
        <SegmentedControl
          options={visibilityOptions}
          value={visibility}
          onChange={setVisibility}
          ariaLabel="Фильтр по видимости"
          size="sm"
        />
      </div>

      <div className="mt-5">
        {wishesQuery.isLoading ? (
          <div className="space-y-3.5">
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
        ) : myWishes.length === 0 ? (
          <EmptyState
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
              <p className="mb-3 text-xs text-white/45">
                Показано: {filtered.length} {pluralize(filtered.length, ['желание', 'желания', 'желаний'])}
              </p>
            ) : null}
            <div className="space-y-3.5">
              {filtered.map((wish) => (
                <WishCard
                  key={wish.id}
                  wish={wish}
                  showVisibility
                  footerAction={
                    wish.visibility === 'personal' ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        fullWidth
                        onClick={() => setShareTarget(wish)}
                        leftIcon={<Share2 className="size-4" aria-hidden />}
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
