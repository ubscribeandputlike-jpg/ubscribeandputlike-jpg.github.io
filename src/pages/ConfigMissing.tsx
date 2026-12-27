import { Database, ExternalLink, KeyRound, Terminal } from 'lucide-react';
import { Logo } from '../components/ui/Logo';

const steps = [
  {
    icon: Database,
    title: 'Создайте проект Supabase',
    text: 'На supabase.com создайте бесплатный проект. Дождитесь, пока база будет готова.',
  },
  {
    icon: Terminal,
    title: 'Примените SQL-миграции',
    text: 'В SQL Editor по очереди выполните три файла из supabase/migrations: 0001_schema, 0002_rls, 0003_storage_realtime.',
  },
  {
    icon: KeyRound,
    title: 'Добавьте публичные ключи',
    text: 'Скопируйте Project URL и anon (publishable) key из Supabase → Project Settings → API в файл .env.local.',
  },
];

const envSample = `VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key`;

export function ConfigMissing() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-4 py-10 pt-[max(2.5rem,env(safe-area-inset-top))]">
      <div className="mb-7 text-center">
        <Logo className="justify-center" />
        <h1 className="mt-6 font-display text-[2.1rem] font-semibold leading-tight tracking-[-0.02em] text-white">
          Осталось подключить <span className="text-gradient-pink italic">Supabase</span>
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/55">
          Интерфейс приложения уже собран, но база данных, вход и хранение фото работают через ваш
          собственный проект Supabase. Это займёт около пяти минут.
        </p>
      </div>

      <div className="glass ring-gradient space-y-4 rounded-[2.05rem] p-5 sm:p-6">
        {steps.map((step, index) => {
          const Icon = step.icon;
          return (
            <div key={step.title} className="flex items-start gap-3.5">
              <span className="relative flex size-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-violet-500/25 to-pink-500/20 text-pink-100">
                <Icon className="size-[18px]" aria-hidden />
                <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-pink-500 text-[10px] font-bold text-white">
                  {index + 1}
                </span>
              </span>
              <div className="min-w-0 pt-0.5">
                <h2 className="text-sm font-bold text-white">{step.title}</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-white/50">{step.text}</p>
              </div>
            </div>
          );
        })}

        <div className="divider" />

        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-white/40">
            Создайте файл .env.local в корне проекта
          </p>
          <pre className="overflow-x-auto rounded-2xl border border-white/8 bg-black/35 p-3.5 text-xs leading-relaxed text-pink-100/90">
            <code>{envSample}</code>
          </pre>
          <p className="mt-2.5 text-xs leading-relaxed text-white/40">
            Используйте только публичный anon / publishable key. Service Role Key в браузерном
            приложении хранить нельзя.
          </p>
        </div>

        <div className="rounded-2xl border border-amber-300/15 bg-amber-400/8 px-4 py-3 text-xs leading-relaxed text-amber-100/75">
          После изменения <code className="font-mono text-amber-50">.env.local</code> перезапустите{' '}
          <code className="font-mono text-amber-50">npm run dev</code>. Подробная инструкция — в README.md.
        </div>

        <a
          href="https://supabase.com/dashboard"
          target="_blank"
          rel="noopener noreferrer"
          className="pressable inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/6 px-4 text-sm font-semibold text-white/85 transition hover:bg-white/10"
        >
          Открыть Supabase Dashboard
          <ExternalLink className="size-4" aria-hidden />
        </a>
      </div>
    </div>
  );
}
