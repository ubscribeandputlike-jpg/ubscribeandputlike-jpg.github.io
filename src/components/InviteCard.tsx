import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Copy, RefreshCw, Send, UserPlus } from 'lucide-react';
import type { Couple } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { regenerateInviteCode } from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import { buildInviteUrl, copyToClipboard } from '../lib/invite';
import { coupleQueryKey } from '../hooks/useCouple';
import { cn } from '../lib/utils';
import { Button } from './ui/Button';
import { ConfirmDialog } from './ui/ConfirmDialog';

interface InviteCardProps {
  couple: Couple;
  className?: string;
}

export function InviteCard({ couple, className }: InviteCardProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const inviteUrl = buildInviteUrl(couple.invite_code);
  const shareText = `Присоединяйся ко мне в US TWO — нашем приватном пространстве желаний. Код приглашения: ${couple.invite_code}`;

  const flashCopied = (kind: 'code' | 'link') => {
    setCopied(kind);
    window.setTimeout(() => setCopied((current) => (current === kind ? null : current)), 1800);
  };

  const copyCode = async () => {
    const ok = await copyToClipboard(couple.invite_code);
    if (ok) {
      flashCopied('code');
      showToast({ title: 'Код скопирован', tone: 'success' });
    } else {
      showToast({
        title: 'Не удалось скопировать автоматически',
        description: `Выделите и скопируйте код вручную: ${couple.invite_code}`,
        tone: 'info',
      });
    }
  };

  const copyLink = async () => {
    const ok = await copyToClipboard(inviteUrl);
    if (ok) {
      flashCopied('link');
      showToast({ title: 'Ссылка-приглашение скопирована', tone: 'success' });
    } else {
      showToast({
        title: 'Не удалось скопировать ссылку',
        description: 'Скопируйте адрес из адресной строки после перехода по ссылке.',
        tone: 'info',
      });
    }
  };

  const shareInvite = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'US TWO — приглашение в нашу пару',
          text: shareText,
          url: inviteUrl,
        });
        return;
      } catch (shareError) {
        // Пользователь закрыл системное окно «Поделиться» — это не ошибка.
        if (shareError instanceof DOMException && shareError.name === 'AbortError') return;
      }
    }
    const ok = await copyToClipboard(`${shareText}\n${inviteUrl}`);
    if (ok) {
      flashCopied('link');
      showToast({ title: 'Приглашение скопировано', description: 'Осталось отправить его партнёру.', tone: 'success' });
    } else {
      showToast({ title: 'Поделиться не получилось', description: 'Скопируйте ссылку кнопкой ниже.', tone: 'error' });
    }
  };

  const regenerate = async () => {
    setRegenerating(true);
    try {
      await regenerateInviteCode();
      await queryClient.invalidateQueries({ queryKey: coupleQueryKey(user?.id) });
      setConfirmRegenerate(false);
      showToast({
        title: 'Код обновлён',
        description: 'Старая ссылка и прежний код больше не работают.',
        tone: 'success',
      });
    } catch (regenerateError) {
      showToast({
        title: 'Не удалось обновить код',
        description: getErrorMessage(regenerateError),
        tone: 'error',
      });
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <>
      <section
        className={cn(
          'relative overflow-hidden rounded-[1.75rem] border border-pink-300/18 bg-gradient-to-br from-violet-600/25 via-fuchsia-600/12 to-pink-500/15 p-4 shadow-[0_24px_60px_-32px_rgba(236,72,153,0.65)] backdrop-blur-xl',
          className,
        )}
      >
        <div className="pointer-events-none absolute -right-10 -top-12 size-36 rounded-full bg-pink-500/25 blur-3xl" aria-hidden="true" />
        <div className="relative flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-pink-100">
            <UserPlus className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-bold tracking-[-0.01em] text-white">
              Пригласите вторую половинку
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-white/55">
              Отправьте ссылку или код. Партнёр создаст свой аккаунт, введёт код — и вы окажетесь в
              одной приватной паре.
            </p>
          </div>
        </div>

        <div className="relative mt-4 flex items-center justify-between gap-3 rounded-2xl border border-dashed border-white/18 bg-black/20 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Код пары</p>
            <p className="mt-1 font-mono text-2xl font-bold tracking-[0.24em] text-white" aria-label={`Код приглашения ${couple.invite_code}`}>
              {couple.invite_code}
            </p>
          </div>
          <button
            type="button"
            onClick={copyCode}
            className="pressable flex size-11 shrink-0 items-center justify-center rounded-2xl border border-white/12 bg-white/8 text-white/80 transition hover:bg-white/14 hover:text-white"
            aria-label="Скопировать код приглашения"
          >
            {copied === 'code' ? (
              <Check className="size-5 text-emerald-300" aria-hidden />
            ) : (
              <Copy className="size-5" aria-hidden />
            )}
          </button>
        </div>

        <div className="relative mt-3 flex flex-col gap-2 min-[390px]:flex-row">
          <Button
            variant="secondary"
            size="sm"
            onClick={copyLink}
            leftIcon={
              copied === 'link' ? (
                <Check className="size-4 text-emerald-300" aria-hidden />
              ) : (
                <Copy className="size-4" aria-hidden />
              )
            }
            className="min-h-11 flex-1"
          >
            {copied === 'link' ? 'Скопировано' : 'Копировать ссылку'}
          </Button>
          <Button
            size="sm"
            onClick={shareInvite}
            leftIcon={<Send className="size-4" aria-hidden />}
            className="min-h-11 flex-1"
          >
            Поделиться
          </Button>
        </div>

        <div className="relative mt-3 flex items-center justify-between gap-2">
          <p className="min-w-0 flex-1 truncate text-[11px] text-white/35" title={inviteUrl}>
            {inviteUrl}
          </p>
          <button
            type="button"
            onClick={() => setConfirmRegenerate(true)}
            className="pressable inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-medium text-white/45 transition hover:bg-white/8 hover:text-white/80"
          >
            <RefreshCw className="size-3.5" aria-hidden />
            Новый код
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmRegenerate}
        onClose={() => setConfirmRegenerate(false)}
        onConfirm={regenerate}
        loading={regenerating}
        title="Создать новый код приглашения?"
        description="Прежний код и ссылка перестанут работать. Если вы уже отправляли приглашение, партнёру понадобится новая ссылка."
        confirmLabel="Обновить код"
        tone="primary"
      />
    </>
  );
}
