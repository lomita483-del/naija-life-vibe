import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { X } from "lucide-react";
import { carBuy, carCatalog, carSetActive, type CarRow } from "@/lib/garage";
const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");

export function DealershipPanel() {
  const [open, setOpen] = useState(false);
  const [cars, setCars] = useState<CarRow[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const load = useCallback(() => { void carCatalog().then(setCars).catch(e => toast.error((e as Error).message)); }, []);
  useEffect(() => { if (open) load(); }, [open, load]);
  const act = async (id: string, buy: boolean) => {
    setBusy(id);
    try { if (buy) await carBuy(id); else await carSetActive(id); toast.success(buy ? "🚗 Congratulations, it's yours!" : "Car selected"); window.dispatchEvent(new CustomEvent("lagos-car-changed")); window.dispatchEvent(new CustomEvent("lagos-refresh-player")); load(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(null); }
  };
  return <>
    <button type="button" onClick={() => setOpen(true)} className="fixed bottom-40 right-3 z-[60] rounded-full bg-gradient-to-r from-sky-400 to-indigo-500 px-4 py-3 text-xs font-black text-white shadow-xl">🚗 Browse cars</button>
    {open && createPortal(<div className="fixed inset-0 z-[260] flex items-end justify-center bg-black/60 p-3 sm:items-center" onClick={() => setOpen(false)}>
      <div className="max-h-[86vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl bg-[#0f1520] p-4 text-white shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between"><h2 className="text-sm font-black">🚗 Car Dealership</h2><button onClick={() => setOpen(false)} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full bg-white/10"><X size={16} /></button></div>
        <div className="mt-3 space-y-2">{cars.map(c => <div key={c.id} className="rounded-xl bg-white/5 p-3">
          <div className="flex items-center justify-between"><b className="text-sm">{c.name}</b>{c.active && <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[10px] font-black text-black">In use</span>}</div>
          <div className="mt-0.5 text-[10px] text-white/55">Top speed {c.top_speed} km/h · {c.seats} seats</div>
          <div className="mt-2 flex items-center justify-between"><b className="text-amber-300">{naira(c.price)}</b>
            {c.owned ? <button disabled={c.active || busy === c.id} onClick={() => void act(c.id, false)} className="rounded-lg bg-white/15 px-3 py-1.5 text-[11px] font-black disabled:opacity-40">{c.active ? "Selected" : "Use this car"}</button>
              : <button disabled={busy === c.id} onClick={() => void act(c.id, true)} className="rounded-lg bg-sky-400 px-3 py-1.5 text-[11px] font-black text-black disabled:opacity-50">{busy === c.id ? "…" : "Buy"}</button>}</div>
        </div>)}{cars.length === 0 && <p className="text-xs text-white/50">Loading cars…</p>}</div>
        <p className="mt-3 text-[10px] text-white/45">Your selected car is the one you drive when you take your own car out in the city.</p>
      </div>
    </div>, document.body)}
  </>;
}
