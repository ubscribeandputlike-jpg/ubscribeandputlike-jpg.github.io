import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'glass-soft flex flex-col items-center rounded-[1.75rem] px-6 text-center',
        compact ? 'py-7' : 'py-10',
        className,
      )}
    >
      <span className="relative mb-4 flex size-16 items-center justify-center rounded-[1.4rem] border border-white/10 bg-gradient-to-br from-violet-500/25 to-pink-500/20 text-pink-100">
        <span className="absolute inset-0 rounded-[1.4rem] bg-pink-500/10 blur-xl" aria-hidden="true" />
        <Icon className="relative size-7" strokeWidth={1.7} aria-hidden />
      </span>
      <h3 className="text-base font-bold tracking-[-0.01em] text-white">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-[19rem] text-[13px] leading-relaxed text-white/50">{description}</p>
      ) : null}
      {action ? <div className="mt-5 w-full max-w-[17rem]">{action}</div> : null}
    </div>
  );
}
