import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Inbox, Lock, Pencil, Plus, Sparkles, Users } from 'lucide-react';
import { useAppData, useAppShell } from '../hooks/useAppData';
import { coupleQueryKey } from '../hooks/useCouple';
import { wishesQueryKey } from '../hooks/useWishes';
import { getErrorMessage } from '../lib/errors';
import { pluralize } from '../lib/utils';
import { CategoryFormModal } from '../components/CategoryFormModal';
import { WishCompactRow } from '../components/WishCompactRow';
import { Button } from '../components/ui/Button';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { WishRowSkeleton } from '../components/ui/Skeleton';

type Scope = 'shared' | 'personal';

const SCOPE_OPTIONS: Array<{ value: Scope; label: string; icon: typeof Users }> = [
  { value: 'shared', label: 'Наши', icon: Users },
  { value: 'personal', label: 'Личные', icon: Lock },
];

export function CategoryPage() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, couple, categories, sharedWishes, myPersonalWishes, wishesQuery } = useAppData();
  const { openCreateWish } = useAppShell();

  const [scope, setScope] = useState<Scope>('shared');
  const [editOpen, setEditOpen] = useState(false);

  const category = categories.find((item) => item.id === categoryId) ?? null;

  const sharedInCategory = useMemo(
    () => sharedWishes.filter((wish) => wish.category_id === categoryId),
    [sharedWishes, categoryId],
  );
  const personalInCategory = useMemo(
    () => myPersonalWishes.filter((wish) => wish.category_id === categoryId),
    [myPersonalWishes, categoryId],
  );

  const nextSortOrder =
    categories.reduce((max, item) => Math.max(max, item.sort_order), 0) + 1;

  if (!category) {
    return (
      <div>
        <PageHeader eyebrow="Категория" title="Не найдена" backTo="/app/wishes" />
        <EmptyState
          icon={Inbox}
          title="Категория не найдена"
          description="Возможно, её удалили или ссылка устарела. Все желания по-прежнему доступны в общем списке."
          action={
            <Button fullWidth onClick={() => navigate('/app/wishes', { replace: true })}>
              К списку желаний
            </Button>
          }
        />
      </div>
    );
  }

  const current = scope === 'shared' ? sharedInCategory : personalInCategory;

  return (
    <div>
      <PageHeader
        eyebrow="Категория"
        backTo="/app/wishes"
        title={category.name}
        subtitle={
          category.description ||
          `${sharedInCategory.length} ${pluralize(sharedInCategory.length, ['общее желание', 'общих желания', 'общих желаний'])}${personalInCategory.length > 0 ? ` · ${personalInCategory.length} ${pluralize(personalInCategory.length, ['личное', 'личных', 'личных'])}` : ''}`
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setEditOpen(true)}
              aria-label="Изменить категорию"
              leftIcon={<Pencil className="size-[18px]" aria-hidden />}
            />
            <Button
              size="icon"
              className="btn-brand ring-gradient"
              onClick={() => openCreateWish({ categoryId: category.id })}
              aria-label="Добавить желание в эту категорию"
              leftIcon={<Plus className="size-5" strokeWidth={2.4} aria-hidden />}
            />
          </>
        }
      />

      <section className="glass-soft ring-gradient relative mb-4 flex items-center gap-3.5 overflow-hidden rounded-[1.75rem] p-3.5">
        <div
          className="pointer-events-none absolute -left-10 -top-14 size-40 rounded-full bg-pink-500/[0.14] blur-3xl"
          aria-hidden="true"
        />
        <CategoryIcon
          emoji={category.emoji}
          color={category.color}
          size="lg"
          className="relative"
        />
        <div className="relative min-w-0 flex-1">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-pink-100/55">
            В этой категории
          </p>
          <p className="mt-1 text-sm font-bold tracking-[-0.01em] text-white">
            {sharedInCategory.length}{' '}
            {pluralize(sharedInCategory.length, ['общее желание', 'общих желания', 'общих желаний'])}
          </p>
          <p className="mt-0.5 text-[11px] text-white/45">
            {personalInCategory.length > 0
              ? `и ${personalInCategory.length} ${pluralize(personalInCategory.length, ['личное', 'личных', 'личных'])} у тебя`
              : 'Личных желаний здесь пока нет'}
          </p>
        </div>
      </section>

      <SegmentedControl
        options={SCOPE_OPTIONS}
        value={scope}
        onChange={setScope}
        ariaLabel="Чьи желания в категории показать"
        className="mb-4"
      />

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
      ) : current.length === 0 ? (
        scope === 'shared' ? (
          <EmptyState
            compact
            icon={Sparkles}
            title="В этой категории пока пусто"
            description={`Добавьте первое общее желание в «${category.name}» — партнёр сразу его увидит.`}
            action={
              <Button
                fullWidth
                onClick={() => openCreateWish({ categoryId: category.id })}
                leftIcon={<Plus className="size-[18px]" aria-hidden />}
              >
                Добавить в «{category.name}»
              </Button>
            }
          />
        ) : (
          <EmptyState
            compact
            icon={Lock}
            title="Личных желаний здесь нет"
            description="Личные желания видит только автор. Добавьте то, что пока хочется сохранить только для себя."
            action={
              <Button
                variant="secondary"
                fullWidth
                onClick={() => openCreateWish({ categoryId: category.id })}
                leftIcon={<Plus className="size-[18px]" aria-hidden />}
              >
                Добавить личное желание
              </Button>
            }
          />
        )
      ) : (
        <div className="space-y-2">
          {current.map((wish) => (
            <WishCompactRow key={wish.id} wish={wish} />
          ))}
        </div>
      )}

      {editOpen ? (
        <CategoryFormModal
          key={category.id}
          open
          onClose={() => setEditOpen(false)}
          coupleId={category.couple_id}
          category={category}
          nextSortOrder={nextSortOrder}
          onSaved={() => {
            setEditOpen(false);
            void queryClient.invalidateQueries({ queryKey: coupleQueryKey(user?.id) });
            if (couple) {
              void queryClient.invalidateQueries({ queryKey: wishesQueryKey(couple.id) });
            }
          }}
        />
      ) : null}
    </div>
  );
}
