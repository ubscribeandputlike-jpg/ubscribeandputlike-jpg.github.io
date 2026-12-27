import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowRight, HeartHandshake, KeyRound, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { coupleQueryKey, useCoupleContext } from '../hooks/useCouple';
import { joinCouple } from '../lib/api';
import { emailToLogin } from '../lib/auth';
import { getErrorMessage } from '../lib/errors';
import {
  clearPendingInvite,
  isValidInviteCode,
  normalizeInviteCode,
  setPendingInvite,
} from '../lib/invite';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Logo } from '../components/ui/Logo';
import { SplashScreen } from '../components/ui/SplashScreen';

function CodeInput({
  value,
  onChange,
  disabled,
  invalid,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
}) {
  return (
    <div>
      <label htmlFor="invite-code" className="mb-2 block text-[13px] font-semibold text-white/82">
        Код приглашения
      </label>
      <div className="relative">
        <KeyRound
          className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-pink-200/60"
          aria-hidden
        />
        <input
          id="invite-code"
          type="text"
          value={value}
          onChange={(event) => onChange(normalizeInviteCode(event.target.value))}
          placeholder="ABCD2345"
          maxLength={8}
          disabled={disabled}
          autoCapitalize="characters"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          className="glass-input min-h-14 pl-12 pr-4 font-mono text-xl font-bold uppercase tracking-[0.22em] placeholder:text-white/20 sm:tracking-[0.26em]"
          aria-invalid={invalid || undefined}
        />
      </div>
      {value.length > 0 && !isValidInviteCode(value) ? (
        <p className="mt-2 text-xs leading-relaxed text-amber-100/70">
          В коде 8 символов: заглавные латинские буквы и цифры. Похожих символов I, O, 0 и 1 в нём не
          бывает.
        </p>
      ) : null}
    </div>
  );
}

