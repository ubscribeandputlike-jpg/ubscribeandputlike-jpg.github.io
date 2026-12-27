import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, Users } from 'lucide-react';
import type { Wish } from '../types';
import { useAppData } from '../hooks/useAppData';
import { getErrorMessage } from '../lib/errors';
import { formatDate } from '../lib/format';
import { cn, pluralize } from '../lib/utils';
import { WishCard } from '../components/WishCard';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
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

  const memoryPhotos = useMemo(
    () =>
      sharedDone
        .map((wish) => wish.photos.find((photo) => photo.url)?.url ?? null)
        .filter((url): url is string => Boolean(url))
        .slice(0, 3),
    [sharedDone],
  );

  const current = scope === 'shared' ? sharedDone : myDone;

  return (
    <div>
      <PageHeader
        eyebrow="Копилка сбывшегося"
        title="Исполнено"
        subtitle="Мечты, которые уже стали воспоминаниями. Отметьте желание статусом «Исполнено» — оно появится здесь."
      />

      <section className="ring-gradient relative mb-5 overflow-hidden rounded-[2rem] border border-emerald-200/[0.14] bg-[#0c1220]/80 p-5 shadow-[0_34px_74px_-40px_rgba(45,212,191,0.45)] backdrop-blur-2xl">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_85%_at_0%_0%,rgba(16,185,129,0.36),transparent_58%),radial-gradient(80%_70%_at_100%_0%,rgba(124,58,237,0.34),transparent_60%),radial-gradient(70%_60%_at_50%_115%,rgba(244,63,142,0.16),transparent_65%)]"
          aria-hidden="true"
        />
        <div className="relative flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow flex items-center gap-2 text-emerald-100/70">
              <span
                className="h-px w-4 bg-gradient-to-r from-emerald-300/80 to-transparent"
                aria-hidden="true"
              />
              Копилка сбывшегося
            </p>
            <div className="mt-2.5 flex items-end gap-2.5">
              <span className="text-gradient font-display text-[3.4rem] font-semibold italic leading-[0.85]">
                {sharedDone.length}
              </span>
              <p className="max-w-[10.5rem] pb-1 text-[13px] font-medium leading-snug text-white/62">
                {pluralize(sharedDone.length, ['мечта уже сбылась', 'мечты уже сбылись', 'мечт уже сбылось'])}
              </p>
            </div>
          </div>

          {memoryPhotos.length > 0 ? (
            <div className="flex shrink-0 items-center -space-x-3 pr-1" aria-hidden="true">
              {memoryPhotos.map((url, index) => (
                <img
                  key={url}
                  src={url}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className={cn(
                    'relative size-[3.6rem] rounded-[1.1rem] border-2 border-white/25 object-cover shadow-[0_14px_28px_-10px_rgba(0,0,0,0.85)]',
                    index === 0 && '-rotate-6',
                    index === 1 && 'z-10 -translate-y-1.5 rotate-2',
                    index === 2 && 'z-20 hidden rotate-6 min-[380px]:block',
                  )}
                />
              ))}
            </div>
          ) : (
            <span className="relative flex size-14 shrink-0 items-center justify-center rounded-[1.25rem] border border-white/20 bg-gradient-to-br from-emerald-400/80 via-teal-500/75 to-cyan-500/70 text-white shadow-[0_18px_36px_-14px_rgba(16,185,129,0.85)]">
              <span
                className="absolute inset-0 animate-glow rounded-[1.25rem] bg-emerald-400/50 blur-xl"
                aria-hidden="true"
              />
              <CheckCircle2 className="relative size-7" strokeWidth={2} aria-hidden />
            </span>
          )}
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
        <ErrorState
          description={getErrorMessage(wishesQuery.error)}
          onRetry={() => void wishesQuery.refetch()}
        />
      ) : current.length === 0 ? (
        <EmptyState
          compact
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
        <>
          <div className="space-y-3.5">
            {current.map((wish) => (
              <WishCard
                key={wish.id}
                wish={wish}
                showVisibility={scope === 'mine'}
                footerClassName="border-emerald-300/10 bg-emerald-400/[0.055]"
                footerAction={
                  <p className="flex items-center gap-2.5 text-xs font-semibold text-emerald-50/85">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-emerald-300/20 bg-emerald-400/15 text-emerald-200">
                      <CheckCircle2 className="size-3.5" aria-hidden />
                    </span>
                    {wish.completed_at
                      ? `Сбылось ${formatDate(wish.completed_at)}`
                      : 'Отмечено исполненным'}
                  </p>
                }
              />
            ))}
          </div>

          <div className="mt-7 flex flex-col items-center gap-2.5 px-6 text-center">
            <span
              className="h-px w-12 bg-gradient-to-r from-transparent via-pink-300/45 to-transparent"
              aria-hidden="true"
            />
            <p className="font-display text-sm italic leading-snug text-white/38">
              Каждое исполненное желание — ещё одна глава вашей истории
            </p>
          </div>
        </>
      )}
    </div>
  );
}
