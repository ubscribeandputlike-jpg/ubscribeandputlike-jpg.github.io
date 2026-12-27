import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { cn } from '../../lib/utils';

interface PageHeaderProps {
  title: string;
  /** Продолжение заголовка, выделенное фирменным курсивным градиентом. */
  titleAccent?: string;
  subtitle?: string;
  eyebrow?: string;
  backTo?: string;
  onBack?: () => void;
  actions?: ReactNode;
  className?: string;
}

const BACK_BUTTON_CLASS =
  'glass-soft pressable -ml-1 mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-[1.05rem] text-white/75 hover:bg-white/[0.09] hover:text-white';

export function PageHeader({
  title,
  titleAccent,
  subtitle,
  eyebrow,
  backTo,
  onBack,
  actions,
  className,
}: PageHeaderProps) {
  const hasBack = Boolean(backTo || onBack);
  return (
    <header className={cn('mb-5 flex items-start justify-between gap-3', className)}>
      <div className="flex min-w-0 items-start gap-2">
        {backTo ? (
          <Link to={backTo} className={BACK_BUTTON_CLASS} aria-label="Назад">
            <ChevronLeft className="size-5" strokeWidth={2.2} aria-hidden />
          </Link>
        ) : onBack ? (
          <button type="button" onClick={onBack} className={BACK_BUTTON_CLASS} aria-label="Назад">
            <ChevronLeft className="size-5" strokeWidth={2.2} aria-hidden />
          </button>
        ) : null}
        <div className={cn('min-w-0', hasBack ? 'pt-0.5' : '')}>
          {eyebrow ? (
            <p className="eyebrow mb-1.5 flex items-center gap-2">
              <span
                className="size-1.5 shrink-0 rounded-full bg-gradient-to-r from-violet-400 to-pink-400 shadow-[0_0_10px_rgba(244,63,142,0.85)]"
                aria-hidden="true"
              />
              <span className="truncate">{eyebrow}</span>
            </p>
          ) : null}
          <h1 className="font-display text-[2rem] font-semibold leading-[1.06] tracking-[-0.025em] text-white">
            {title}
            {titleAccent ? (
              <>
                {' '}
                <span className="text-gradient-pink italic">{titleAccent}</span>
              </>
            ) : null}
          </h1>
          {subtitle ? (
            <p className="mt-1.5 max-w-[27rem] text-[13px] leading-relaxed text-white/55">
              {subtitle}
            </p>
          ) : null}
        </div>
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2 pt-0.5">{actions}</div> : null}
    </header>
  );
}
