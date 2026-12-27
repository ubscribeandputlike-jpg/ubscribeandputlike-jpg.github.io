import { Lock, Users } from 'lucide-react';
import type { Visibility, WishPriority, WishStatus } from '../../types';
import { PRIORITY_META, STATUS_META, VISIBILITY_META } from '../../lib/constants';
import { cn } from '../../lib/utils';

export function StatusBadge({
  status,
  className,
  withDot = true,
}: {
  status: WishStatus;
  className?: string;
  withDot?: boolean;
}) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10.5px] font-bold leading-none tracking-[0.01em] backdrop-blur-xl',
        meta.badge,
        className,
      )}
    >
      {withDot ? <span className={cn('size-1.5 rounded-full', meta.dot)} aria-hidden="true" /> : null}
      {meta.label}
    </span>
  );
}

export function VisibilityBadge({
  visibility,
  className,
  compact = false,
}: {
  visibility: Visibility;
  className?: string;
  compact?: boolean;
}) {
  const meta = VISIBILITY_META[visibility];
  const Icon = visibility === 'shared' ? Users : Lock;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10.5px] font-bold leading-none tracking-[0.01em] backdrop-blur-xl',
        meta.badge,
        className,
      )}
    >
      <Icon className="size-3" aria-hidden />
      {compact ? meta.short : meta.label}
    </span>
  );
}

export function PriorityBadge({
  priority,
  className,
}: {
  priority: WishPriority;
  className?: string;
}) {
  const meta = PRIORITY_META[priority];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10.5px] font-bold leading-none tracking-[0.01em]',
        meta.badge,
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', meta.bar)} aria-hidden="true" />
      {meta.label}
    </span>
  );
}
