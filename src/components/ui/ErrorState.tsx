import { AlertTriangle, RefreshCw } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from './Button';

interface ErrorStateProps {
  title?: string;
  description: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

/** Единое состояние ошибки загрузки для списков и карточек. */
export function ErrorState({
  title = 'Не удалось загрузить желания',
  description,
  onRetry,
  retryLabel = 'Повторить',
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn('glass-soft ring-gradient rounded-[1.75rem] px-5 py-6 text-center', className)}
    >
      <span className="mx-auto mb-3.5 flex size-12 items-center justify-center rounded-[1.05rem] border border-amber-300/20 bg-amber-400/10 text-amber-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
        <AlertTriangle className="size-5" aria-hidden />
      </span>
      <p className="text-sm font-bold tracking-[-0.01em] text-white">{title}</p>
      <p className="mx-auto mt-1.5 max-w-[20rem] text-xs leading-relaxed text-white/50">
        {description}
      </p>
      {onRetry ? (
        <Button
          variant="secondary"
          size="sm"
          className="mt-4"
          onClick={onRetry}
          leftIcon={<RefreshCw className="size-4" aria-hidden />}
        >
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
