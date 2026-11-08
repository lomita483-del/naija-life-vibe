import { useEffect, useState } from "react";
import { toast } from "sonner";
import { unitPendingKnocks, unitRespondKnock, type Knock } from "@/lib/units";
import { isGuest } from "@/lib/guest";

/** Owners see a prompt when someone knocks on their interior. */
export function KnockNotifier() {
  const [knocks, setKnocks] = useState<Knock[]>([]);
  useEffect(() => {
    if (isGuest()) return;
    let alive = true;
    const tick = async () => { try { const k = await unitPendingKnocks(); if (alive) setKnocks(k); } catch { /* not signed in */ } };
    void tick(); const t = window.setInterval(tick, 4000);
    return () => { alive = false; window.clearInterval(t); };
  }, []);
  const k = knocks[0];
  if (!k) return null;
  const answer = async (accept: boolean) => {
    setKnocks(list => list.filter(x => x.id !== k.id));
    try { await unitRespondKnock(k.id, accept); toast.success(accept ? `Let ${k.visitor_name} in` : "Declined"); } catch (e) { toast.error((e as Error).message); }
  };
  return <div className="fixed left-1/2 top-20 z-[270] w-[min(340px,92vw)] -translate-x-1/2 rounded-2xl border border-sky-300/40 bg-black/90 p-4 text-center text-white shadow-2xl">
    <div className="text-sm font-black">🚪 {k.visitor_name} is knocking</div>
    <div className="mt-1 text-[11px] text-white/60">Interior {k.slot} · {k.building_code}</div>
    <div className="mt-3 grid grid-cols-2 gap-2">
      <button onClick={() => void answer(true)} className="rounded-lg bg-emerald-400 px-3 py-2 text-xs font-black text-black">Open the door</button>
      <button onClick={() => void answer(false)} className="rounded-lg bg-white/15 px-3 py-2 text-xs font-black">Decline</button>
    </div>
  </div>;
}
