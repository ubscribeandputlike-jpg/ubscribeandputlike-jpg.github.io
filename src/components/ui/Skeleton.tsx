import { cn } from '../../lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-2xl', className)} aria-hidden="true" />;
}

export function WishCardSkeleton() {
  return (
    <div className="glass-soft rounded-[1.6rem] p-3.5">
      <div className="flex items-center gap-3">
        <Skeleton className="size-11 rounded-2xl" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-3.5 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
      <Skeleton className="mt-3 h-3 w-full" />
      <Skeleton className="mt-2 h-3 w-4/5" />
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-4" aria-label="Загрузка" role="status">
      <div className="space-y-2">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <Skeleton className="h-40 w-full rounded-[1.9rem]" />
      <div className="space-y-3">
        <WishCardSkeleton />
        <WishCardSkeleton />
        <WishCardSkeleton />
      </div>
    </div>
  );
}
