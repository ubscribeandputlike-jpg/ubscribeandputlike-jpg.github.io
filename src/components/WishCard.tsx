import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle } from 'lucide-react';
import type { Wish } from '../types';
import { PRIORITY_META } from '../lib/constants';
import { formatShortDate } from '../lib/format';
import { cn } from '../lib/utils';
import { Avatar } from './ui/Avatar';
import { StatusBadge, VisibilityBadge } from './ui/Badges';
import { CategoryIcon } from './ui/CategoryIcon';

interface WishCardProps {
  wish: Wish;
  showVisibility?: boolean;
  footerAction?: ReactNode;
  compact?: boolean;
  className?: string;
}

export function WishCard({
  wish,
  showVisibility = false,
  footerAction,
  compact = false,
  className,
}: WishCardProps) {
  const cover = compact ? undefined : wish.photos.find((photo) => photo.url);
  const commentCount = wish.comments.length;
  const reactionCount = wish.reactions.length;
  const categoryPalette = wish.category?.color ?? 'violet';

  return (
    <article
      className={cn(
        'group relative overflow-hidden rounded-[1.75rem]',
        compact ? 'glass-soft rounded-[1.5rem]' : 'glass',
        className,
      )}
    >
      <Link
        to={`/app/wish/${wish.id}`}
        className="block rounded-[1.75rem] outline-none focus-visible:ring-2 focus-visible:ring-pink-400/70"
        aria-label={`Открыть желание «${wish.title}»`}
      >
        {cover ? (
          <div className="relative h-44 overflow-hidden bg-white/[0.04]">
            <img
              src={cover.url ?? ''}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.035]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d0719] via-[#0d0719]/25 to-transparent" />
            <div className="absolute left-3.5 top-3.5 flex flex-wrap items-center gap-1.5">
              <StatusBadge status={wish.status} />
              {showVisibility ? <VisibilityBadge visibility={wish.visibility} compact /> : null}
            </div>
            {wish.photos.length > 1 ? (
              <span className="absolute right-3.5 top-3.5 rounded-full border border-white/15 bg-black/35 px-2.5 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-md">
                {wish.photos.length} фото
              </span>
            ) : null}
          </div>
        ) : null}

        <div className={cn(compact ? 'p-4' : 'p-4', cover && 'pt-3')}>
          <div className="flex items-start gap-3">
            <CategoryIcon
              emoji={wish.category?.emoji ?? '✨'}
              color={categoryPalette}
              size={compact ? 'sm' : 'md'}
              className={compact ? 'mt-0.5' : ''}
            />
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-pink-200/60">
                  {wish.category?.name ?? 'Без категории'}
                </span>
                {showVisibility && !cover ? (
                  <VisibilityBadge visibility={wish.visibility} compact />
                ) : null}
                {wish.priority === 'high' ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-200/80">
                    <span className={cn('size-1.5 rounded-full', PRIORITY_META.high.bar)} aria-hidden="true" />
                    Очень хочется
                  </span>
                ) : null}
              </div>
              <h3 className="line-clamp-2 text-[17px] font-bold leading-snug tracking-[-0.015em] text-white">
                {wish.title}
              </h3>
            </div>
            {!cover && !compact ? (
              <StatusBadge status={wish.status} className="mt-0.5 shrink-0" />
            ) : null}
            {compact ? <StatusBadge status={wish.status} className="mt-0.5 shrink-0" /> : null}
          </div>

          {wish.description ? (
            <p
              className={cn(
                'mt-2.5 text-[13px] leading-relaxed text-white/52',
                compact ? 'line-clamp-1' : 'line-clamp-2',
              )}
            >
              {wish.description}
            </p>
          ) : null}

          <div className="mt-3.5 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <Avatar
                emoji={wish.author?.avatar_emoji}
                color={wish.author?.avatar_color}
                size="xs"
              />
              <span className="truncate text-xs font-medium text-white/55">
                {wish.author?.display_name ?? 'Участник'}
              </span>
              <span className="text-white/20" aria-hidden="true">
                ·
              </span>
              <span className="shrink-0 text-xs text-white/38">{formatShortDate(wish.created_at)}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2.5 text-xs text-white/50">
              {reactionCount > 0 ? (
                <span className="inline-flex items-center gap-1" aria-label={`Реакций: ${reactionCount}`}>
                  <Heart className="size-3.5 fill-pink-400/70 text-pink-300" aria-hidden />
                  {reactionCount}
                </span>
              ) : null}
              {commentCount > 0 ? (
                <span className="inline-flex items-center gap-1" aria-label={`Комментариев: ${commentCount}`}>
                  <MessageCircle className="size-3.5" aria-hidden />
                  {commentCount}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </Link>

      {footerAction ? (
        <div className="relative z-10 border-t border-white/8 px-4 py-3">{footerAction}</div>
      ) : null}
    </article>
  );
}
