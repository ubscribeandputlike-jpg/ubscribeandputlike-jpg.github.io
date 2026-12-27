export function AuroraBackground() {
  return (
    <div className="aurora-bg" aria-hidden="true">
      <div className="aurora-orb left-[-20%] top-[-10%] size-[82vw] max-h-[500px] max-w-[500px] animate-drift bg-[#6d28d9]/55" />
      <div className="aurora-orb right-[-24%] top-[12%] size-[66vw] max-h-[420px] max-w-[420px] animate-drift-late bg-[#f43f8e]/38" />
      <div className="aurora-orb bottom-[-22%] left-[8%] size-[84vw] max-h-[540px] max-w-[540px] animate-drift bg-[#2563eb]/25" />
      <div className="aurora-noise" />
    </div>
  );
}
