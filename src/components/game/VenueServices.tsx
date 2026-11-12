import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { rp, naira, refreshPlayer } from "@/lib/civic";
import { logSpend } from "@/lib/spendLog";

type Item = { sid: string; name: string; icon: string; descr: string; cost: number; reward_min: number; reward_max: number; hunger: number; energy: number; health: number; fun: number; social: number; hygiene: number; skill: string | null; min_level: number; game: boolean; wait: number };
type Cat = { items: Item[]; skills: Record<string, { xp: number; level: number }> };
const EFFECTS: [keyof Item, string][] = [["hunger", "🍽 food"], ["energy", "⚡ energy"], ["health", "❤️ health"], ["fun", "🎉 fun"], ["social", "💬 social"], ["hygiene", "🧼 clean"]];

/** Timing mini-game: stop the moving marker inside the green zone, three rounds. Returns a 0-100 score. */
function TimingGame({ title, onDone, onCancel }: { title: string; onDone: (score: number) => void; onCancel: () => void }) {
  const [round, setRound] = useState(0), [scores, setScores] = useState<number[]>([]), [pos, setPos] = useState(0), [last, setLast] = useState<number | null>(null);
  const zone = useRef({ c: .5, w: .16 }), dir = useRef(1), p = useRef(0), raf = useRef(0);
  useEffect(() => {
    zone.current = { c: .2 + Math.random() * .6, w: Math.max(.08, .18 - round * .03) };
    let prev = performance.now();
    const tick = (t: number) => { const dt = (t - prev) / 1000; prev = t; p.current += dir.current * dt * (.9 + round * .35); if (p.current > 1) { p.current = 1; dir.current = -1; } if (p.current < 0) { p.current = 0; dir.current = 1; } setPos(p.current); raf.current = requestAnimationFrame(tick); };
    raf.current = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf.current);
  }, [round]);
  const stop = () => {
    const d = Math.abs(p.current - zone.current.c), s = Math.max(0, Math.round(100 - Math.max(0, d - zone.current.w / 2) * 260));
    setLast(s); const next = [...scores, s]; setScores(next);
    if (next.length >= 3) { cancelAnimationFrame(raf.current); window.setTimeout(() => onDone(Math.round(next.reduce((a, b) => a + b, 0) / next.length)), 450); } else window.setTimeout(() => { setLast(null); setRound(r => r + 1); }, 450);
  };
  return <div className="fixed inset-0 z-[400] grid place-items-center bg-black/70 p-4" onClick={e => e.stopPropagation()}>
    <div className="w-[min(92vw,360px)] rounded-3xl border border-white/10 bg-[#101713] p-5 text-center text-white shadow-2xl">
      <p className="text-sm font-black">{title}</p><p className="mt-1 text-[11px] text-white/60">Tap STOP when the marker is in the green zone. Round {Math.min(round + 1, 3)} of 3</p>
      <div className="relative mx-auto mt-5 h-9 w-full overflow-hidden rounded-full bg-white/10">
        <div className="absolute top-0 h-full rounded-full bg-emerald-400/70" style={{ left: `${(zone.current.c - zone.current.w / 2) * 100}%`, width: `${zone.current.w * 100}%` }} />
        <div className="absolute top-0 h-full w-1.5 rounded bg-white shadow" style={{ left: `calc(${pos * 100}% - 3px)` }} />
      </div>
      <p className="mt-3 h-5 text-sm font-black text-amber-300">{last !== null ? (last >= 85 ? "Perfect! " : last >= 55 ? "Good! " : "Missed ") + last : ""}</p>
      <div className="mt-2 flex gap-2"><button onClick={onCancel} className="flex-1 rounded-xl bg-white/10 py-3 text-xs font-bold">Cancel</button><button onClick={stop} disabled={last !== null} className="flex-[2] rounded-xl bg-emerald-500 py-3 text-sm font-black text-black disabled:opacity-50">STOP</button></div>
    </div></div>;
}

