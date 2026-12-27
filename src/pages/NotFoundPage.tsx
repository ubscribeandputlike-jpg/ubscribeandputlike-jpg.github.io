import { Link } from 'react-router-dom';
import { House, SearchX } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LogoMark } from '../components/ui/Logo';

export function NotFoundPage() {
  const { session } = useAuth();
  const target = session ? '/app' : '/auth';

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10 pt-[max(2.5rem,env(safe-area-inset-top))]">
      <div className="glass w-full max-w-md rounded-[1.85rem] p-6 text-center">
        <LogoMark className="mx-auto size-14 rounded-[1.3rem]" />
        <p className="mt-5 font-display text-[3.6rem] font-semibold italic leading-none text-gradient-pink">
          404
        </p>
        <h1 className="mt-3 text-lg font-bold tracking-[-0.01em] text-white">Такой страницы нет</h1>
        <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-white/52">
          Возможно, ссылка устарела или в адресе опечатка. Самое важное — ваши желания — на месте.
        </p>
        <Link
          to={target}
          className="pressable mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500 px-4 text-sm font-semibold text-white shadow-[0_18px_42px_-16px_rgba(236,72,153,0.8)] transition hover:brightness-110"
        >
          <House className="size-4" aria-hidden />
          {session ? 'На главную' : 'Ко входу'}
        </Link>
        <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-white/35">
          <SearchX className="size-3.5" aria-hidden />
          Проверьте адрес или откройте приложение заново
        </p>
      </div>
    </div>
  );
}
