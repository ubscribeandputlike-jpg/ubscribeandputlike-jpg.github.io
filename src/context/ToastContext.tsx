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
  success: 'text-emerald-300 bg-emerald-400/15 border-emerald-300/20',
  error: 'text-rose-300 bg-rose-400/15 border-rose-300/20',
  info: 'text-violet-200 bg-violet-400/15 border-violet-300/20',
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
              className="pointer-events-none fixed inset-x-0 top-0 z-[140] flex flex-col items-center gap-2 px-4 pt-[max(0.9rem,env(safe-area-inset-top))]"
              aria-live="polite"
              aria-atomic="false"
            >
              {toasts.map((toast) => {
                const Icon = TONE_ICON[toast.tone];
                return (
                  <div
                    key={toast.id}
                    role={toast.tone === 'error' ? 'alert' : 'status'}
                    className="glass-strong pointer-events-auto flex w-full max-w-sm animate-toast items-start gap-3 rounded-2xl px-3.5 py-3"
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl border',
                        TONE_CLASS[toast.tone],
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <p className="text-sm font-semibold leading-snug text-white">{toast.title}</p>
                      {toast.description ? (
                        <p className="mt-0.5 text-xs leading-relaxed text-white/60">{toast.description}</p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => dismissToast(toast.id)}
                      className="-mr-1 -mt-1 flex size-9 shrink-0 items-center justify-center rounded-xl text-white/45 transition hover:bg-white/8 hover:text-white"
                      aria-label="Закрыть уведомление"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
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
