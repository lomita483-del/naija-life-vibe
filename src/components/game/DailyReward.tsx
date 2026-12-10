import { useEffect, useState } from "react";
import { toast } from "sonner";
import { rp, refreshPlayer, naira } from "@/lib/civic";

type Status = { can_claim: boolean; streak: number; reward?: number };

/** Daily login reward: a small card that appears once a day with the current streak. */
export function DailyReward({ ready }: { ready: boolean }) {
  const [s, setS] = useState<Status | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => { rp<Status>("daily_reward_status").then(r => { if (r?.can_claim) setS(r); }).catch(() => undefined); }, 4000);
    return () => window.clearTimeout(t);
  }, [ready]);
  if (!s) return null;
  const claim = async () => {
    setBusy(true);
    try { const r = await rp<{ message: string }>("daily_reward_claim"); toast.success(r.message); refreshPlayer(); setS(null); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Could not collect the reward."); setS(null); }
    finally { setBusy(false); }
  };
  return <div className="fixed left-1/2 top-16 z-[90] w-[min(92vw,340px)] -translate-x-1/2 rounded-3xl border border-amber-300/40 bg-gradient-to-br from-[#2a2208]/95 to-[#0e1410]/95 p-4 text-white shadow-2xl backdrop-blur-xl">
    <div className="flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-300/15 text-2xl">🎁</div>
      <div className="min-w-0 flex-1"><div className="text-sm font-bold">Daily reward</div><div className="text-[11px] text-white/60">Day {s.streak} streak · {naira(s.reward ?? 0)}</div></div>
      <button onClick={() => setS(null)} aria-label="Later" className="text-xs text-white/40">Later</button></div>
    <div className="mt-3 flex gap-1">{Array.from({ length: 7 }, (_, i) => <span key={i} className={"h-1.5 flex-1 rounded-full " + (i < Math.min(s.streak, 7) ? "bg-amber-300" : "bg-white/15")} />)}</div>
    <button disabled={busy} onClick={() => void claim()} className="mt-3 w-full rounded-xl bg-gradient-to-b from-amber-300 to-amber-400 py-2.5 text-sm font-bold text-black disabled:opacity-60">{busy ? "Collecting…" : "Collect reward"}</button>
    <p className="mt-2 text-center text-[10px] text-white/40">Come back every day to grow your streak (up to day 7 pays the most).</p>
  </div>;
}
