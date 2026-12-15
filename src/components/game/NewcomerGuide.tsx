import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { rp, refreshPlayer } from "@/lib/civic";
import { cityEventsNow, fmtHour } from "@/lib/cityEvents";

type Status = { steps: Record<string, boolean>; claimed: boolean; done: number };
const STEPS: { key: string; icon: string; title: string; hint: string }[] = [
  { key: "market", icon: "🛍️", title: "Visit a market", hint: "Walk into Market Square, the Mall or the Village Market." },
  { key: "village", icon: "🌴", title: "Discover the village", hint: "Travel to the village and step into any of its places." },
  { key: "work", icon: "💼", title: "Try a shift or a delivery", hint: "Finish a job shift, or complete the delivery / driver mission." },
  { key: "event", icon: "🎉", title: "Join a gathering", hint: "Go to the Beach, the Stadium or the Village Gathering." },
  { key: "home", icon: "🛋️", title: "Decorate your home", hint: "Buy a piece of furniture and place it in your home." },
];

/** Guided newcomer journey: five steps checked on the server from what you really did, then one reward bundle. */
export function NewcomerGuide({ ready }: { ready: boolean }) {
  const [s, setS] = useState<Status | null>(null), [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [, tick] = useState(0);
  const load = useCallback(() => { rp<Status>("newcomer_status").then(setS).catch(() => undefined); }, []);
  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(load, 6000), i = window.setInterval(() => { load(); tick(n => n + 1); }, 60000);
    window.addEventListener("lagos-refresh-player", load);
    return () => { window.clearTimeout(t); window.clearInterval(i); window.removeEventListener("lagos-refresh-player", load); };
  }, [ready, load]);
  if (!s || s.claimed) return null;
  const all = s.done >= STEPS.length, ev = cityEventsNow();
  const claim = async () => {
    setBusy(true);
    try { const r = await rp<{ message: string }>("newcomer_claim"); toast.success(r.message); refreshPlayer(); load(); setOpen(false); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Could not collect the rewards."); }
    finally { setBusy(false); }
  };
  if (!open) return <button type="button" onClick={() => { load(); setOpen(true); }} aria-label="Open newcomer guide" className="pointer-events-auto fixed left-2 top-28 z-[80] rounded-full border border-amber-300/40 bg-[#101a14]/85 px-3 py-1.5 text-[11px] font-bold text-amber-100 shadow-lg backdrop-blur-md">🧭 {s.done}/{STEPS.length}{all ? " · claim!" : ""}</button>;
  return <div className="pointer-events-auto fixed left-2 top-28 z-[90] max-h-[70vh] w-[min(88vw,320px)] overflow-y-auto rounded-2xl border border-amber-300/35 bg-[#0e1410]/95 p-3 text-white shadow-2xl backdrop-blur-xl">
    <div className="flex items-center justify-between"><b className="text-sm text-amber-200">🧭 Welcome to Oasis City</b><button type="button" onClick={() => setOpen(false)} aria-label="Close" className="px-1 text-white/50">✕</button></div>
    <p className="mt-1 text-[11px] text-white/60">Five steps to settle in. Reward: ₦25,000, a clothing item, a keepsake for your home and the title “Oasis Local”.</p>
    <ul className="mt-2 space-y-1.5">{STEPS.map(st => { const d = !!s.steps[st.key]; return <li key={st.key} className={"flex items-start gap-2 rounded-xl border p-2 " + (d ? "border-emerald-300/30 bg-emerald-300/10" : "border-white/10 bg-white/5")}>
      <span className="text-lg">{d ? "✅" : st.icon}</span><div className="min-w-0"><div className="text-xs font-bold">{st.title}</div><div className="text-[10px] text-white/55">{st.hint}</div></div></li>; })}</ul>
    <button type="button" disabled={!all || busy} onClick={() => void claim()} className="mt-3 w-full rounded-xl bg-gradient-to-b from-amber-300 to-amber-400 py-2 text-sm font-bold text-black disabled:opacity-40">{busy ? "…" : all ? "Collect rewards" : `${s.done}/${STEPS.length} done`}</button>
    <div className="mt-3 border-t border-white/10 pt-2"><div className="text-[11px] font-bold text-white/80">City calendar (Lagos time)</div>
      {ev.live.map(e => <div key={e.id} className="mt-1 text-[11px] text-emerald-200">● Now: {e.icon} {e.title} — {e.where} (until {fmtHour(e.to)})</div>)}
      {ev.next && <div className="mt-1 text-[11px] text-white/60">Next: {ev.next.ev.icon} {ev.next.ev.title} — {ev.next.when}, {ev.next.ev.where}</div>}
    </div>
  </div>;
}
