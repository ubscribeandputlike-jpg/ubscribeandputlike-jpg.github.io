import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { cn } from '../../lib/utils';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  backTo?: string;
  onBack?: () => void;
  actions?: ReactNode;
  className?: string;
}

const BACK_BUTTON_CLASS =
  'pressable -ml-2.5 mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-2xl text-white/70 transition hover:bg-white/8 hover:text-white';

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  backTo,
  onBack,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn('mb-5 flex items-start justify-between gap-3', className)}>
      <div className="flex min-w-0 items-start gap-1.5">
        {backTo ? (
          <Link to={backTo} className={BACK_BUTTON_CLASS} aria-label="Назад">
            <ChevronLeft className="size-6" aria-hidden />
          </Link>
        ) : onBack ? (
          <button type="button" onClick={onBack} className={BACK_BUTTON_CLASS} aria-label="Назад">
            <ChevronLeft className="size-6" aria-hidden />
          </button>
        ) : null}
        <div className={cn('min-w-0', !backTo && !onBack && '-ml-1')}>
          {eyebrow ? (
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.22em] text-pink-200/60">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="truncate font-display text-[1.8rem] font-semibold leading-[1.12] tracking-[-0.02em] text-white">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-1.5 text-[13px] leading-relaxed text-white/50">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-1.5 pt-1">{actions}</div> : null}
    </header>
  );
}