export function JoinPage() {
  const { code: codeParam } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { session, loading, profile } = useAuth();
  const coupleQuery = useCoupleContext();

  const [code, setCode] = useState(() => normalizeInviteCode(codeParam ?? ''));
  const [submitting, setSubmitting] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  useEffect(() => {
    const normalized = normalizeInviteCode(codeParam ?? '');
    setCode(normalized);
    setJoinError(null);
  }, [codeParam]);

  // Если пользователь уже в паре, старое приглашение из localStorage больше не нужно.
  useEffect(() => {
    if (session && coupleQuery.data) clearPendingInvite();
  }, [session, coupleQuery.data]);

  if (loading) return <SplashScreen label="Проверяем приглашение…" />;

  const valid = isValidInviteCode(code);

  const continueToAuth = (mode: 'login' | 'register') => {
    if (!valid) {
      setJoinError('Проверьте код приглашения — в нём 8 символов.');
      return;
    }
    setPendingInvite(code);
    navigate(`/auth?invite=${code}&mode=${mode}`);
  };

  const handleJoin = async () => {
    if (!session || !valid || submitting) return;
    setJoinError(null);
    setSubmitting(true);
    try {
      await joinCouple(code);
      clearPendingInvite();
      await queryClient.invalidateQueries({ queryKey: coupleQueryKey(session.user.id) });
      showToast({
        title: 'Вы теперь вместе 💞',
        description: 'Приглашение принято. Добро пожаловать в вашу общую историю.',
        tone: 'success',
      });
      navigate('/app', { replace: true });
    } catch (error) {
      setJoinError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  // -------------------------------------------------------------------------
  // Не авторизован: приглашение + кнопки входа/регистрации
  // -------------------------------------------------------------------------
  if (!session) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10 pt-[max(2rem,env(safe-area-inset-top))]">
        <div className="mb-6 text-center">
          <Logo className="justify-center" />
          <span className="relative mx-auto mt-7 flex size-16 items-center justify-center">
            <span
              className="absolute -inset-1.5 animate-glow rounded-[1.7rem] bg-gradient-to-br from-violet-500/50 to-pink-500/45 blur-xl"
              aria-hidden="true"
            />
            <span className="relative flex size-16 items-center justify-center rounded-[1.5rem] border border-white/20 bg-gradient-to-br from-violet-500/65 via-fuchsia-500/60 to-pink-500/65 text-white shadow-[0_22px_48px_-18px_rgba(244,63,142,0.9),inset_0_1px_0_rgba(255,255,255,0.3)]">
              <HeartHandshake className="size-8" aria-hidden />
            </span>
          </span>
          <h1 className="mt-6 font-display text-[2.35rem] font-semibold leading-[1.06] tracking-[-0.025em] text-white">
            Вас приглашают <span className="text-gradient-pink italic">в пару</span>
          </h1>
          <p className="mx-auto mt-3.5 max-w-sm text-sm leading-relaxed text-white/52">
            Ваш человек уже создал приватное пространство US TWO и ждёт вас. Создайте аккаунт с
            логином и паролем — почта не нужна — и присоединитесь к паре.
          </p>
        </div>

        <div className="glass ring-gradient space-y-4 rounded-[2.05rem] p-5 sm:p-6">
          <CodeInput
            value={code}
            onChange={(value) => {
              setCode(value);
              setJoinError(null);
            }}
            invalid={Boolean(joinError)}
          />

          {joinError ? (
            <p role="alert" className="error-banner">
              {joinError}
            </p>
          ) : null}

          <div className="flex flex-col gap-2.5">
            <Button
              size="lg"
              fullWidth
              className="btn-brand ring-gradient"
              onClick={() => continueToAuth('register')}
              leftIcon={<UserPlus className="size-5" aria-hidden />}
              rightIcon={<ArrowRight className="size-4" aria-hidden />}
            >
              Создать аккаунт и присоединиться
            </Button>
            <Button
              variant="secondary"
              size="lg"
              fullWidth
              onClick={() => continueToAuth('login')}
              leftIcon={<LogIn className="size-5" aria-hidden />}
            >
              У меня уже есть логин — войти
            </Button>
          </div>

          <p className="text-center text-[11px] leading-relaxed text-white/35">
            У каждого участника свой логин и пароль. Личные желания остаются видимыми только автору.
          </p>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Авторизован: проверяем, нет ли уже пары
  // -------------------------------------------------------------------------
  if (coupleQuery.isLoading) {
    return <SplashScreen label="Проверяем приглашение…" />;
  }

  if (coupleQuery.isError) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
        <div className="glass ring-gradient rounded-[2.05rem] p-6 text-center">
          <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-[1.25rem] border border-rose-300/20 bg-rose-500/12 text-rose-200">
            <AlertTriangle className="size-6" aria-hidden />
          </span>
          <h1 className="font-display text-[1.5rem] font-semibold text-white">Не удалось проверить приглашение</h1>
          <p className="mt-2 text-sm leading-relaxed text-white/55">
            {getErrorMessage(coupleQuery.error)}
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <Button onClick={() => void coupleQuery.refetch()}>Повторить</Button>
            <Button variant="ghost" onClick={() => navigate('/app')}>
              Перейти в приложение
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (coupleQuery.data) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
        <div className="mb-5 text-center">
          <Logo className="justify-center" />
        </div>
        <EmptyState
          icon={HeartHandshake}
          title="Вы уже состоите в паре"
          description="Один аккаунт может быть только в одной паре. Чтобы принять другое приглашение, сначала покиньте текущую пару в настройках."
          action={
            <Button fullWidth onClick={() => navigate('/app', { replace: true })}>
              Вернуться в приложение
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10 pt-[max(2rem,env(safe-area-inset-top))]">
      <div className="mb-6 text-center">
        <Logo className="justify-center" />
        <h1 className="mt-7 font-display text-[2.35rem] font-semibold leading-[1.06] tracking-[-0.025em] text-white">
          Остался один <span className="text-gradient-pink italic">шаг</span>
        </h1>
        <p className="mx-auto mt-3.5 max-w-sm text-sm leading-relaxed text-white/52">
          Вы вошли как{' '}
          <span className="font-semibold text-white/80">
            {profile?.display_name ?? emailToLogin(session.user.email)}
          </span>
          .
          Проверьте код и присоединяйтесь к паре.
        </p>
      </div>

      <div className="glass ring-gradient space-y-4 rounded-[2.05rem] p-5 sm:p-6">
        <div className="surface-inset flex items-start gap-3 rounded-[1.3rem] px-4 py-3.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[0.85rem] border border-white/10 bg-gradient-to-br from-violet-500/35 to-pink-500/30 text-pink-50">
            <HeartHandshake className="size-4" aria-hidden />
          </span>
          <p className="pt-0.5 text-xs leading-relaxed text-white/60">
            После присоединения вы увидите общие желания пары. Личные записи партнёра останутся для вас
            закрытыми.
          </p>
        </div>

        <CodeInput
          value={code}
          onChange={(value) => {
            setCode(value);
            setJoinError(null);
          }}
          disabled={submitting}
          invalid={Boolean(joinError)}
        />

        {joinError ? (
          <p role="alert" className="error-banner">
            {joinError}
          </p>
        ) : null}

        <Button
          size="lg"
          fullWidth
          className="btn-brand ring-gradient"
          onClick={() => void handleJoin()}
          loading={submitting}
          disabled={!valid}
          leftIcon={<HeartHandshake className="size-5" aria-hidden />}
        >
          Присоединиться к паре
        </Button>

        <button
          type="button"
          onClick={() => navigate('/onboarding', { replace: true })}
          disabled={submitting}
          className="pressable min-h-10 w-full rounded-xl text-center text-xs font-medium text-white/45 transition hover:text-white/75 disabled:opacity-50"
        >
          У меня другое приглашение или я хочу создать свою пару
        </button>
      </div>
    </div>
  );
}
