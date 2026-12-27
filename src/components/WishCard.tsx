import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Images, MessageCircle } from 'lucide-react';
import type { Wish } from '../types';
import { CATEGORY_COLORS } from '../lib/constants';
import { formatShortDate } from '../lib/format';
import { cn } from '../lib/utils';
import { Avatar } from './ui/Avatar';
import { StatusBadge, VisibilityBadge } from './ui/Badges';
import { CategoryIcon } from './ui/CategoryIcon';

interface WishCardProps {
  wish: Wish;
  showVisibility?: boolean;
  footerAction?: ReactNode;
  /** Дополнительные классы для нижней полосы карточки (например, оттенок воспоминания). */
  footerClassName?: string;
  compact?: boolean;
  className?: string;
}

export function WishCard({
  wish,
  showVisibility = false,
  footerAction,
  footerClassName,
  compact = false,
  className,
}: WishCardProps) {
  const cover = compact ? undefined : wish.photos.find((photo) => photo.url);
  const commentCount = wish.comments.length;
  const reactionCount = wish.reactions.length;
  const palette =
    CATEGORY_COLORS[wish.category?.color ?? 'violet'] ?? CATEGORY_COLORS.violet;
  const emoji = wish.category?.emoji ?? '✨';
  const categoryName = wish.category?.name ?? 'Без категории';
  const hasMeta = reactionCount > 0 || commentCount > 0;

  const metaRow = hasMeta ? (
    <div className="flex shrink-0 items-center gap-1.5">
      {reactionCount > 0 ? (
        <span
          className="inline-flex h-7 items-center gap-1 rounded-full border border-pink-300/15 bg-pink-500/[0.12] px-2.5 text-[11px] font-bold leading-none text-pink-50"
          aria-label={`Реакций: ${reactionCount}`}
        >
          <Heart className="size-3 fill-pink-400 text-pink-300" aria-hidden />
          {reactionCount}
        </span>
      ) : null}
      {commentCount > 0 ? (
        <span
          className="inline-flex h-7 items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.05] px-2.5 text-[11px] font-bold leading-none text-white/70"
          aria-label={`Комментариев: ${commentCount}`}
        >
          <MessageCircle className="size-3 text-sky-200/85" aria-hidden />
          {commentCount}
        </span>
      ) : null}
    </div>
  ) : null;

  return (
    <article
      className={cn(
        'group relative overflow-hidden rounded-[1.9rem] transition-all duration-300 active:scale-[0.985]',
        compact
          ? 'glass-soft rounded-[1.6rem]'
          : 'glass hover:-translate-y-0.5 hover:border-white/[0.14] hover:shadow-[0_38px_74px_-38px_rgba(0,0,0,0.96),inset_0_1px_0_rgba(255,255,255,0.11)]',
        className,
      )}
    >
      <Link
        to={`/app/wish/${wish.id}`}
        className="block rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-pink-400/75"
        aria-label={`Открыть желание «${wish.title}»`}
      >
        {cover ? (
          <>
            <div className="relative aspect-[16/10] overflow-hidden bg-[#140c26]">
              <img
                src={cover.url ?? ''}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition duration-[900ms] ease-out group-hover:scale-[1.045]"
              />
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/45 to-transparent"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[74%] bg-gradient-to-t from-[#0b0617] via-[#0b0617]/62 to-transparent"
                aria-hidden="true"
              />

              <div className="absolute inset-x-3.5 top-3.5 flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge status={wish.status} className="shadow-[0_8px_20px_-8px_rgba(0,0,0,0.75)]" />
                  {showVisibility ? (
                    <VisibilityBadge visibility={wish.visibility} compact className="shadow-[0_8px_20px_-8px_rgba(0,0,0,0.75)]" />
                  ) : null}
                </div>
                {wish.photos.length > 1 ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-[10.5px] font-bold leading-none text-white/90 backdrop-blur-xl">
                    <Images className="size-3" aria-hidden />
                    {wish.photos.length} фото
                  </span>
                ) : null}
              </div>

              <div className="absolute inset-x-0 bottom-0 p-4 pb-3">
                <p className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-pink-100/75">
                  <span
                    className="size-1.5 shrink-0 rounded-full bg-gradient-to-r from-violet-300 to-pink-300 shadow-[0_0_8px_rgba(249,168,212,0.8)]"
                    aria-hidden="true"
                  />
                  <span className="truncate">{categoryName}</span>
                </p>
                <h3 className="mt-1.5 line-clamp-2 text-[1.18rem] font-bold leading-[1.22] tracking-[-0.018em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)]">
                  {wish.title}
                </h3>
              </div>
            </div>

            <div className="relative p-4 pt-3">
              {wish.description ? (
                <p className="line-clamp-2 text-[13px] leading-relaxed text-white/55">
                  {wish.description}
                </p>
              ) : null}

              <div
                className={cn(
                  'flex items-center justify-between gap-2',
                  wish.description ? 'mt-3.5' : undefined,
                )}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Avatar
                    emoji={wish.author?.avatar_emoji}
                    color={wish.author?.avatar_color}
                    size="xs"
                  />
                  <span className="truncate text-xs font-semibold text-white/62">
                    {wish.author?.display_name ?? 'Участник'}
                  </span>
                  <span className="size-1 shrink-0 rounded-full bg-white/25" aria-hidden="true" />
                  <span className="shrink-0 text-[11.5px] text-white/45">
                    {formatShortDate(wish.created_at)}
                  </span>
                </div>
                {metaRow}
              </div>
            </div>
          </>
        ) : (
          <div className={cn('relative overflow-hidden', compact ? 'p-4' : 'p-4 pb-4')}>
            <div
              className={cn(
                'pointer-events-none absolute -right-10 -top-14 size-40 rounded-full bg-gradient-to-br opacity-30 blur-2xl transition-opacity duration-500 group-hover:opacity-45',
                palette.gradient,
              )}
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute -right-1 -top-5 rotate-6 select-none text-[6rem] leading-none opacity-[0.11] transition duration-500 group-hover:rotate-12 group-hover:opacity-[0.16]"
              aria-hidden="true"
            >
              {emoji}
            </span>
            <span
              className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
              aria-hidden="true"
            />

            <div className="relative flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                <span className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.17em] text-pink-100/60">
                  <span
                    className={cn('size-1.5 shrink-0 rounded-full bg-gradient-to-r', palette.gradient)}
                    aria-hidden="true"
                  />
                  <span className="truncate">{categoryName}</span>
                </span>
                {showVisibility ? <VisibilityBadge visibility={wish.visibility} compact /> : null}
              </div>
              <StatusBadge status={wish.status} className="shrink-0" />
            </div>

            <div className="relative mt-2.5 flex items-start gap-3">
              <CategoryIcon emoji={emoji} color={wish.category?.color ?? 'violet'} size={compact ? 'sm' : 'md'} />
              <h3 className="min-w-0 flex-1 pt-0.5 text-[1.1rem] font-bold leading-[1.25] tracking-[-0.018em] text-white">
                <span className="line-clamp-2">{wish.title}</span>
              </h3>
            </div>

            {wish.description ? (
              <p
                className={cn(
                  'relative mt-2.5 text-[13px] leading-relaxed text-white/55',
                  compact ? 'line-clamp-1' : 'line-clamp-2',
                )}
              >
                {wish.description}
              </p>
            ) : null}

            <div className="relative mt-3.5 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Avatar
                  emoji={wish.author?.avatar_emoji}
                  color={wish.author?.avatar_color}
                  size="xs"
                />
                <span className="truncate text-xs font-semibold text-white/62">
                  {wish.author?.display_name ?? 'Участник'}
                </span>
                <span className="size-1 shrink-0 rounded-full bg-white/25" aria-hidden="true" />
                <span className="shrink-0 text-[11.5px] text-white/45">
                  {formatShortDate(wish.created_at)}
                </span>
              </div>
              {metaRow}
            </div>
          </div>
        )}
      </Link>

      {footerAction ? (
        <div
          className={cn(
            'relative z-10 border-t border-white/[0.06] bg-white/[0.02] px-4 py-3',
            footerClassName,
          )}
        >
          {footerAction}
        </div>
      ) : null}
    </article>
  );
}
