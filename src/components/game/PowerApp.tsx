import { useEffect, useState } from "react";
import { toast } from "sonner";
import { naira } from "@/lib/civic";
import { buyFuel, buyUnits, fmtMin, gridFlipInMin, gridOn, refreshPower, toggleDevice, usePower } from "@/lib/power";

const msg = (e: unknown) => e instanceof Error ? e.message : "Something went wrong.";

/** Phone app: prepaid meter, grid outlook, generator and inverter control. */
export function PowerApp() {
  const p = usePower();
  const [, tick] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void refreshPower(); const t = window.setInterval(() => tick(x => x + 1), 15000); return () => window.clearInterval(t); }, []);
  const run = async (f: () => Promise<string>) => { if (busy) return; setBusy(true); try { toast.success(await f()); } catch (e) { toast.error(msg(e)); } setBusy(false); };
  const on = gridOn(), flip = gridFlipInMin();
  if (!p) return <div className="p-6 text-center text-sm text-white/60">Loading your meter…</div>;
  const srcTxt = p.source === "grid" ? "City grid" : p.source === "generator" ? "Generator" : p.source === "inverter" ? "Inverter" : "No power";
  return <div className="space-y-3 p-3 text-white">
    <div className={"rounded-2xl p-3 " + (p.source === "none" ? "bg-red-900/50" : "bg-emerald-900/40")}>
      <div className="text-[11px] text-white/60">Your home is running on</div>
      <div className="text-xl font-black">{p.source === "none" ? "🕯️ " : "⚡ "}{srcTxt}</div>
      <div className="mt-1 text-[11px] text-white/70">City grid is <b>{on ? "ON" : "OFF"}</b> · {on ? "next cut" : "back on"} in about {fmtMin(flip)}. Cuts are rare but they happen.</div>
    </div>

    <div className="rounded-2xl bg-white/5 p-3">
      <div className="flex items-center justify-between"><b className="text-sm">Prepaid meter</b><span className="text-sm font-black">{Number(p.units).toFixed(1)} units</span></div>
      <p className="mt-1 text-[10px] text-white/55">{naira(p.unit_price)} per unit. A lamp, a fan or a TV each use a small amount while switched on; when the meter hits zero the grid stops powering your home. Wallet: {naira(p.balance)}</p>
      <div className="mt-2 grid grid-cols-4 gap-1.5">{[1000, 5000, 20000, 50000].map(n => <button key={n} disabled={busy} onClick={() => void run(() => buyUnits(n))} className="rounded-xl bg-emerald-400 px-1 py-2 text-[11px] font-black text-black disabled:opacity-50">{naira(n)}</button>)}</div>
    </div>

    <div className="rounded-2xl bg-white/5 p-3">
      <b className="text-sm">Generators &amp; inverters</b>
      {p.devices.length === 0 && <p className="mt-1 text-[11px] text-white/60">You don't have any yet. Buy a generator, an inverter or a solar inverter from Furniture → Power, place it in your home, and switch it on here or from the item itself. Grid → inverter → generator is the order your home draws from.</p>}
      {p.devices.map(d => <div key={d.id} className="mt-2 rounded-xl bg-black/25 p-2.5">
        <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold">{d.name}</span><span className={"text-[10px] font-black " + (d.on ? "text-emerald-300" : "text-white/50")}>{d.on ? "ON" : "OFF"}</span></div>
        {d.stored && <p className="mt-1 text-[10px] text-amber-300">In storage — place it in your home to use it.</p>}
        {d.kind === "generator"
          ? <><Bar v={d.fuel / d.tank} label={d.fuel.toFixed(1) + " / " + d.tank + " L fuel"} color="#f59e0b" />
            <div className="mt-2 flex gap-1.5"><button disabled={busy || d.stored} onClick={() => void run(() => toggleDevice(d.id))} className="flex-1 rounded-lg bg-white/10 py-1.5 text-[11px] font-bold disabled:opacity-40">{d.on ? "Switch off" : "Switch on"}</button>
              <button disabled={busy} onClick={() => void run(() => buyFuel(d.id, 5))} className="flex-1 rounded-lg bg-amber-400 py-1.5 text-[11px] font-black text-black disabled:opacity-40">+5 L · {naira(5 * p.fuel_price)}</button>
              <button disabled={busy} onClick={() => void run(() => buyFuel(d.id, d.tank))} className="flex-1 rounded-lg bg-amber-300 py-1.5 text-[11px] font-black text-black disabled:opacity-40">Fill up</button></div></>
          : <><Bar v={d.charge / d.batt} label={d.charge.toFixed(1) + " / " + d.batt + " units battery" + (d.solar ? " · solar +" + d.solar + "/h by day" : "")} color="#34d399" />
            <div className="mt-2"><button disabled={busy || d.stored} onClick={() => void run(() => toggleDevice(d.id))} className="w-full rounded-lg bg-white/10 py-1.5 text-[11px] font-bold disabled:opacity-40">{d.on ? "Switch off" : "Switch on"}</button></div></>}
      </div>)}
    </div>
    <p className="px-1 text-[10px] text-white/45">With no power at home your fun and energy drain and your health slowly drops. Appliances (lights, fans, TVs, speakers) only work while something is powering the house.</p>
  </div>;
}
function Bar({ v, label, color }: { v: number; label: string; color: string }) {
  return <div className="mt-1.5"><div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: Math.max(0, Math.min(100, v * 100)) + "%", background: color }} /></div><div className="mt-0.5 text-[10px] text-white/65">{label}</div></div>;
}
