import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { X } from "lucide-react";
import { unitBuyInterior, unitDues, unitMarket, unitPayDues, unitRent, type Due, type Market } from "@/lib/units";

export type Office = "reception" | "buy" | "rent_estate" | "rent_res" | "dues";
const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
const OFFICES: [Office, string, string][] = [
  ["buy", "🏛️ Office 1 · Buy a home", "Choose one private home in the mapped Estate or Residential Area. Estate homes include a 35×35m expandable, three-floor interior; residential homes are fixed at 14×14m."],
  ["rent_estate", "🏘️ Office 2 · Rent in the Estate", "Rent one private interior inside an estate house."],
  ["rent_res", "🏠 Office 3 · Rent in the Residential Area", "Rent one private interior inside a residential house."],
  ["dues", "🧾 Office 4 · Pay rent & dues", "Pay upcoming rent and extend your stay."],
];
const TITLE: Record<Office, string> = { reception: "💁 Receptionist", buy: "🏛️ Buy a building", rent_estate: "🏘️ Rent in the Estate", rent_res: "🏠 Rent in the Residential Area", dues: "🧾 Pay rent & dues" };
const label = (code: string) => (code.startsWith("est") ? "Estate House " : "Residential House ") + Number(code.slice(4));

export function AuctionPanel({ office, onSwitch, onClose, onChanged }: { office: Office; onSwitch: (o: Office) => void; onClose: () => void; onChanged?: () => void }) {
  const [busy, setBusy] = useState("");
  const run = async (key: string, fn: () => Promise<{ message: string }>, after: () => Promise<void>) => {
    setBusy(key);
    try { const r = await fn(); toast.success(r.message); onChanged?.(); await after(); } catch (e) { toast.error((e as Error).message); } finally { setBusy(""); }
  };
  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/60 p-3 sm:items-center" onClick={onClose}>
      <div className="max-h-[88vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-amber-300/25 bg-[#14110a] p-4 text-white shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between"><h2 className="text-sm font-black text-amber-200">{TITLE[office]}</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full bg-white/10"><X size={16} /></button></div>
        {office === "reception" && <div className="mt-3 space-y-2">
          <p className="text-xs text-white/70">Welcome to the Auction House. Which office do you need? You can walk to any office or go straight there:</p>
          {OFFICES.map(([id, t, d]) => <button key={id} onClick={() => onSwitch(id)} className="block w-full rounded-xl border border-white/10 bg-white/5 p-3 text-left"><div className="text-sm font-black">{t}</div><div className="text-[11px] text-white/60">{d}</div></button>)}
        </div>}
        {(office === "buy" || office === "rent_estate" || office === "rent_res") && <Market office={office} busy={busy} run={run} />}
        {office === "dues" && <Dues busy={busy} run={run} />}
        {office !== "reception" && <button onClick={() => onSwitch("reception")} className="mt-3 w-full rounded-lg bg-white/10 py-2 text-xs font-bold">Back to reception</button>}
      </div>
    </div>, document.body);
}

type Run = (key: string, fn: () => Promise<{ message: string }>, after: () => Promise<void>) => Promise<void>;

function Market({ office, busy, run }: { office: Office; busy: string; run: Run }) {
  const [area, setArea] = useState<"estate" | "residential">(office === "rent_res" ? "residential" : "estate");
  const [m, setM] = useState<Market | null>(null);
  const [err, setErr] = useState("");
  const refresh = useCallback(async () => { try { setM(await unitMarket(area)); setErr(""); } catch (e) { setErr((e as Error).message); } }, [area]);
  useEffect(() => { void refresh(); }, [refresh]);
  const buying = office === "buy";
  return <div className="mt-3 space-y-2">
    {buying && <div className="grid grid-cols-2 gap-2">{(["estate", "residential"] as const).map(a => <button key={a} onClick={() => setArea(a)} className={"rounded-lg py-2 text-xs font-black " + (area === a ? "bg-amber-300 text-black" : "bg-white/10")}>{a === "estate" ? "Estate" : "Residential"}</button>)}</div>}
    {m && <p className="text-[11px] text-white/60">{buying ? `Buy one private home: ${naira(Math.round(m.buy_price / 5))}. Estate: 35×35m, expandable, Ground + 1st + 2nd floors. Residential: 14×14m, fixed.` : `Rent one private home for 30 days: ${naira(m.rent_price)}. Estate homes open at 35×35m with three floors; residential homes stay 14×14m.`}</p>}
    {!m && !err && <p className="text-xs text-white/60">Loading…</p>}
    {err && <p className="rounded-lg bg-red-400/10 p-2 text-xs text-red-200">{err}</p>}
    {m?.buildings.map(b => <div key={b.code} className="rounded-xl border border-white/10 bg-white/5 p-3">
      <div className="flex items-center justify-between"><div className="text-sm font-black">{label(b.code)}</div><div className="text-[11px] text-white/60">{b.vacant}/5 empty</div></div>
      <div className="mt-2 grid grid-cols-5 gap-1.5">{b.slots.map(s => buying
        ? <button key={s.slot} disabled={!!busy || !s.vacant} onClick={() => run("y" + b.code + s.slot, () => unitBuyInterior(b.code, s.slot), refresh)} className="rounded-lg bg-amber-300/90 py-2 text-[11px] font-black text-[#1d1a0e] disabled:bg-white/5 disabled:text-white/30">{s.vacant ? "Buy " + s.slot : "#" + s.slot + " ✕"}</button>
        : <button key={s.slot} disabled={!!busy || !s.vacant} onClick={() => run("r" + b.code + s.slot, () => unitRent(b.code, s.slot), refresh)} className="rounded-lg bg-sky-400/25 py-2 text-[11px] font-black text-sky-100 disabled:bg-white/5 disabled:text-white/30">{s.vacant ? "Rent " + s.slot : "#" + s.slot + " ✕"}</button>)}</div>
    </div>)}
  </div>;
}

function Dues({ busy, run }: { busy: string; run: Run }) {
  const [rows, setRows] = useState<Due[] | null>(null);
  const [err, setErr] = useState("");
  const refresh = useCallback(async () => { try { setRows(await unitDues()); setErr(""); } catch (e) { setErr((e as Error).message); } }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  return <div className="mt-3 space-y-2">
    {!rows && !err && <p className="text-xs text-white/60">Loading…</p>}
    {err && <p className="rounded-lg bg-red-400/10 p-2 text-xs text-red-200">{err}</p>}
    {rows?.length === 0 && <p className="text-xs text-white/60">You have no rented or owned interiors yet.</p>}
    {rows?.map(d => <div key={d.building_code + d.slot} className="rounded-xl border border-white/10 bg-white/5 p-3">
      <div className="text-sm font-black">{label(d.building_code)} · Interior {d.slot}</div>
      {d.mode === "owned" ? <div className="text-[11px] text-emerald-200">Owned. No rent due.</div> : <>
        <div className="text-[11px] text-white/60">Paid until {d.rent_until ? new Date(d.rent_until).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) : "-"}</div>
        <button disabled={!!busy} onClick={() => run("d" + d.building_code + d.slot, () => unitPayDues(d.building_code, d.slot), refresh)} className="mt-2 w-full rounded-lg bg-amber-300 px-2 py-2 text-[11px] font-black text-[#1d1a0e] disabled:opacity-40">Pay 30 days · {naira(d.price)}</button></>}
    </div>)}
  </div>;
}
