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
        className="group flex min-h-[3.6rem] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 outline-none transition focus-visible:bg-white/8"
      >
        <span
          className={cn(
            'flex h-8 w-12 items-center justify-center rounded-full transition-all duration-300',
            active
              ? 'bg-gradient-to-r from-violet-500/35 to-pink-500/35 text-pink-50 shadow-[0_8px_22px_-12px_rgba(236,72,153,0.9)]'
              : 'text-white/42 group-hover:bg-white/5 group-hover:text-white/75',
          )}
        >
          <Icon className="size-[1.3rem]" strokeWidth={active ? 2.2 : 1.8} aria-hidden />
        </span>
        <span
          className={cn(
            'max-w-full truncate text-[10px] font-semibold leading-none tracking-[-0.01em] transition-colors',
            active ? 'text-white' : 'text-white/38 group-hover:text-white/60',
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
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[580px] px-3 pb-[max(0.55rem,env(safe-area-inset-bottom))]"
    >
      <div className="glass-strong pointer-events-auto relative flex items-end justify-between gap-0.5 rounded-[1.85rem] px-1.5 pb-1.5 pt-1 shadow-[0_26px_60px_-18px_rgba(0,0,0,0.9)]">
        {LEFT_ITEMS.map(renderItem)}

        <div className="relative flex w-[4.75rem] shrink-0 flex-col items-center justify-end">
          <button
            type="button"
            onClick={onCreate}
            aria-label="Добавить желание"
            className="pressable -mt-7 flex size-[3.35rem] items-center justify-center rounded-[1.25rem] border border-white/25 bg-gradient-to-br from-violet-500 via-fuchsia-500 to-pink-500 text-white shadow-[0_18px_38px_-10px_rgba(236,72,153,0.95)] transition hover:brightness-110 active:scale-95"
          >
            <Plus className="size-7" strokeWidth={2.4} aria-hidden />
          </button>
          <span className="mt-0.5 text-[10px] font-semibold leading-none text-pink-100/75">Добавить</span>
        </div>

        {RIGHT_ITEMS.map(renderItem)}
      </div>
    </nav>
  );
}
