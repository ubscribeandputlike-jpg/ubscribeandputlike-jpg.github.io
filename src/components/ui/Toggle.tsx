import { cn } from '../../lib/utils';

interface ToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label: string;
  className?: string;
}

export function Toggle({ checked, onChange, disabled = false, label, className }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'pressable relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors disabled:opacity-50',
        checked
          ? 'border-white/20 bg-gradient-to-r from-violet-500 to-pink-500 shadow-[0_8px_22px_-10px_rgba(236,72,153,0.9)]'
          : 'border-white/10 bg-white/8',
        className,
      )}
    >
      <span
        className={cn(
          'block size-[1.375rem] rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.35)] transition-transform duration-200',
          checked ? 'translate-x-[1.25rem]' : 'translate-x-0',
        )}
        aria-hidden="true"
      />
    </button>
  );
}
