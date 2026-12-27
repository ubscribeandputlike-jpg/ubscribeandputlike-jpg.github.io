import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, RefreshCw, Users } from 'lucide-react';
import type { Wish } from '../types';
import { useAppData } from '../hooks/useAppData';
import { getErrorMessage } from '../lib/errors';
import { formatDate } from '../lib/format';
import { pluralize } from '../lib/utils';
import { WishCard } from '../components/WishCard';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { WishCardSkeleton } from '../components/ui/Skeleton';

type Scope = 'shared' | 'mine';

const SCOPE_OPTIONS: Array<{ value: Scope; label: string; icon: typeof Users }> = [
  { value: 'shared', label: 'Наши', icon: Users },
  { value: 'mine', label: 'Мои', icon: Lock },
];

function completedTime(wish: Wish): number {
  return new Date(wish.completed_at ?? wish.updated_at).getTime();
}

export function CompletedPage() {
  const { user, sharedWishes, wishes, wishesQuery } = useAppData();
  const navigate = useNavigate();
  const [scope, setScope] = useState<Scope>('shared');

  const sharedDone = useMemo(
    () =>
      sharedWishes
        .filter((wish) => wish.status === 'done')
        .sort((a, b) => completedTime(b) - completedTime(a)),
    [sharedWishes],
  );

  const myDone = useMemo(
    () =>
      wishes
        .filter((wish) => wish.author_id === user?.id && wish.status === 'done')
        .sort((a, b) => completedTime(b) - completedTime(a)),
    [wishes, user?.id],
  );

  const current = scope === 'shared' ? sharedDone : myDone;

  return (
    <div>
      <PageHeader
        eyebrow="Копилка сбывшегося"
        title="Исполнено"
        subtitle="Мечты, которые уже стали воспоминаниями"
      />

      <section className="relative mb-5 overflow-hidden rounded-[1.85rem] border border-emerald-300/15 bg-gradient-to-br from-emerald-500/20 via-[#0d1418]/80 to-violet-600/20 p-5 shadow-[0_28px_70px_-40px_rgba(16,185,129,0.6)] backdrop-blur-xl">
        <div
          className="pointer-events-none absolute -right-10 -top-12 size-40 rounded-full bg-emerald-400/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-14 -left-8 size-36 rounded-full bg-violet-500/25 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-100/65">
              Ваша коллекция
            </p>
            <div className="mt-2 flex items-end gap-2.5">
              <span className="font-display text-[3.4rem] font-semibold italic leading-none text-gradient">
                {sharedDone.length}
              </span>
              <p className="max-w-[12rem] pb-1.5 text-[13px] font-medium leading-snug text-white/60">
                {pluralize(sharedDone.length, ['мечта уже сбылась', 'мечты уже сбылись', 'мечт уже сбылось'])}
              </p>
            </div>
            <p className="mt-2.5 max-w-[17rem] text-xs leading-relaxed text-white/45">
              Отмечайте исполненное статусом «Исполнено» — здесь сохранится дата, когда это случилось.
            </p>
          </div>
          <span className="flex size-14 shrink-0 items-center justify-center rounded-[1.25rem] border border-white/20 bg-gradient-to-br from-emerald-400/80 to-teal-500/80 text-white shadow-[0_18px_40px_-16px_rgba(16,185,129,0.9)]">
            <CheckCircle2 className="size-7" strokeWidth={2} aria-hidden />
          </span>
        </div>
      </section>

      <SegmentedControl
        options={SCOPE_OPTIONS}
        value={scope}
        onChange={setScope}
        ariaLabel="Чьи исполненные желания показать"
        className="mb-4"
      />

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
      ) : current.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={
            scope === 'shared'
              ? 'Пока ничего не исполнилось'
              : 'Среди твоих желаний пока нет исполненных'
          }
          description={
            scope === 'shared'
              ? 'Когда общее желание сбудется, откройте его и выберите статус «Исполнено». Оно появится здесь с датой исполнения.'
              : 'Откройте своё желание и переключите статус на «Исполнено» — оно попадёт в эту коллекцию.'
          }
          action={
            <Button variant="secondary" fullWidth onClick={() => navigate('/app/wishes')}>
              К желаниям
            </Button>
          }
        />
      ) : (
        <div className="space-y-3.5">
          {current.map((wish) => (
            <WishCard
              key={wish.id}
              wish={wish}
              showVisibility={scope === 'mine'}
              footerAction={
                <p className="flex items-center gap-2 text-xs font-medium text-emerald-100/80">
                  <CheckCircle2 className="size-4 shrink-0" aria-hidden />
                  {wish.completed_at
                    ? `Сбылось ${formatDate(wish.completed_at)}`
                    : 'Отмечено исполненным'}
                </p>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
