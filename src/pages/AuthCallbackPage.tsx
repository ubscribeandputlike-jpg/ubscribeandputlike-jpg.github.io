import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../lib/errors';
import { getPendingInvite } from '../lib/invite';
import { supabase } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { Logo } from '../components/ui/Logo';
import { SplashScreen } from '../components/ui/SplashScreen';

export function AuthCallbackPage() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const code = searchParams.get('code');
  const startedRef = useRef(false);

  const [exchanging, setExchanging] = useState(Boolean(code));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (startedRef.current || !code) return;
    startedRef.current = true;
    let active = true;

    (async () => {
      try {
        const {
          data: { session: existing },
        } = await supabase.auth.getSession();
        if (existing) return;

        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          const {
            data: { session: after },
          } = await supabase.auth.getSession();
          if (!after) throw exchangeError;
        }
      } catch (exchangeFailure) {
        if (active) setError(getErrorMessage(exchangeFailure));
      } finally {
        if (active) setExchanging(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [code]);

  useEffect(() => {
    if (session) {
      const pending = getPendingInvite();
      navigate(pending ? `/join/${pending}` : '/app', { replace: true });
      return;
    }

    if (loading || exchanging || error) return;

    // Нет сессии и нет кода — возможно, Supabase вернул токены в hash-части URL.
    // Даём клиенту Supabase время обработать hash, затем показываем ошибку.
    const timer = window.setTimeout(() => {
      setError('Ссылка подтверждения недействительна или уже использована. Запросите новую или войдите с паролем.');
    }, 500);
    return () => window.clearTimeout(timer);
  }, [session, loading, exchanging, error, navigate]);

  if (error) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
        <div className="glass rounded-[1.9rem] p-6 text-center">
          <Logo className="justify-center" compact />
          <span className="mx-auto mb-4 mt-6 flex size-16 items-center justify-center rounded-[1.4rem] border border-amber-300/20 bg-amber-500/12 text-amber-200">
            <AlertTriangle className="size-7" aria-hidden />
          </span>
          <h1 className="text-lg font-bold text-white">Ссылка не сработала</h1>
          <p className="mt-2 text-sm leading-relaxed text-white/55">{error}</p>
          <div className="mt-5 flex flex-col gap-2.5">
            <Button onClick={() => navigate('/auth', { replace: true })}>Ко входу</Button>
            <Button
              variant="ghost"
              leftIcon={<ArrowLeft className="size-4" aria-hidden />}
              onClick={() => navigate('/auth?mode=forgot', { replace: true })}
            >
              Восстановить пароль
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <SplashScreen label="Подтверждаем вход…" />;
}
