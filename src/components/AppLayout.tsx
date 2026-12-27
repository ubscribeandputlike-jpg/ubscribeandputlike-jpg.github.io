import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCoupleContext } from '../hooks/useCouple';
import { useRealtimeSync } from '../hooks/useRealtimeSync';
import { wishesQueryKey } from '../hooks/useWishes';
import { getErrorMessage } from '../lib/errors';
import { BottomNav } from './BottomNav';
import { NotificationsBridge } from './NotificationsBridge';
import { WishFormModal } from './WishFormModal';
import { Button } from './ui/Button';
import { SplashScreen } from './ui/SplashScreen';

export interface AppOutletContext {
  openCreateWish: (options?: { categoryId?: string | null }) => void;
}

interface CreateFormState {
  defaultCategoryId: string | null;
}

export function AppLayout() {
  const { user, profile, signOut } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const coupleQuery = useCoupleContext();

  const [formState, setFormState] = useState<CreateFormState | null>(null);
  const previousMemberCount = useRef<number | null>(null);

  const couple = coupleQuery.data?.couple ?? null;
  const members = coupleQuery.data?.members ?? [];
  const categories = coupleQuery.data?.categories ?? [];
  const memberCount = members.length;

  useRealtimeSync(couple?.id, user?.id);

  const openCreateWish = useCallback((options?: { categoryId?: string | null }) => {
    setFormState({ defaultCategoryId: options?.categoryId ?? null });
  }, []);

  // Сброс счётчика при смене пары.
  useEffect(() => {
    previousMemberCount.current = null;
  }, [couple?.id]);

  // Тост, когда второй участник присоединился по приглашению (в т.ч. в другой вкладке).
  useEffect(() => {
    if (!couple) return;
    if (previousMemberCount.current === 1 && memberCount === 2) {
      showToast({
        title: 'Вы теперь вместе 💞',
        description: 'Второй участник присоединился к вашей паре.',
        tone: 'success',
      });
    }
    previousMemberCount.current = memberCount;
  }, [couple, memberCount, showToast]);

  if (coupleQuery.isLoading) {
    return <SplashScreen label="Синхронизируем вашу пару…" />;
  }

  if (coupleQuery.isError) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-4 py-10">
        <div className="glass ring-gradient w-full max-w-md rounded-[2rem] p-6 text-center">
          <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-[1.25rem] border border-rose-300/20 bg-rose-500/12 text-rose-200">
            <AlertTriangle className="size-6" aria-hidden />
          </span>
          <h1 className="font-display text-[1.5rem] font-semibold text-white">Не удалось загрузить вашу пару</h1>
          <p className="mt-2 text-sm leading-relaxed text-white/55">
            {getErrorMessage(coupleQuery.error)}
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <Button onClick={() => void coupleQuery.refetch()}>Повторить</Button>
            <Button
              variant="ghost"
              leftIcon={<LogOut className="size-4" aria-hidden />}
              onClick={() => void signOut().catch(() => undefined)}
            >
              Выйти из аккаунта
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!couple) {
    return <Navigate to="/onboarding" replace />;
  }

  if (!user || !profile) {
    return <SplashScreen label="Открываем ваш профиль…" />;
  }

  const outletContext: AppOutletContext = { openCreateWish };

  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-[600px] sm:border-x sm:border-white/[0.05] sm:bg-[#07040f]/30 sm:shadow-[0_0_140px_rgba(0,0,0,0.55)]">
      <main className="relative z-10 px-4 pb-nav pt-[max(1.15rem,env(safe-area-inset-top))] sm:px-6">
        <div key={location.pathname} className="animate-page">
          <Outlet context={outletContext} />
        </div>
      </main>

      <BottomNav onCreate={() => openCreateWish()} />

      {formState ? (
        <WishFormModal
          open
          onClose={() => setFormState(null)}
          coupleId={couple.id}
          categories={categories}
          defaultCategoryId={formState.defaultCategoryId}
          defaultVisibility={profile.default_visibility}
          onSaved={(wishId) => {
            setFormState(null);
            void queryClient.invalidateQueries({ queryKey: wishesQueryKey(couple.id) });
            navigate(`/app/wish/${wishId}`);
          }}
        />
      ) : null}

      <NotificationsBridge userId={user.id} profile={profile} />
    </div>
  );
}
