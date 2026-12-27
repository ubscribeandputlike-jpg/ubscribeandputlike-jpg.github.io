import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, HeartHandshake, House, Plus, Settings2 } from 'lucide-react';
import { cn } from '../lib/utils';

interface BottomNavProps {
  onCreate: () => void;
}

type NavKey = 'home' | 'wishes' | 'done' | 'settings';

const LEFT_ITEMS: Array<{ key: NavKey; to: string; label: string; icon: typeof House }> = [
  { key: 'home', to: '/app', label: 'Главная', icon: House },
  { key: 'wishes', to: '/app/wishes', label: 'Желания', icon: HeartHandshake },
];

const RIGHT_ITEMS: Array<{ key: NavKey; to: string; label: string; icon: typeof House }> = [
  { key: 'done', to: '/app/done', label: 'Исполнено', icon: CheckCircle2 },
  { key: 'settings', to: '/app/settings', label: 'Настройки', icon: Settings2 },
];

function isNavActive(key: NavKey, pathname: string): boolean {
  switch (key) {
    case 'home':
      return pathname === '/app' || pathname === '/app/';
    case 'wishes':
      return (
        pathname.startsWith('/app/wishes') ||
        pathname.startsWith('/app/mine') ||
        pathname.startsWith('/app/category/') ||
        pathname.startsWith('/app/wish/')
      );
    case 'done':
      return pathname.startsWith('/app/done');
    case 'settings':
      return pathname.startsWith('/app/settings');
  }
}

export function BottomNav({ onCreate }: BottomNavProps) {
  const { pathname } = useLocation();

  const renderItem = (item: (typeof LEFT_ITEMS)[number]) => {
    const active = isNavActive(item.key, pathname);
    const Icon = item.icon;
    return (
      <Link
        key={item.key}
        to={item.to}
        aria-current={active ? 'page' : undefined}
        className="group flex min-h-[3.55rem] min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-[1.3rem] px-0.5 outline-none transition focus-visible:bg-white/[0.06]"
      >
        <span
          className={cn(
            'flex h-8 w-11 items-center justify-center rounded-full transition-all duration-300 group-active:scale-95',
            active
              ? 'btn-brand border border-white/15 text-white'
              : 'text-white/55 group-hover:bg-white/[0.06] group-hover:text-white/85',
          )}
        >
          <Icon className="size-[1.2rem]" strokeWidth={active ? 2.2 : 1.8} aria-hidden />
        </span>
        <span
          className={cn(
            'whitespace-nowrap text-[9.5px] font-bold leading-none tracking-[-0.01em] transition-colors min-[360px]:text-[10px]',
            active ? 'text-white' : 'text-white/50 group-hover:text-white/75',
          )}
        >
          {item.label}
        </span>
      </Link>
    );
  };

  return (
    <nav
      aria-label="Основная навигация"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[600px] px-3 pb-[max(0.65rem,env(safe-area-inset-bottom))] min-[380px]:px-3.5"
    >
      <div className="nav-dock pointer-events-auto relative flex items-end justify-between gap-0.5 rounded-[2rem] px-1.5 pb-2 pt-2">
        {LEFT_ITEMS.map(renderItem)}

        <div className="relative flex min-h-[3.55rem] w-[4rem] shrink-0 flex-col items-center justify-end min-[380px]:w-[4.5rem]">
          <span
            className="pointer-events-none absolute bottom-[1.7rem] left-1/2 size-[3.9rem] -translate-x-1/2 rounded-[1.5rem] bg-gradient-to-br from-violet-500 to-pink-500 opacity-55 blur-xl"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={onCreate}
            aria-label="Добавить желание"
            className="pressable absolute bottom-[1.35rem] left-1/2 flex size-[3.5rem] -translate-x-1/2 items-center justify-center rounded-[1.3rem] text-white shadow-[0_20px_40px_-12px_rgba(244,63,142,0.92)] transition hover:brightness-110 active:scale-90"
          >
            <span
              className="absolute inset-0 rounded-[1.3rem] bg-gradient-to-br from-violet-500 via-fuchsia-500 to-[#f43f8e]"
              aria-hidden="true"
            />
            <span
              className="absolute inset-[1.5px] rounded-[1.15rem] border border-white/25"
              aria-hidden="true"
            />
            <span
              className="absolute inset-x-2.5 top-1 h-1/3 rounded-full bg-white/25 blur-[6px]"
              aria-hidden="true"
            />
            <Plus className="relative size-7" strokeWidth={2.5} aria-hidden />
          </button>
          <span className="relative pb-0.5 text-[10px] font-bold leading-none text-pink-100/85">
            Добавить
          </span>
        </div>

        {RIGHT_ITEMS.map(renderItem)}
      </div>
    </nav>
  );
}
