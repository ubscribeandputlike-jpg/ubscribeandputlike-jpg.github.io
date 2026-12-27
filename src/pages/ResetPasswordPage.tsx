import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Check, Eye, EyeOff, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../lib/errors';
import { supabase } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { Logo } from '../components/ui/Logo';
import { SplashScreen } from '../components/ui/SplashScreen';

export function ResetPasswordPage() {
  const { session, loading, updatePassword } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const code = searchParams.get('code');

  const [checking, setChecking] = useState(true);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const {
          data: { session: existing },
        } = await supabase.auth.getSession();
        if (existing) return;

        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) {
            const {
              data: { session: after },
            } = await supabase.auth.getSession();
            if (!after) throw exchangeError;
          }
        }
      } catch (recoveryError) {
        if (active) setCheckError(getErrorMessage(recoveryError));
      } finally {
        if (active) setChecking(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [code]);

  if (loading || checking) return <SplashScreen label="Проверяем ссылку…" />;

  const sessionReady = Boolean(session) && !checkError;

  if (!sessionReady) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
        <div className="glass rounded-[1.9rem] p-6 text-center">
          <Logo className="justify-center" compact />
          <span className="mx-auto mb-4 mt-6 flex size-16 items-center justify-center rounded-[1.4rem] border border-amber-300/20 bg-amber-500/12 text-amber-200">
            <AlertTriangle className="size-7" aria-hidden />
          </span>
          <h1 className="text-lg font-bold text-white">Ссылка для смены пароля недействительна</h1>
          <p className="mt-2 text-sm leading-relaxed text-white/55">
            {checkError ??
              'Ссылка истекла или уже была использована. Запросите новое письмо для восстановления пароля.'}
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <Button onClick={() => navigate('/auth?mode=forgot', { replace: true })}>
              Запросить новую ссылку
            </Button>
            <Button
              variant="ghost"
              leftIcon={<ArrowLeft className="size-4" aria-hidden />}
              onClick={() => navigate('/auth', { replace: true })}
            >
              Ко входу
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);

    if (password.length < 6) {
      setError('Пароль должен содержать минимум 6 символов.');
      return;
    }
    if (password !== confirm) {
      setError('Пароли не совпадают.');
      return;
    }

    setSubmitting(true);
    try {
      await updatePassword(password);
      showToast({
        title: 'Пароль обновлён',
        description: 'Теперь входите с новым паролем.',
        tone: 'success',
      });
      navigate('/app', { replace: true });
    } catch (updateError) {
      setError(getErrorMessage(updateError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-6 text-center">
        <Logo className="justify-center" />
        <h1 className="mt-7 font-display text-[2.2rem] font-semibold leading-tight tracking-[-0.02em] text-white">
          Новый <span className="text-gradient-pink italic">пароль</span>
        </h1>
        <p className="mx-auto mt-2.5 max-w-xs text-sm leading-relaxed text-white/52">
          Придумайте пароль, который вы ещё не использовали в US TWO.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="glass space-y-4 rounded-[1.9rem] p-5 sm:p-6">
        <div>
          <label htmlFor="new-password" className="mb-2 block text-[13px] font-semibold text-white/80">
            Новый пароль
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-white/35"
              aria-hidden
            />
            <input
              id="new-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Минимум 6 символов"
              autoComplete="new-password"
              className="glass-input min-h-12 pl-11 pr-12 text-base"
              enterKeyHint="next"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="pressable absolute right-1.5 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-xl text-white/40 transition hover:bg-white/6 hover:text-white/80"
              aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
            >
              {showPassword ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="confirm-password" className="mb-2 block text-[13px] font-semibold text-white/80">
            Повторите пароль
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-white/35"
              aria-hidden
            />
            <input
              id="confirm-password"
              type={showPassword ? 'text' : 'password'}
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              placeholder="Ещё раз"
              autoComplete="new-password"
              className="glass-input min-h-12 pl-11 pr-4 text-base"
              enterKeyHint="go"
            />
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100"
          >
            {error}
          </p>
        ) : null}

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={submitting}
          leftIcon={<Check className="size-4" aria-hidden />}
        >
          Сохранить новый пароль
        </Button>
      </form>
    </div>
  );
}
