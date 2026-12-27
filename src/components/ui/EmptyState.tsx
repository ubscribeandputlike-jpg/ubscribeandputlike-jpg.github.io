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
        'glass-soft ring-gradient relative flex flex-col items-center overflow-hidden rounded-[2rem] px-6 text-center',
        compact ? 'py-8' : 'py-10',
        className,
      )}
    >
      <span
        className="pointer-events-none absolute -top-16 left-1/2 h-36 w-56 -translate-x-1/2 rounded-full bg-violet-500/20 blur-3xl"
        aria-hidden="true"
      />
      <span className="relative mb-5 flex size-[4.5rem] items-center justify-center">
        <span
          className="absolute inset-0 animate-glow rounded-[1.7rem] bg-gradient-to-br from-violet-500/45 to-pink-500/35 blur-xl"
          aria-hidden="true"
        />
        <span className="relative flex size-[4.5rem] items-center justify-center rounded-[1.6rem] border border-white/15 bg-gradient-to-br from-violet-500/25 via-white/[0.07] to-pink-500/25 text-pink-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
          <Icon className="size-7" strokeWidth={1.6} aria-hidden />
        </span>
      </span>
      <h3 className="font-display text-[1.35rem] font-semibold leading-tight tracking-[-0.015em] text-white">
        {title}
      </h3>
      {description ? (
        <p className="mt-2 max-w-[20rem] text-[13px] leading-relaxed text-white/52">{description}</p>
      ) : null}
      {action ? <div className="relative mt-5 w-full max-w-[17rem]">{action}</div> : null}
    </div>
  );
}
