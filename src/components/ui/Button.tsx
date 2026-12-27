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
  primary: 'btn-brand border border-white/15 text-white hover:brightness-[1.08]',
  secondary:
    'glass-soft border border-white/10 text-white/90 hover:border-white/16 hover:bg-white/[0.09]',
  soft: 'border border-white/[0.08] bg-white/[0.065] text-white/90 hover:bg-white/[0.11]',
  ghost: 'border border-transparent text-white/65 hover:bg-white/[0.07] hover:text-white',
  danger:
    'border border-rose-400/25 bg-rose-500/[0.14] text-rose-50 hover:border-rose-300/35 hover:bg-rose-500/25',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-9 rounded-[0.9rem] px-3.5 text-[13px]',
  md: 'min-h-12 rounded-[1.1rem] px-4 text-sm',
  lg: 'min-h-[3.4rem] rounded-[1.25rem] px-5 text-[15px]',
  icon: 'size-11 rounded-[1.05rem] p-0',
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
        'pressable inline-flex select-none items-center justify-center gap-2 font-semibold tracking-[-0.01em] disabled:opacity-50 disabled:saturate-50',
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
