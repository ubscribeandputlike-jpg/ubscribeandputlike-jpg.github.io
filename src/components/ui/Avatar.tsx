import type { AvatarColor } from '../../types';
import { CATEGORY_COLORS } from '../../lib/constants';
import { cn } from '../../lib/utils';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: 'size-6 text-[13px] rounded-lg',
  sm: 'size-8 text-base rounded-xl',
  md: 'size-10 text-lg rounded-[0.95rem]',
  lg: 'size-12 text-xl rounded-2xl',
  xl: 'size-[4.5rem] text-3xl rounded-[1.6rem]',
};

interface AvatarProps {
  emoji?: string | null;
  color?: AvatarColor | null;
  size?: AvatarSize;
  className?: string;
  ring?: boolean;
}

export function Avatar({ emoji, color, size = 'md', className, ring = false }: AvatarProps) {
  const palette = CATEGORY_COLORS[color ?? 'violet'] ?? CATEGORY_COLORS.violet;
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center border border-white/20 bg-gradient-to-br leading-none shadow-[0_10px_24px_-12px_rgba(0,0,0,0.9)]',
        palette.gradient,
        SIZE_CLASSES[size],
        ring && 'ring-2 ring-white/20 ring-offset-2 ring-offset-[#0b0616]',
        className,
      )}
      aria-hidden="true"
    >
      <span className="translate-y-[-1px] drop-shadow-[0_2px_3px_rgba(0,0,0,0.25)]">
        {emoji?.trim() || '💜'}
      </span>
    </span>
  );
}
