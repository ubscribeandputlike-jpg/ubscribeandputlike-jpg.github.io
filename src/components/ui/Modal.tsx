import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Короткая надпись над заголовком — задаёт контекст окна. */
  eyebrow?: string;
  description?: string;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  hideCloseButton?: boolean;
  closeDisabled?: boolean;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  description,
  children,
  className,
  bodyClassName,
  hideCloseButton = false,
  closeDisabled = false,
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const closeDisabledRef = useRef(closeDisabled);

  useEffect(() => {
    onCloseRef.current = onClose;
    closeDisabledRef.current = closeDisabled;
  }, [onClose, closeDisabled]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const previousActive = document.activeElement as HTMLElement | null;

    const focusTimer = window.setTimeout(() => {
      panelRef.current?.focus({ preventScroll: true });
    }, 40);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (!closeDisabledRef.current) {
          event.preventDefault();
          onCloseRef.current();
        }
        return;
      }

      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (element) => element.offsetParent !== null || element === document.activeElement,
      );
      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !panel.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !panel.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousActive && typeof previousActive.focus === 'function') {
        previousActive.focus({ preventScroll: true });
      }
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex animate-fade items-end justify-center bg-[radial-gradient(90%_55%_at_50%_100%,rgba(124,58,237,0.2),rgba(3,1,8,0.84)_62%)] backdrop-blur-xl sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !closeDisabled) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          'glass-strong ring-gradient relative flex max-h-[93dvh] w-full max-w-lg animate-sheet flex-col overflow-hidden rounded-t-[2.25rem] outline-none sm:animate-pop sm:rounded-[2.25rem]',
          className,
        )}
      >
        <div className="flex justify-center pb-1.5 pt-3 sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-white/20" />
        </div>

        <div className="flex items-start justify-between gap-3 px-5 pb-4 pt-2 sm:px-6 sm:pb-5 sm:pt-6">
          <div className="min-w-0">
            {eyebrow ? (
              <p className="eyebrow mb-1.5 flex items-center gap-2">
                <span
                  className="size-1.5 shrink-0 rounded-full bg-gradient-to-r from-violet-400 to-pink-400 shadow-[0_0_10px_rgba(244,63,142,0.85)]"
                  aria-hidden="true"
                />
                {eyebrow}
              </p>
            ) : null}
            <h2
              id={titleId}
              className="font-display text-[1.55rem] font-semibold leading-[1.1] tracking-[-0.02em] text-white"
            >
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="mt-1.5 text-[13px] leading-relaxed text-white/50">
                {description}
              </p>
            ) : null}
          </div>
          {!hideCloseButton ? (
            <button
              type="button"
              onClick={onClose}
              disabled={closeDisabled}
              className="pressable -mr-1 -mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.05] text-white/55 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
              aria-label="Закрыть окно"
            >
              <X className="size-[18px]" aria-hidden />
            </button>
          ) : null}
        </div>

        <div
          className={cn(
            'min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6',
            bodyClassName,
          )}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
