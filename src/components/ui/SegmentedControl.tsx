import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

interface SegmentedControlProps<T extends string> {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
  size = 'md',
  disabled = false,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        'flex w-full items-center gap-1 rounded-2xl border border-white/8 bg-white/[0.045] p-1',
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              'pressable flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 font-semibold transition-colors disabled:opacity-50',
              size === 'sm' ? 'min-h-9 text-xs' : 'min-h-11 text-[13px]',
              active
                ? 'bg-gradient-to-r from-violet-500/90 to-pink-500/90 text-white shadow-[0_10px_24px_-12px_rgba(236,72,153,0.9)]'
                : 'text-white/50 hover:bg-white/5 hover:text-white/80',
            )}
          >
            {Icon ? <Icon className="size-4 shrink-0" aria-hidden /> : null}
            <span className="truncate">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
