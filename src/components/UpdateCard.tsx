import type { ReactNode } from "react";

/** The one look for every "new version" notice (installed app banner, required-update screen, web banner). */
export const noteLines = (s: string) => s.split(/\r?\n/).map(l => l.replace(/^\s*[-•*✦]+\s*/, "").trim()).filter((l, i, a) => l && a.indexOf(l) === i).slice(0, 12);

export function UpdateCard({ badge, title, chips, notes, action, actionLabel, onClose, footer, full }: {
  badge: string; title: string; chips?: ReactNode; notes?: string; action: () => void; actionLabel: string; onClose?: () => void; footer?: ReactNode; full?: boolean;
}) {
  const lines = noteLines(notes ?? "");
  const card = <div className="uc-card pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-3xl border border-amber-300/40 text-left text-white shadow-[0_20px_60px_rgba(0,0,0,.55)]" style={{ background: "linear-gradient(160deg,#17251f 0%,#0b1411 55%,#1a1608 100%)" }}>
    <style>{`@keyframes uc-in{from{opacity:0;transform:translateY(18px) scale(.97)}to{opacity:1;transform:none}}@keyframes uc-glow{0%,100%{box-shadow:0 0 0 0 rgba(252,211,77,.55)}50%{box-shadow:0 0 0 9px rgba(252,211,77,0)}}.uc-card{animation:uc-in .35s ease-out}.uc-btn{animation:uc-glow 2s infinite}`}</style>
    <div aria-hidden className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-amber-300/15 blur-2xl" />
    <div className="relative p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl" style={{ background: "linear-gradient(135deg,#fcd34d,#f59e0b)", color: "#111" }}>{badge}</div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-black uppercase tracking-[.18em] text-amber-300">Oasis City RP</div>
          <div className="text-base font-black leading-tight">{title}</div>
          {chips && <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">{chips}</div>}
        </div>
        {onClose && <button type="button" aria-label="Close" onClick={onClose} className="rounded-full bg-white/10 px-2 py-1 text-xs opacity-70 active:scale-95">✕</button>}
      </div>
      {lines.length > 0 && <div className="mt-3 rounded-2xl border border-white/10 bg-black/25 p-3">
        <div className="mb-1.5 text-[10px] font-black uppercase tracking-[.16em] text-white/45">What's new</div>
        <ul className="max-h-44 space-y-1.5 overflow-y-auto pr-1 text-[12px] leading-snug text-white/90">{lines.map((l, i) => <li key={i} className="flex gap-2"><span className="mt-[1px] text-amber-300">✦</span><span>{l}</span></li>)}</ul>
      </div>}
      <button type="button" onClick={action} className="uc-btn mt-3 w-full rounded-2xl px-4 py-3 text-sm font-black text-black active:scale-[.98]" style={{ background: "linear-gradient(135deg,#fde68a,#f59e0b)" }}>{actionLabel}</button>
      {footer && <div className="mt-2 text-center text-[10.5px] leading-snug text-white/45">{footer}</div>}
    </div>
  </div>;
  return full ? <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">{card}</div> : card;
}
