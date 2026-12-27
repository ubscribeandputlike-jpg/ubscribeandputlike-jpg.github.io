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
        'surface-inset flex w-full items-center gap-1 rounded-[1.3rem] p-1',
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
              'pressable flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[1rem] font-semibold transition-all duration-300 disabled:opacity-50',
              size === 'sm'
                ? 'min-h-9 px-2 text-[11.5px] min-[360px]:text-xs'
                : 'min-h-11 px-2.5 text-[13px]',
              active
                ? 'btn-brand border border-white/15 text-white'
                : 'text-white/50 hover:bg-white/[0.05] hover:text-white/82',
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
