import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  HeartHandshake,
  KeyRound,
  LogOut,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { coupleQueryKey, useCoupleContext } from '../hooks/useCouple';
import { createCouple, joinCouple } from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import {
  clearPendingInvite,
  getPendingInvite,
  isValidInviteCode,
  normalizeInviteCode,
} from '../lib/invite';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Logo } from '../components/ui/Logo';
import { SplashScreen } from '../components/ui/SplashScreen';

export function OnboardingPage() {
  const { user, profile, signOut } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const coupleQuery = useCoupleContext();

  const [coupleName, setCoupleName] = useState('Наша история');
  const [code, setCode] = useState(() => getPendingInvite() ?? '');
  const [pendingInvite] = useState<string | null>(() => getPendingInvite());
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);

  if (coupleQuery.isLoading) return <SplashScreen label="Проверяем вашу пару…" />;

  if (coupleQuery.isError) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
        <div className="glass rounded-[1.9rem] p-6 text-center">
          <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl border border-rose-300/20 bg-rose-500/12 text-rose-200">
            <AlertTriangle className="size-6" aria-hidden />
          </span>
          <h1 className="text-lg font-bold text-white">Не удалось загрузить данные</h1>
          <p className="mt-2 text-sm leading-relaxed text-white/55">
            {getErrorMessage(coupleQuery.error)}
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <Button onClick={() => void coupleQuery.refetch()}>Повторить</Button>
            <Button variant="ghost" onClick={() => void signOut().catch(() => undefined)}>
              Выйти из аккаунта
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (coupleQuery.data) return <Navigate to="/app" replace />;
  if (!user || !profile) return <SplashScreen label="Открываем профиль…" />;

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setCreateError(null);
    setJoinError(null);

    const cleanName = coupleName.trim();
    if (cleanName.length > 80) {
      setCreateError('Название пары — не длиннее 80 символов.');
      return;
    }

    setBusy('create');
    try {
      await createCouple(cleanName || 'Наша история');
      await queryClient.invalidateQueries({ queryKey: coupleQueryKey(user.id) });
      showToast({
        title: 'Пара создана ✨',
        description: 'Теперь пригласите партнёра по коду или ссылке.',
        tone: 'success',
      });
      navigate('/app', { replace: true });
    } catch (error) {
      setCreateError(getErrorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const handleJoin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setJoinError(null);
    setCreateError(null);

    if (!isValidInviteCode(code)) {
      setJoinError('Введите код из 8 символов. Похожих символов I, O, 0 и 1 в коде не бывает.');
      return;
    }

    setBusy('join');
    try {
      await joinCouple(code);
      clearPendingInvite();
      await queryClient.invalidateQueries({ queryKey: coupleQueryKey(user.id) });
      showToast({
        title: 'Вы теперь вместе 💞',
        description: 'Приглашение принято. Добро пожаловать в вашу общую историю.',
        tone: 'success',
      });
      navigate('/app', { replace: true });
    } catch (error) {
      setJoinError(getErrorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-12 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between">
        <Logo compact />
        <button
          type="button"
          onClick={() => {
            void signOut().catch(() => undefined);
          }}
          className="pressable inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-white/40 transition hover:bg-white/6 hover:text-white/75"
        >
          <LogOut className="size-4" aria-hidden />
          Выйти
        </button>
      </header>

      <div className="mt-8 text-center">
        <div className="relative mx-auto w-fit">
          <span
            className="absolute -inset-2 animate-glow rounded-[1.9rem] bg-gradient-to-br from-violet-500/50 to-pink-500/45 blur-2xl"
            aria-hidden="true"
          />
          <Avatar
            emoji={profile.avatar_emoji}
            color={profile.avatar_color}
            size="xl"
            className="relative"
          />
        </div>
        <p className="eyebrow mt-5 flex items-center justify-center gap-2">
          <span
            className="size-1.5 rounded-full bg-gradient-to-r from-violet-400 to-pink-400 shadow-[0_0_10px_rgba(244,63,142,0.85)]"
            aria-hidden="true"
          />
          Добро пожаловать в US TWO
        </p>
        <h1 className="mt-2.5 font-display text-[2.4rem] font-semibold leading-[1.06] tracking-[-0.025em] text-white">
          Привет, <span className="text-gradient-pink italic">{profile.display_name}</span>
        </h1>
        <p className="mx-auto mt-3.5 max-w-sm text-sm leading-relaxed text-white/52">
          Здесь начинается ваша общая история желаний. Создайте пару и пригласите партнёра — или
          присоединитесь по коду, который вам прислали.
        </p>
      </div>

      {pendingInvite ? (
        <div className="ring-gradient mt-6 flex items-start gap-3 overflow-hidden rounded-[1.5rem] border border-pink-300/20 bg-gradient-to-br from-violet-500/[0.18] via-white/[0.03] to-pink-500/[0.14] px-4 py-3.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[0.85rem] border border-white/12 bg-white/[0.07] text-pink-100">
            <HeartHandshake className="size-4" aria-hidden />
          </span>
          <p className="pt-0.5 text-xs leading-relaxed text-white/65">
            Вас приглашают в пару по коду{' '}
            <span className="font-mono font-bold tracking-[0.16em] text-pink-100">{pendingInvite}</span>.
            Он уже подставлен в форму ниже — осталось нажать «Присоединиться».
          </p>
        </div>
      ) : null}

      <div className="mt-6 space-y-4">
        {/* Создать пару */}
        <form onSubmit={handleCreate} noValidate className="glass ring-gradient rounded-[2.05rem] p-5">
          <div className="flex items-start gap-3.5">
            <span className="btn-brand flex size-12 shrink-0 items-center justify-center rounded-[1.15rem] border border-white/20 text-white">
              <Plus className="size-6" strokeWidth={2.4} aria-hidden />
            </span>
            <div className="min-w-0 pt-0.5">
              <h2 className="text-base font-bold tracking-[-0.01em] text-white">Создать нашу пару</h2>
              <p className="mt-1 text-xs leading-relaxed text-white/48">
                Вы придумываете название, получаете код и отправляете его партнёру.
              </p>
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="couple-name" className="mb-2 block text-[13px] font-semibold text-white/82">
              Название пары
            </label>
            <input
              id="couple-name"
              type="text"
              value={coupleName}
              onChange={(event) => setCoupleName(event.target.value)}
              maxLength={80}
              placeholder="Наша история"
              className="glass-input min-h-[3.25rem] px-4 text-base font-medium"
              autoComplete="off"
              disabled={busy !== null}
            />
          </div>

          {createError ? (
            <p role="alert" className="error-banner mt-3">
              {createError}
            </p>
          ) : null}

          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={busy === 'create'}
            disabled={busy !== null}
            className="btn-brand ring-gradient mt-4"
            leftIcon={<Sparkles className="size-[18px]" aria-hidden />}
          >
            Создать нашу пару
          </Button>
        </form>

        <div className="flex items-center gap-3 px-2">
          <span className="divider flex-1" />
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/30">или</span>
          <span className="divider flex-1" />
        </div>

        {/* Присоединиться */}
        <form onSubmit={handleJoin} noValidate className="glass ring-gradient rounded-[2.05rem] p-5">
          <div className="flex items-start gap-3.5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-[1.15rem] border border-white/12 bg-gradient-to-br from-violet-500/[0.28] to-pink-500/[0.22] text-pink-50">
              <KeyRound className="size-6" strokeWidth={1.9} aria-hidden />
            </span>
            <div className="min-w-0 pt-0.5">
              <h2 className="text-base font-bold tracking-[-0.01em] text-white">Присоединиться по коду</h2>
              <p className="mt-1 text-xs leading-relaxed text-white/48">
                Если партнёр уже создал пару, введите 8-символьный код приглашения.
              </p>
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="onboarding-code" className="mb-2 block text-[13px] font-semibold text-white/82">
              Код приглашения
            </label>
            <input
              id="onboarding-code"
              type="text"
              value={code}
              onChange={(event) => {
                setCode(normalizeInviteCode(event.target.value));
                setJoinError(null);
              }}
              maxLength={8}
              placeholder="ABCD2345"
              autoCapitalize="characters"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              disabled={busy !== null}
              className="glass-input min-h-14 px-4 text-center font-mono text-xl font-bold uppercase tracking-[0.28em] placeholder:text-white/20"
            />
          </div>

          {joinError ? (
            <p role="alert" className="error-banner mt-3">
              {joinError}
            </p>
          ) : null}

          <Button
            type="submit"
            variant="secondary"
            fullWidth
            size="lg"
            loading={busy === 'join'}
            disabled={busy !== null || !isValidInviteCode(code)}
            className="mt-4"
            leftIcon={<HeartHandshake className="size-[18px]" aria-hidden />}
          >
            Присоединиться
          </Button>
        </form>
      </div>
    </div>
  );
}
