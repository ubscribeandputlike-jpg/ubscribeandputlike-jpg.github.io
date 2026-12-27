import { cn } from '../../lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-2xl', className)} aria-hidden="true" />;
}

export function WishCardSkeleton() {
  return (
    <div className="glass-soft rounded-[1.9rem] p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="size-11 rounded-[1.05rem]" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-2.5 w-24 rounded-full" />
          <Skeleton className="h-4 w-2/3 rounded-full" />
        </div>
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
      <Skeleton className="mt-4 h-3 w-full rounded-full" />
      <Skeleton className="mt-2 h-3 w-4/5 rounded-full" />
      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Skeleton className="size-6 rounded-lg" />
          <Skeleton className="h-3 w-24 rounded-full" />
        </div>
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
    </div>
  );
}

export function WishRowSkeleton() {
  return (
    <div className="glass-soft flex items-center gap-3 rounded-[1.35rem] p-2.5 pr-2">
      <Skeleton className="size-14 shrink-0 rounded-[1.05rem]" />
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-2.5 w-24 rounded-full" />
        <Skeleton className="h-3.5 w-4/5 rounded-full" />
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-2.5 w-20 rounded-full" />
          <Skeleton className="h-2.5 w-10 rounded-full" />
        </div>
      </div>
      <Skeleton className="size-4 shrink-0 rounded-full" />
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-4" aria-label="Загрузка" role="status">
      <div className="space-y-2">
        <Skeleton className="h-3 w-24 rounded-full" />
        <Skeleton className="h-8 w-1/2 rounded-xl" />
        <Skeleton className="h-4 w-2/3 rounded-full" />
      </div>
      <Skeleton className="h-40 w-full rounded-[2rem]" />
      <div className="space-y-3.5">
        <WishCardSkeleton />
        <WishCardSkeleton />
        <WishCardSkeleton />
      </div>
    </div>
  );
}
