import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import * as B from "@/lib/bus";
import type { BusOverview, BusTicket } from "@/lib/bus";

const money = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
const card = "rounded-2xl border border-white/10 bg-white/[.06] p-3";
const btn = "rounded-xl px-3 py-2 text-xs font-black disabled:opacity-40 ";
const gold = btn + "bg-[#d9b04c] text-[#14284b]", green = btn + "bg-emerald-500 text-[#06231a]", red = btn + "bg-red-500/80 text-white";

/** Coach booking for the Transit Hub and the Oasis Mainland bus stands: pick a departure, buy a seat, then board at the stand. */
export function BusPanel({ onClose }: { onClose: () => void }) {
  const [d, setD] = useState<BusOverview | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [route, setRoute] = useState<string | null>(null);
  const [, tick] = useState(0);
  const load = useCallback(async () => { try { setD(await B.busOverview()); setErr(null); } catch (e) { setErr(e instanceof Error ? e.message : "Could not load the bus board."); } }, []);
  useEffect(() => { void load(); const t = window.setInterval(() => { tick(n => n + 1); void load(); }, 15000); return () => window.clearInterval(t); }, [load]);
  const act = async (fn: () => Promise<unknown>, after?: (r: unknown) => void) => {
    if (busy) return; setBusy(true);
    try { const r = await fn() as { message?: string }; toast.success(r?.message ?? "Done"); after?.(r); await load(); window.dispatchEvent(new CustomEvent("lagos-refresh-player")); } catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong."); } finally { setBusy(false); }
  };
  const here = d?.here ?? "";
  const mine = (d?.routes ?? []).filter(r => r.from_slug === here && r.enabled);
  const sel = mine.find(r => r.id === route) ?? mine[0];
  const now = Date.now();
  const board = (t: BusTicket) => act(() => B.busRide(t.id), r => {
    const res = r as { location_id?: string };
    if (res.location_id) window.dispatchEvent(new CustomEvent("lagos-bus-arrived", { detail: { locationId: res.location_id } }));
    onClose();
  });
  return (<div className="absolute inset-0 z-[90] flex items-end justify-center bg-black/65 p-2 sm:items-center" onClick={onClose}>
    <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-[#0c1a33] text-white shadow-2xl" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between bg-gradient-to-r from-[#14284b] to-[#0e5a45] px-4 py-3">
        <div><div className="text-[10px] tracking-widest text-[#f0cf72]">🚌 OASIS COACHES</div><b className="text-sm">{d ? `Wallet ${money(d.balance)}` : "Loading…"}</b></div>
        <button onClick={onClose} aria-label="Close"><X size={18} /></button>
      </div>
      <div className="space-y-3 overflow-y-auto p-3 pb-6">
        {err && <p className="rounded-xl bg-red-500/20 p-3 text-xs font-bold text-red-200">{err}</p>}
        {!d && !err && <p className="p-6 text-center text-xs text-white/60">Loading…</p>}
        {d && <>
          <div className={card}>
            <b className="text-sm text-[#f0cf72]">Your tickets</b>
            {!d.tickets.some(t => t.status === "booked") && <p className="mt-2 text-xs text-white/60">No unused tickets.</p>}
            {d.tickets.filter(t => t.status === "booked").map(t => {
              const at = new Date(t.depart_at).getTime(), open = now >= at - 180000 && now <= at + 420000, here2 = t.from_slug === here;
              return <div key={t.id} className="mt-2 rounded-xl bg-white/5 p-2 text-xs">
                <div className="flex justify-between"><b>{t.from_name} → {t.to_name}</b><span className="text-white/60">{t.ref}</span></div>
                <div className="text-[10px] text-white/60">Departs {hhmm(t.depart_at)} · seat {t.seat} · {money(t.price)}</div>
                <div className="mt-2 flex gap-2">
                  <button className={green} disabled={busy || !open || !here2} onClick={() => void board(t)}>{!here2 ? "Board at " + t.from_name : open ? "Board now" : now < at ? "Boarding soon" : "Missed"}</button>
                  <button className={red} disabled={busy} onClick={() => void act(() => B.busCancel(t.id))}>Cancel</button>
                </div></div>;
            })}
          </div>
          <div className={card}>
            <b className="text-sm text-[#f0cf72]">Book a seat</b>
            {!mine.length ? <p className="mt-2 text-xs text-white/60">No coaches leave from here. Go to the Transit Hub or a mainland bus stand.</p> : <>
              <div className="mt-2 flex flex-wrap gap-1">{mine.map(r => <button key={r.id} onClick={() => setRoute(r.id)} className={"rounded-full px-3 py-1.5 text-[11px] font-black " + (sel?.id === r.id ? "bg-[#d9b04c] text-[#14284b]" : "bg-white/10 text-white/80")}>{r.to_name.replace(" Bus Stand", "")}</button>)}</div>
              {sel && <>
                <p className="mt-2 text-[11px] text-white/70">{sel.from_name} → {sel.to_name} · {money(sel.fare)} · about {sel.minutes} min. A coach leaves every 10 minutes.</p>
                <div className="mt-2 grid grid-cols-3 gap-2">{d.departures.slice(0, 9).map(dep => <button key={dep} className={gold} disabled={busy} onClick={() => void act(() => B.busBook(sel.id, dep))}>{hhmm(dep)}</button>)}</div>
              </>}</>}
          </div>
        </>}
      </div></div></div>);
}
