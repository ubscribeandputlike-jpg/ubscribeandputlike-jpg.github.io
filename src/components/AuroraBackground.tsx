export function AuroraBackground() {
  return (
    <div className="aurora-bg" aria-hidden="true">
      <div className="aurora-orb left-[-18%] top-[-8%] size-[70vw] max-h-[430px] max-w-[430px] animate-drift bg-violet-600/70" />
      <div className="aurora-orb right-[-22%] top-[18%] size-[62vw] max-h-[380px] max-w-[380px] animate-drift-late bg-pink-500/50" />
      <div className="aurora-orb bottom-[-18%] left-[20%] size-[74vw] max-h-[460px] max-w-[460px] animate-drift bg-fuchsia-700/35" />
      <div className="aurora-noise" />
    </div>
  );
}
