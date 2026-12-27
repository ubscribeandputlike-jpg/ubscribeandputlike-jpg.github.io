import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Heart, Lock, MessageCircle } from 'lucide-react';
import type { Wish, WishStatus } from '../types';
import { CATEGORY_COLORS, STATUS_META } from '../lib/constants';
import { formatShortDate } from '../lib/format';
import { cn } from '../lib/utils';

interface WishCompactRowProps {
  wish: Wish;
  /** Показывать замок на личных желаниях (в смешанных списках). */
  showVisibility?: boolean;
  /** Дополнительное действие под строкой, например «Открыть партнёру». */
  footerAction?: ReactNode;
}

const STATUS_TEXT: Record<WishStatus, string> = {
  new: 'text-violet-100/85',
  discussing: 'text-amber-100/85',
  planned: 'text-sky-100/85',
  done: 'text-emerald-100/85',
  postponed: 'text-slate-200/75',
};

/** Компактная строка желания для списков: открывает полную карточку по нажатию. */
export function WishCompactRow({ wish, showVisibility = false, footerAction }: WishCompactRowProps) {
  const cover = wish.photos.find((photo) => photo.url);
  const palette = CATEGORY_COLORS[wish.category?.color ?? 'violet'] ?? CATEGORY_COLORS.violet;
  const emoji = wish.category?.emoji ?? '✨';
  const categoryName = wish.category?.name ?? 'Без категории';
  const status = STATUS_META[wish.status];
  const commentCount = wish.comments.length;
  const reactionCount = wish.reactions.length;
  const personal = showVisibility && wish.visibility === 'personal';

  return (
    <article className="glass-soft overflow-hidden rounded-[1.35rem] transition-all duration-300 hover:border-white/[0.13] hover:bg-white/[0.06] active:scale-[0.985]">
      <Link
        to={`/app/wish/${wish.id}`}
        aria-label={`Открыть желание «${wish.title}»${personal ? ' (личное)' : ''}`}
        className="group flex items-center gap-3 rounded-[inherit] p-2.5 pr-2 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-pink-400/75"
      >
        <span
          className={cn(
            'relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-[1.05rem] border border-white/10 shadow-[0_10px_22px_-14px_rgba(0,0,0,0.9)]',
            !cover && 'bg-gradient-to-br',
            !cover && palette.gradient,
          )}
          aria-hidden="true"
        >
          {cover ? (
            <>
              <img
                src={cover.url ?? ''}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
              />
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-white/[0.08]" />
            </>
          ) : (
            <>
              <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(85%_85%_at_20%_0%,rgba(255,255,255,0.34),transparent_62%)]" />
              <span className="relative translate-y-[-1px] text-[22px] leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]">
                {emoji}
              </span>
            </>
          )}
          {personal ? (
            <span className="absolute right-1 top-1 flex size-[1.15rem] items-center justify-center rounded-full border border-white/20 bg-black/45 text-white/90 backdrop-blur-md">
              <Lock className="size-2.5" />
            </span>
          ) : null}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span
              className={cn('size-1.5 shrink-0 rounded-full bg-gradient-to-r', palette.gradient)}
              aria-hidden="true"
            />
            <span className="truncate text-[9.5px] font-extrabold uppercase tracking-[0.15em] text-pink-100/60">
              {categoryName}
            </span>
            <span className="size-0.5 shrink-0 rounded-full bg-white/25" aria-hidden="true" />
            <span className="shrink-0 text-[10px] font-medium leading-none text-white/40">
              {formatShortDate(wish.created_at)}
            </span>
          </span>

          <span className="mt-1.5 line-clamp-2 block text-[13.5px] font-bold leading-[1.3] tracking-[-0.012em] text-white">
            {wish.title}
          </span>

          <span className="mt-2 flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5 text-[10px] font-bold leading-none">
              <span className={cn('size-1.5 shrink-0 rounded-full', status.dot)} aria-hidden="true" />
              <span className={cn('truncate', STATUS_TEXT[wish.status])}>{status.label}</span>
            </span>
            {reactionCount > 0 || commentCount > 0 ? (
              <span className="flex shrink-0 items-center gap-2 text-[10.5px] font-bold leading-none text-white/45">
                {reactionCount > 0 ? (
                  <span
                    className="inline-flex items-center gap-1"
                    aria-label={`Реакций: ${reactionCount}`}
                  >
                    <Heart className="size-3 fill-pink-400/80 text-pink-300" aria-hidden />
                    {reactionCount}
                  </span>
                ) : null}
                {commentCount > 0 ? (
                  <span
                    className="inline-flex items-center gap-1"
                    aria-label={`Комментариев: ${commentCount}`}
                  >
                    <MessageCircle className="size-3 text-sky-200/80" aria-hidden />
                    {commentCount}
                  </span>
                ) : null}
              </span>
            ) : null}
          </span>
        </span>

        <ChevronRight
          className="size-4 shrink-0 text-white/20 transition group-hover:translate-x-0.5 group-hover:text-pink-100/70"
          aria-hidden
        />
      </Link>

      {footerAction ? (
        <div className="border-t border-white/[0.06] bg-white/[0.02] px-2.5 py-2">{footerAction}</div>
      ) : null}
    </article>
  );
}
