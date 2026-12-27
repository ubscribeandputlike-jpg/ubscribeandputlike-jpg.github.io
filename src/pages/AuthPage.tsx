import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { AtSign, Eye, EyeOff, HeartHandshake, Lock, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LOGIN_MAX_LENGTH, normalizeLogin, validateLogin } from '../lib/auth';
import { getErrorMessage } from '../lib/errors';
import {
  getPendingInvite,
  isValidInviteCode,
  normalizeInviteCode,
  setPendingInvite,
} from '../lib/invite';
import { cn } from '../lib/utils';
import { Button } from '../components/ui/Button';
import { Logo } from '../components/ui/Logo';
import { SplashScreen } from '../components/ui/SplashScreen';

type AuthMode = 'login' | 'register';

function targetAfterAuth(locationState: unknown): string {
  const state = locationState as { from?: { pathname?: string; search?: string } } | null;
  const from = state?.from;
  if (from?.pathname && from.pathname.startsWith('/app')) {
    return `${from.pathname}${from.search ?? ''}`;
  }
  return '/app';
}

export function AuthPage() {
  const { session, loading, signIn, signUp } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const inviteParam = normalizeInviteCode(searchParams.get('invite') ?? '');
  const modeParam = searchParams.get('mode');

  const [mode, setMode] = useState<AuthMode>(
    modeParam === 'register' || (!modeParam && isValidInviteCode(inviteParam))
      ? 'register'
      : 'login',
  );
  const [pendingInvite, setPendingInviteState] = useState<string | null>(() => {
    if (isValidInviteCode(inviteParam)) return inviteParam;
    return getPendingInvite();
  });

  const [displayName, setDisplayName] = useState('');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isValidInviteCode(inviteParam)) {
      setPendingInvite(inviteParam);
      setPendingInviteState(inviteParam);
      if (modeParam !== 'login') setMode('register');
    }
  }, [inviteParam, modeParam]);

  if (loading) return <SplashScreen label="Проверяем вход…" />;

  if (session) {
    const target = pendingInvite ? `/join/${pendingInvite}` : targetAfterAuth(location.state);
    return <Navigate to={target} replace />;
  }

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setPassword('');
    setShowPassword(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);

    const cleanLogin = normalizeLogin(login);
    if (!cleanLogin) {
      setError(mode === 'login' ? 'Введите логин.' : 'Придумайте логин.');
      return;
    }

    if (mode === 'register') {
      const loginError = validateLogin(cleanLogin);
      if (loginError) {
        setError(loginError);
        return;
      }
      const cleanName = displayName.trim();
      if (!cleanName) {
        setError('Напишите, как к вам обращаться.');
        return;
      }
      if (cleanName.length > 60) {
        setError('Имя должно быть не длиннее 60 символов.');
        return;
      }
      if (password.length < 6) {
        setError('Пароль должен содержать минимум 6 символов.');
        return;
      }
    } else if (!password) {
      setError('Введите пароль.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await signUp(cleanLogin, password, displayName.trim());
      } else {
        await signIn(cleanLogin, password);
      }
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  const title = mode === 'login' ? 'С возвращением' : 'Создайте аккаунт';
  const subtitle =
    mode === 'login'
      ? 'Войдите по логину и паролю — почта не нужна.'
      : 'Логин и пароль — без почты и писем. Второй участник присоединится к вашей паре по коду или ссылке.';

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 pb-10 pt-[max(2rem,env(safe-area-inset-top))]">
      <div className="mb-7 text-center">
        <div className="relative mx-auto w-fit">
          <span
            className="absolute inset-0 -m-3 animate-glow rounded-[1.8rem] bg-gradient-to-br from-violet-500/45 to-pink-500/40 blur-2xl"
            aria-hidden="true"
          />
          <Logo className="relative justify-center" />
        </div>
        <h1 className="mt-8 font-display text-[2.7rem] font-semibold leading-[1.02] tracking-[-0.025em] text-white">
          Мечтайте.
          <br />
          <span className="text-gradient-pink italic">Вдвоём.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-[19rem] text-sm leading-relaxed text-white/52">
          Тихий уголок для ваших желаний, фантазий и планов — только для вас двоих.
        </p>
      </div>

      {pendingInvite ? (
        <div className="ring-gradient mb-3.5 flex items-start gap-3 overflow-hidden rounded-[1.5rem] border border-pink-300/20 bg-gradient-to-br from-violet-500/[0.18] via-white/[0.03] to-pink-500/[0.14] px-4 py-3.5">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-[0.85rem] border border-white/12 bg-white/[0.07] text-pink-100">
            <HeartHandshake className="size-4" aria-hidden />
          </span>
          <div className="min-w-0 text-xs leading-relaxed text-white/70">
            <p className="font-bold text-white">Вас приглашают в пару</p>
            <p className="mt-0.5">
              Код{' '}
              <span className="font-mono font-bold tracking-[0.16em] text-pink-100">
                {pendingInvite}
              </span>
              . Создайте аккаунт с логином и паролем или войдите — и сразу присоединитесь к паре.
            </p>
          </div>
        </div>
      ) : null}

      <div className="glass ring-gradient rounded-[2.1rem] p-5 sm:p-6">
        <div className="surface-inset mb-5 grid grid-cols-2 gap-1 rounded-[1.3rem] p-1">
          {(['login', 'register'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => switchMode(item)}
              className={cn(
                'pressable min-h-11 rounded-[1rem] text-[13px] font-semibold transition-all duration-300',
                mode === item
                  ? 'btn-brand border border-white/15 text-white'
                  : 'text-white/48 hover:bg-white/[0.05] hover:text-white/80',
              )}
            >
              {item === 'login' ? 'Вход' : 'Регистрация'}
            </button>
          ))}
        </div>

        <div className="mb-5">
          <h2 className="font-display text-[1.5rem] font-semibold leading-tight tracking-[-0.02em] text-white">
            {title}
          </h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-white/50">{subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {mode === 'register' ? (
            <div>
              <label htmlFor="auth-name" className="mb-2 block text-[13px] font-semibold text-white/80">
                Как тебя зовут?
              </label>
              <div className="relative">
                <User
                  className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-white/35"
                  aria-hidden
                />
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="Имя или ник — его увидит партнёр"
                  autoComplete="given-name"
                  maxLength={60}
                  className="glass-input min-h-[3.25rem] pl-11 pr-4 text-base"
                  enterKeyHint="next"
                />
              </div>
            </div>
          ) : null}

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label htmlFor="auth-login" className="text-[13px] font-semibold text-white/80">
                Логин
              </label>
              {mode === 'register' ? (
                <span className="text-[11px] text-white/35">
                  латиница, цифры, 3–{LOGIN_MAX_LENGTH} символа
                </span>
              ) : null}
            </div>
            <div className="relative">
              <AtSign
                className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-white/35"
                aria-hidden
              />
              <input
                id="auth-login"
                name="username"
                type="text"
                value={login}
                onChange={(event) => setLogin(event.target.value)}
                placeholder="например, anton"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={LOGIN_MAX_LENGTH}
                className="glass-input min-h-[3.25rem] pl-11 pr-4 text-base"
                enterKeyHint="next"
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label htmlFor="auth-password" className="text-[13px] font-semibold text-white/80">
                Пароль
              </label>
              {mode === 'register' ? (
                <span className="text-[11px] text-white/35">минимум 6 символов</span>
              ) : null}
            </div>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-white/35"
                aria-hidden
              />
              <input
                id="auth-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={mode === 'register' ? 'Придумайте пароль' : 'Ваш пароль'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                className="glass-input min-h-[3.25rem] pl-11 pr-12 text-base"
                enterKeyHint="go"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="pressable absolute right-1.5 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-xl text-white/40 transition hover:bg-white/6 hover:text-white/80"
                aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
              >
                {showPassword ? (
                  <EyeOff className="size-[18px]" aria-hidden />
                ) : (
                  <Eye className="size-[18px]" aria-hidden />
                )}
              </button>
            </div>
          </div>

          {error ? (
            <p role="alert" className="error-banner">
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={submitting}
            className="btn-brand ring-gradient mt-1"
          >
            {mode === 'login' ? 'Войти' : 'Создать аккаунт'}
          </Button>
        </form>

        {mode === 'register' ? (
          <p className="mt-4 text-center text-[11px] leading-relaxed text-white/35">
            Логин и пароль — единственное, что нужно для входа. Почта не используется, письма не
            приходят. Пароль можно сменить в настройках.
          </p>
        ) : (
          <p className="mt-4 text-center text-[11px] leading-relaxed text-white/35">
            Нет аккаунта? Нажмите «Регистрация» выше. Если партнёр прислал ссылку-приглашение —
            откройте её, чтобы сразу присоединиться к паре.
          </p>
        )}
      </div>

      <div className="mt-5 flex justify-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.06] bg-white/[0.03] px-3.5 py-2 text-[11px] leading-none text-white/38">
          <ShieldCheck className="size-3.5 shrink-0 text-pink-200/60" aria-hidden />
          Приватность на уровне базы данных: Supabase RLS
        </span>
      </div>
    </div>
  );
}
