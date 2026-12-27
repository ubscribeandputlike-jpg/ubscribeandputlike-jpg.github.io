import type { AvatarColor } from '../../types';
import { CATEGORY_COLORS } from '../../lib/constants';
import { cn } from '../../lib/utils';

type CategoryIconSize = 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CLASSES: Record<CategoryIconSize, string> = {
  sm: 'size-9 rounded-xl text-[17px]',
  md: 'size-11 rounded-2xl text-xl',
  lg: 'size-14 rounded-[1.25rem] text-[26px]',
  xl: 'size-20 rounded-[1.7rem] text-[2.4rem]',
};

interface CategoryIconProps {
  emoji?: string | null;
  color?: AvatarColor | null;
  size?: CategoryIconSize;
  className?: string;
  glow?: boolean;
}

export function CategoryIcon({
  emoji,
  color,
  size = 'md',
  className,
  glow = true,
}: CategoryIconProps) {
  const palette = CATEGORY_COLORS[color ?? 'violet'] ?? CATEGORY_COLORS.violet;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center border border-white/20 bg-gradient-to-br leading-none',
        palette.gradient,
        glow && palette.glow,
        SIZE_CLASSES[size],
        className,
      )}
      aria-hidden="true"
    >
      <span className="translate-y-[-1px] drop-shadow-[0_3px_5px_rgba(0,0,0,0.25)]">
        {emoji?.trim() || '✨'}
      </span>
    </span>
  );
}
