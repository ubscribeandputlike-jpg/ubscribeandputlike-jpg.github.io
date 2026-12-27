import type { ReactNode } from 'react';
import { AlertTriangle, HeartHandshake } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from './Button';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Подтвердить',
  cancelLabel = 'Отмена',
  tone = 'danger',
  loading = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const danger = tone === 'danger';
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      eyebrow="Подтверждение"
      hideCloseButton
      closeDisabled={loading}
      className="max-w-md"
    >
      <div className="flex items-start gap-3.5">
        <span
          className={cn(
            'flex size-11 shrink-0 items-center justify-center rounded-[1.05rem] border shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]',
            danger
              ? 'border-rose-400/25 bg-rose-500/[0.14] text-rose-200'
              : 'border-white/15 bg-gradient-to-br from-violet-500/75 to-pink-500/75 text-white',
          )}
        >
          {danger ? (
            <AlertTriangle className="size-5" aria-hidden />
          ) : (
            <HeartHandshake className="size-5" aria-hidden />
          )}
        </span>
        <div className="min-w-0 flex-1 pt-0.5 text-sm leading-relaxed text-white/64">{description}</div>
      </div>
      <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onClose} disabled={loading} fullWidth className="sm:w-auto">
          {cancelLabel}
        </Button>
        <Button
          variant={danger ? 'danger' : 'primary'}
          onClick={onConfirm}
          loading={loading}
          fullWidth
          className="sm:w-auto"
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
