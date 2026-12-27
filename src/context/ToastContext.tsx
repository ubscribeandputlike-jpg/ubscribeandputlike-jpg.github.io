import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn, newId } from '../lib/utils';

type ToastTone = 'success' | 'error' | 'info';

export interface ToastOptions {
  title: string;
  description?: string;
  tone?: ToastTone;
  duration?: number;
}

interface ToastItem extends Required<Omit<ToastOptions, 'description'>> {
  id: string;
  description?: string;
}

interface ToastContextValue {
  showToast: (options: ToastOptions) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const TONE_ICON = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
} as const;

const TONE_CLASS = {
  success: 'border-emerald-300/25 bg-emerald-400/15 text-emerald-200',
  error: 'border-rose-300/25 bg-rose-400/15 text-rose-200',
  info: 'border-violet-300/25 bg-violet-400/15 text-violet-100',
} as const;

const TONE_BAR = {
  success: 'from-emerald-300 via-teal-300 to-emerald-200',
  error: 'from-rose-400 via-pink-400 to-rose-300',
  info: 'from-violet-400 via-fuchsia-400 to-pink-300',
} as const;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<string, number>());

  const dismissToast = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    (options: ToastOptions) => {
      const id = newId();
      const item: ToastItem = {
        id,
        title: options.title,
        description: options.description,
        tone: options.tone ?? 'info',
        duration: options.duration ?? (options.tone === 'error' ? 6000 : 4200),
      };
      setToasts((current) => [...current.slice(-2), item]);
      const timer = window.setTimeout(() => dismissToast(id), item.duration);
      timers.current.set(id, timer);
    },
    [dismissToast],
  );

  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((timer) => window.clearTimeout(timer));
      map.clear();
    };
  }, []);

  const value = useMemo(() => ({ showToast, dismissToast }), [showToast, dismissToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {typeof document !== 'undefined'
        ? createPortal(
            <div
              className="pointer-events-none fixed inset-x-0 top-0 z-[140] flex flex-col items-center gap-2.5 px-4 pt-[max(0.9rem,env(safe-area-inset-top))]"
              aria-live="polite"
              aria-atomic="false"
            >
              {toasts.map((toast) => {
                const Icon = TONE_ICON[toast.tone];
                return (
                  <div
                    key={toast.id}
                    role={toast.tone === 'error' ? 'alert' : 'status'}
                    className="glass-strong ring-gradient pointer-events-auto relative flex w-full max-w-sm animate-toast items-start gap-3 overflow-hidden rounded-[1.4rem] py-3 pl-3.5 pr-2"
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-[0.85rem] border shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]',
                        TONE_CLASS[toast.tone],
                      )}
                    >
                      <Icon className="size-[18px]" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <p className="text-sm font-bold leading-snug tracking-[-0.01em] text-white">
                        {toast.title}
                      </p>
                      {toast.description ? (
                        <p className="mt-0.5 text-xs leading-relaxed text-white/60">
                          {toast.description}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => dismissToast(toast.id)}
                      className="pressable -mr-0.5 flex size-9 shrink-0 items-center justify-center rounded-full text-white/45 transition hover:bg-white/[0.08] hover:text-white"
                      aria-label="Закрыть уведомление"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                    <span
                      className="pointer-events-none absolute inset-x-4 bottom-0 h-[2px] overflow-hidden rounded-full bg-white/[0.05]"
                      aria-hidden="true"
                    >
                      <span
                        className={cn(
                          'block h-full origin-left animate-toast-progress rounded-full bg-gradient-to-r',
                          TONE_BAR[toast.tone],
                        )}
                        style={{ animationDuration: `${toast.duration}ms` }}
                      />
                    </span>
                  </div>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
}
