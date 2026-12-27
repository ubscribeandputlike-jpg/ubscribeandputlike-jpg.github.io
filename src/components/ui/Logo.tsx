import { Heart } from 'lucide-react';
import { cn } from '../../lib/utils';

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'relative inline-flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-[1.15rem] border border-white/20 bg-gradient-to-br from-violet-500 via-fuchsia-500 to-pink-500 shadow-[0_14px_36px_-12px_rgba(236,72,153,0.9)]',
        className,
      )}
      aria-hidden="true"
    >
      <span className="absolute -right-2 -top-2 size-7 rounded-full bg-white/25 blur-[6px]" />
      <Heart className="relative size-[52%] fill-white text-white drop-shadow-[0_3px_6px_rgba(76,5,25,0.35)]" strokeWidth={1.6} />
      <Heart className="absolute bottom-[19%] right-[18%] size-[26%] fill-rose-100 text-rose-100 drop-shadow-[0_2px_4px_rgba(76,5,25,0.45)]" strokeWidth={1.8} />
    </span>
  );
}

export function Logo({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <LogoMark className={compact ? 'size-9 rounded-2xl' : undefined} />
      <div className="min-w-0">
        <p
          className={cn(
            'font-extrabold leading-none tracking-[0.24em] text-white',
            compact ? 'text-[13px]' : 'text-[15px]',
          )}
        >
          US TWO
        </p>
        {!compact ? (
          <p className="mt-1 font-display text-[13px] italic leading-none text-white/50">
            наши желания
          </p>
        ) : null}
      </div>
    </div>
  );
}
