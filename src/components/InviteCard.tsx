import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Heart, RefreshCw, Send, UserPlus } from 'lucide-react';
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
          'ring-gradient relative overflow-hidden rounded-[2rem] border border-pink-200/[0.14] bg-[#160b2c]/80 p-4 shadow-[0_32px_70px_-36px_rgba(244,63,142,0.55)] backdrop-blur-2xl sm:p-5',
          className,
        )}
      >
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_85%_at_0%_0%,rgba(124,58,237,0.46),transparent_58%),radial-gradient(80%_75%_at_100%_0%,rgba(244,63,142,0.28),transparent_60%)]"
          aria-hidden="true"
        />
        <Heart
          className="pointer-events-none absolute -bottom-10 -right-6 size-40 -rotate-12 text-white/[0.045]"
          strokeWidth={1}
          aria-hidden="true"
        />

        <div className="relative flex items-start gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[1.05rem] border border-white/20 bg-gradient-to-br from-violet-500/80 via-fuchsia-500/75 to-pink-500/80 text-white shadow-[0_14px_28px_-14px_rgba(244,63,142,0.85)]">
            <UserPlus className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <h2 className="text-[16px] font-bold tracking-[-0.015em] text-white">
              Пригласите вторую половинку
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-white/55">
              Отправьте ссылку или код. Партнёр создаст свой аккаунт, введёт код — и вы окажетесь в
              одной приватной паре.
            </p>
          </div>
        </div>

        <div className="relative mt-4 flex items-center justify-between gap-3 rounded-[1.4rem] border border-dashed border-white/20 bg-black/25 px-4 py-3.5">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-pink-100/50">
              <span
                className="size-1.5 rounded-full bg-gradient-to-r from-violet-300 to-pink-300 shadow-[0_0_8px_rgba(249,168,212,0.8)]"
                aria-hidden="true"
              />
              Код пары
            </p>
            <p
              className="mt-2 whitespace-nowrap font-mono text-[1.45rem] font-bold leading-none tracking-[0.14em] text-white min-[360px]:text-[1.65rem] min-[360px]:tracking-[0.18em] sm:text-[1.9rem] sm:tracking-[0.22em]"
              aria-label={`Код приглашения ${couple.invite_code}`}
            >
              {couple.invite_code}
            </p>
          </div>
          <button
            type="button"
            onClick={copyCode}
            className={cn(
              'pressable flex size-11 shrink-0 items-center justify-center rounded-[1.05rem] border transition',
              copied === 'code'
                ? 'border-emerald-300/25 bg-emerald-500/[0.16] text-emerald-200'
                : 'border-white/12 bg-white/[0.07] text-white/80 hover:bg-white/[0.12] hover:text-white',
            )}
            aria-label="Скопировать код приглашения"
          >
            {copied === 'code' ? (
              <Check className="size-5" aria-hidden />
            ) : (
              <Copy className="size-5" aria-hidden />
            )}
          </button>
        </div>

        <div className="relative mt-3 flex flex-col gap-2 min-[430px]:flex-row">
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
            className="min-h-11 flex-1 whitespace-nowrap"
          >
            {copied === 'link' ? 'Скопировано' : 'Копировать ссылку'}
          </Button>
          <Button
            size="sm"
            onClick={shareInvite}
            leftIcon={<Send className="size-4" aria-hidden />}
            className="btn-brand ring-gradient min-h-11 flex-1 whitespace-nowrap"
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
            className="pressable inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold text-white/45 transition hover:bg-white/[0.07] hover:text-white/80"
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
