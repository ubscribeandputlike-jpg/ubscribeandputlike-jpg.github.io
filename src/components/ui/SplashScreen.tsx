import { LogoMark } from './Logo';
import { Spinner } from './Spinner';

export function SplashScreen({ label = 'Загружаем…' }: { label?: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <span className="relative flex items-center justify-center">
        <span
          className="absolute -inset-4 animate-glow rounded-[2rem] bg-gradient-to-br from-violet-500/55 to-pink-500/50 blur-2xl"
          aria-hidden="true"
        />
        <LogoMark className="relative size-[4.5rem] animate-heartbeat rounded-[1.5rem]" />
      </span>
      <div>
        <p className="text-sm font-extrabold tracking-[0.3em] text-white">US TWO</p>
        <p className="mt-2 font-display text-base italic text-white/48">{label}</p>
      </div>
      <Spinner className="size-5 text-pink-200/70" />
    </div>
  );
}
