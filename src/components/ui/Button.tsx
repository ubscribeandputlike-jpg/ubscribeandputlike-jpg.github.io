import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { Spinner } from './Spinner';

type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'border border-white/15 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500 text-white shadow-[0_18px_42px_-16px_rgba(236,72,153,0.8)] hover:brightness-110',
  secondary:
    'glass-soft border border-white/10 text-white/90 hover:border-white/16 hover:bg-white/10',
  soft: 'border border-white/8 bg-white/8 text-white/90 hover:bg-white/12',
  ghost: 'border border-transparent text-white/65 hover:bg-white/8 hover:text-white',
  danger:
    'border border-rose-400/25 bg-rose-500/15 text-rose-100 hover:bg-rose-500/25',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-9 rounded-xl px-3.5 text-[13px]',
  md: 'min-h-12 rounded-2xl px-4 text-sm',
  lg: 'min-h-14 rounded-2xl px-5 text-[15px]',
  icon: 'size-11 rounded-2xl p-0',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    leftIcon,
    rightIcon,
    fullWidth = false,
    className,
    children,
    disabled,
    type = 'button',
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'pressable inline-flex select-none items-center justify-center gap-2 font-semibold tracking-[-0.01em] disabled:opacity-55 disabled:saturate-50',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? <Spinner className="size-4" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
});