export function VenueServices({ slug, label = "Services here", className = "" }: { slug: string; label?: string; className?: string }) {
  const [cat, setCat] = useState<Cat | null>(null), [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [game, setGame] = useState<Item | null>(null), [, tick] = useState(0);
  const load = useCallback(() => { void rp<Cat>("venue_catalog", { _slug: slug }).then(setCat).catch(() => setCat({ items: [], skills: {} })); }, [slug]);
  useEffect(() => { setCat(null); load(); }, [load]);
  useEffect(() => { if (!open) return; const t = window.setInterval(() => tick(n => n + 1), 1000); return () => window.clearInterval(t); }, [open]);
  const go = async (it: Item, score = 60) => {
    setBusy(true);
    try {
      const r = await rp<{ name: string; paid: number; earned: number; score: number; skill: string | null; gain: number; level_before: number; level_after: number }>("venue_do", { _slug: slug, _sid: it.sid, _score: score });
      const bits = [r.earned > 0 ? `+${naira(r.earned)}` : "", r.paid > 0 ? `−${naira(r.paid)}` : ""].filter(Boolean).join("  ");
      toast.success(`${it.icon} ${it.name} done${bits ? "  " + bits : ""}`);
      if (r.paid > 0) logSpend(`${it.name} (${naira(r.paid)})`, r.paid);
      if (r.skill && r.level_after > r.level_before) toast.success(`⬆️ ${r.skill[0]!.toUpperCase() + r.skill.slice(1)} is now level ${r.level_after}`);
      refreshPlayer(); load();
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  if (!cat || cat.items.length === 0) return null;
  const skills = Object.entries(cat.skills);
  return <>
    <button type="button" onClick={() => setOpen(true)} className={className || "rounded-xl bg-amber-400 px-4 py-3 text-sm font-black text-black shadow-lg"}>{label}</button>
    {open && createPortal(<div className="fixed inset-0 z-[300] flex items-end justify-center bg-black/60 sm:items-center" onClick={() => setOpen(false)}>
      <div className="max-h-[82vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/10 bg-[#101713] p-4 text-white shadow-2xl sm:rounded-3xl" onClick={e => e.stopPropagation()}>
        <div className="mb-2 flex items-center justify-between"><h2 className="text-base font-black">What you can do here</h2><button onClick={() => setOpen(false)} className="rounded-full bg-white/10 px-3 py-1 text-xs">Close</button></div>
        {skills.length > 0 && <div className="mb-3 flex flex-wrap gap-1.5">{skills.map(([k, v]) => <span key={k} className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-bold text-emerald-200">{k} Lv {v.level}</span>)}</div>}
        {cat.items.map(it => {
          const locked = it.skill && it.min_level > (cat.skills[it.skill]?.level ?? 0), cd = it.wait > 0;
          return <div key={it.sid} className="mb-2 rounded-2xl bg-white/[.06] p-3">
            <div className="flex items-start justify-between gap-2"><div className="min-w-0"><b className="block text-sm">{it.icon} {it.name}</b><span className="text-[11px] text-white/60">{it.descr}</span></div>
              <button disabled={busy || cd || !!locked} onClick={() => it.game ? setGame(it) : void go(it)} className="shrink-0 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-black text-black disabled:bg-white/15 disabled:text-white/40">
                {locked ? `Need ${it.skill} Lv ${it.min_level}` : cd ? `${Math.floor(it.wait / 60)}:${String(it.wait % 60).padStart(2, "0")}` : it.reward_max > 0 ? "Work" : it.cost > 0 ? naira(it.cost) : "Do it"}</button></div>
            <div className="mt-1.5 flex flex-wrap gap-1 text-[10px] font-bold">
              {it.cost > 0 && <span className="rounded bg-rose-400/15 px-1.5 py-0.5 text-rose-200">costs {naira(it.cost)}</span>}
              {it.reward_max > 0 && <span className="rounded bg-amber-400/15 px-1.5 py-0.5 text-amber-200">earn {naira(it.reward_min)}–{naira(it.reward_max)}</span>}
              {EFFECTS.map(([k, l]) => { const v = it[k] as number; return v ? <span key={k} className={"rounded px-1.5 py-0.5 " + (v > 0 ? "bg-emerald-400/15 text-emerald-200" : "bg-white/10 text-white/60")}>{l} {v > 0 ? "+" : ""}{v}</span> : null; })}
              {it.game && <span className="rounded bg-sky-400/15 px-1.5 py-0.5 text-sky-200">mini-game</span>}
            </div></div>;
        })}
      </div>
      {game && <TimingGame title={`${game.icon} ${game.name}`} onCancel={() => setGame(null)} onDone={s => { const g = game; setGame(null); void go(g, s); }} />}
    </div>, document.body)}
  </>;
}
