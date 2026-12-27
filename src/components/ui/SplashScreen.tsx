import { LogoMark } from './Logo';
import { Spinner } from './Spinner';

export function SplashScreen({ label = 'Загружаем…' }: { label?: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <LogoMark className="size-[4.5rem] animate-heartbeat rounded-[1.5rem]" />
      <div>
        <p className="text-sm font-extrabold tracking-[0.28em] text-white">US TWO</p>
        <p className="mt-2 font-display text-base italic text-white/45">{label}</p>
      </div>
      <Spinner className="size-5 text-pink-200/70" />
    </div>
  );
}
