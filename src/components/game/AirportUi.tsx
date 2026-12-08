import { useCallback, useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import * as A from "@/lib/airport";
import type { AirOverview, AirFlight, AirBooking } from "@/lib/airport";
import { AIRPORT_FLOORS } from "@/components/game/airportInterior";

const money = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
const hhmm = (iso: string, delay = 0) => new Date(new Date(iso).getTime() + delay * 60000).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
const TABS = [["board", "Boards"], ["book", "Book"], ["trips", "Trips"], ["careers", "Careers"], ["shop", "Shops"], ["manage", "Manage"]] as const;
type Tab = (typeof TABS)[number][0];
const card = "rounded-2xl border border-white/10 bg-white/[.06] p-3";
const btn = "rounded-xl px-3 py-2 text-xs font-black disabled:opacity-40 ";
const gold = btn + "bg-[#d9b04c] text-[#14284b]", green = btn + "bg-emerald-500 text-[#06231a]", ghost = btn + "bg-white/10 text-white", red = btn + "bg-red-500/80 text-white";

/** The airport screens: departures board, booking, trips (check-in, boarding pass, cancel, reschedule), careers, shops and management. Every action is a server RPC. */
export function AirportPanel({ tab: start, onClose }: { tab: string; onClose: () => void }) {
  const [shopFilter] = useState(start.startsWith("shop:") ? start.slice(5) : "");
  const [tab, setTab] = useState<Tab>((start.startsWith("shop:") ? "shop" : start) as Tab);
  const [d, setD] = useState<AirOverview | null>(null);
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { try { setD(await A.airOverview()); setErr(null); } catch (e) { setErr(e instanceof Error ? e.message : "Could not load the airport."); } }, []);
  useEffect(() => { void load(); const t = window.setInterval(() => void load(), 15000); return () => window.clearInterval(t); }, [load]);
  const act = async (fn: () => Promise<unknown>, ok?: string) => {
    if (busy) return; setBusy(true);
    try { const r = await fn() as { message?: string } | undefined; toast.success(ok ?? r?.message ?? "Done"); await load(); } catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong."); } finally { setBusy(false); }
  };
  const tabs = TABS.filter(([k]) => k !== "manage" || d?.manager || d?.admin);
  return (<div className="absolute inset-0 z-[90] flex items-end justify-center bg-black/65 p-2 sm:items-center" onClick={onClose}>
    <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-[#0c1a33] text-white shadow-2xl" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between bg-gradient-to-r from-[#14284b] to-[#0e5a45] px-4 py-3">
        <div><div className="text-[10px] tracking-widest text-[#f0cf72]">✈ OASIS INTERNATIONAL AIRPORT</div><b className="text-sm">{d ? `Wallet ${money(d.balance)}` : "Loading…"}</b></div>
        <button onClick={onClose} aria-label="Close"><X size={18} /></button>
      </div>
      <div className="flex gap-1 overflow-x-auto bg-[#0a1428] px-2 py-2">{tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={"shrink-0 rounded-full px-3 py-1.5 text-[11px] font-black " + (tab === k ? "bg-[#d9b04c] text-[#14284b]" : "bg-white/10 text-white/80")}>{l}</button>)}</div>
      <div className="space-y-3 overflow-y-auto p-3 pb-6">
        {err && <p className="rounded-xl bg-red-500/20 p-3 text-xs font-bold text-red-200">{err}</p>}
        {!d && !err && <p className="p-6 text-center text-xs text-white/60">Loading…</p>}
        {d && tab === "board" && <Board d={d} />}
        {d && tab === "book" && <Book d={d} act={act} busy={busy} />}
        {d && tab === "trips" && <Trips d={d} act={act} busy={busy} />}
        {d && tab === "careers" && <Careers d={d} act={act} busy={busy} />}
        {d && tab === "shop" && <Shops d={d} act={act} busy={busy} only={shopFilter} />}
        {d && tab === "manage" && <Manage d={d} act={act} busy={busy} />}
      </div></div></div>);
}
type Act = (fn: () => Promise<unknown>, ok?: string) => Promise<void>;
type P = { d: AirOverview; act: Act; busy: boolean };

function Board({ d }: { d: AirOverview }) {
  if (!d.flights.length) return <div className={card}><b className="text-sm text-[#f0cf72]">Departures</b><p className="mt-2 text-xs text-white/70">No flights are scheduled yet. New routes will appear here as soon as the airport opens its first destinations.</p></div>;
  return <div className={card}><b className="text-sm text-[#f0cf72]">Departures</b>
    <div className="mt-2 divide-y divide-white/10 text-xs">{d.flights.map(f => { const s = A.AIR_STATUS[f.status] ?? A.AIR_STATUS["scheduled"]!; return <div key={f.id} className="flex items-center justify-between gap-2 py-2">
      <div><b>{f.flight_no}</b> <span className="text-white/60">{f.city}</span><div className="text-[10px] text-white/50">Gate {f.gate} · {hhmm(f.depart_at, f.status === "delayed" ? f.delay_min : 0)}{f.status === "delayed" ? ` (+${f.delay_min} min)` : ""}</div></div>
      <b className={s.cls}>{s.label}</b></div>; })}</div></div>;
}

function Book({ d, act, busy }: P) {
  const [fid, setFid] = useState<string | null>(null); const [cls, setCls] = useState("economy"); const [seat, setSeat] = useState("");
  const open = d.flights.filter(f => ["scheduled", "check_in", "delayed"].includes(f.status) && new Date(f.depart_at).getTime() > Date.now() + 120000);
  const f = open.find(x => x.id === fid) ?? null;
  if (!d.destinations.length) return <div className={card}><b className="text-sm text-[#f0cf72]">Book a flight</b><p className="mt-2 text-xs text-white/70">There are no open destinations yet, so nothing can be booked. The booking system is ready and will list routes the moment the airport opens them.</p></div>;
  if (!f) return <div className="space-y-2">{open.length === 0 && <div className={card}><p className="text-xs text-white/70">Open routes: {d.destinations.map(x => x.city).join(", ")}. No flights are scheduled right now.</p></div>}
    {open.map(x => <button key={x.id} className={card + " w-full text-left"} onClick={() => { setFid(x.id); setSeat(""); }}><div className="flex justify-between text-sm"><b>{x.city} <span className="text-white/50">{x.flight_no}</span></b><b className="text-[#f0cf72]">{money(x.price)}</b></div><div className="text-[10px] text-white/55">{hhmm(x.depart_at)} · Gate {x.gate} · {x.seats_left} seats left</div></button>)}</div>;
  const rows = Math.ceil(f.capacity / 6), price = Math.ceil(f.price * (A.AIR_CLASSES.find(c => c.id === cls)?.mult ?? 1));
  return <div className={card}><button className="text-[11px] text-white/60" onClick={() => setFid(null)}>‹ All flights</button>
    <b className="mt-1 block text-sm">{f.flight_no} to {f.city}</b><div className="text-[10px] text-white/55">{hhmm(f.depart_at)} · Gate {f.gate}</div>
    <div className="mt-2 flex gap-1">{A.AIR_CLASSES.map(c => <button key={c.id} onClick={() => setCls(c.id)} className={btn + (cls === c.id ? "bg-[#d9b04c] text-[#14284b]" : "bg-white/10")}>{c.label}</button>)}</div>
    <div className="mt-3 max-h-44 space-y-1 overflow-y-auto">{Array.from({ length: Math.min(rows, 30) }, (_, i) => <div key={i} className="flex items-center justify-center gap-1">{"ABCDEF".split("").map((L, j) => { const id = `${i + 1}${L}`, taken = f.taken.includes(id);
      return <span key={L} className="flex gap-1">{j === 3 && <span className="w-4 text-center text-[9px] text-white/30">{i + 1}</span>}<button disabled={taken} onClick={() => setSeat(id)} className={"h-7 w-8 rounded-md text-[10px] font-black " + (taken ? "bg-white/5 text-white/20" : seat === id ? "bg-emerald-500 text-[#06231a]" : "bg-white/15")}>{taken ? "✕" : id}</button></span>; })}</div>)}</div>
    <button className={green + " mt-3 w-full"} disabled={busy || !seat} onClick={() => void act(() => A.airBook(f.id, cls, seat)).then(() => { setFid(null); setSeat(""); })}>{seat ? `Pay ${money(price)} · seat ${seat}` : "Choose a seat"}</button></div>;
}

function Trips({ d, act, busy }: P) {
  const [bags, setBags] = useState<Record<string, number>>({}); const [move, setMove] = useState<string | null>(null);
  if (!d.bookings.length) return <div className={card}><p className="text-xs text-white/70">You have no bookings. Buy a ticket in the Book tab.</p></div>;
  return <>{d.bookings.map((b: AirBooking) => { const live = ["booked", "checked_in", "boarded"].includes(b.status), s = A.AIR_STATUS[b.flight_status] ?? A.AIR_STATUS["scheduled"]!;
    const alts = d.flights.filter((f: AirFlight) => f.dest_code === b.dest_code && f.id !== b.flight_id && ["scheduled", "check_in", "delayed"].includes(f.status));
    return <div key={b.id} className={card}>
      <div className="flex justify-between"><b className="text-sm">{b.flight_no} · {b.city}</b><b className={"text-[11px] " + s.cls}>{s.label}</b></div>
      <div className="text-[10px] text-white/55">Ref {b.ref} · seat {b.seat} · {b.class} · {money(b.price)} · gate {b.gate} · {hhmm(b.depart_at)}</div>
      <div className="mt-1 text-[11px]"><b className="capitalize text-[#f0cf72]">{b.status.replace("_", " ")}</b>{b.bags > 0 && ` · ${b.bags} bag${b.bags > 1 ? "s" : ""} checked`}</div>
      {b.pass_code && <div className="mt-2 rounded-xl bg-white p-3 text-[#14284b]"><div className="flex justify-between text-[10px] font-black tracking-widest"><span>BOARDING PASS</span><span>{b.pass_code}</span></div><div className="mt-1 text-lg font-black">{b.city} · {b.flight_no}</div><div className="text-[11px]">Gate {b.gate} · Seat {b.seat} · {hhmm(b.depart_at)}</div></div>}
      {b.status === "booked" && <div className="mt-2 flex flex-wrap items-center gap-2"><select className="rounded-lg bg-white/10 px-2 py-2 text-xs" value={bags[b.id] ?? 1} onChange={e => setBags({ ...bags, [b.id]: Number(e.target.value) })}>{[0, 1, 2, 3].map(n => <option key={n} value={n} className="text-black">{n} bag{n === 1 ? "" : "s"}{n > 1 ? ` (+${money((n - 1) * 5000)})` : ""}</option>)}</select>
        <button className={green} disabled={busy} onClick={() => void act(() => A.airCheckIn(b.id, bags[b.id] ?? 1))}>Check in</button></div>}
      {b.status === "checked_in" && <button className={gold + " mt-2"} disabled={busy || b.flight_status !== "boarding"} onClick={() => void act(() => A.airBoard(b.id))}>{b.flight_status === "boarding" ? "Board the flight" : "Waiting for boarding"}</button>}
      {(b.status === "booked" || b.status === "checked_in") && <div className="mt-2 flex gap-2"><button className={red} disabled={busy} onClick={() => void act(() => A.airCancel(b.id))}>Cancel</button>{b.status === "booked" && alts.length > 0 && <button className={ghost} onClick={() => setMove(move === b.id ? null : b.id)}>Reschedule</button>}</div>}
      {move === b.id && <div className="mt-2 space-y-1">{alts.map(f => <button key={f.id} className={ghost + " w-full text-left"} disabled={busy} onClick={() => void act(() => A.airReschedule(b.id, f.id)).then(() => setMove(null))}>{f.flight_no} · {hhmm(f.depart_at)} · gate {f.gate} (10% change fee)</button>)}</div>}
      {b.status === "boarded" && <p className="mt-2 text-[11px] text-emerald-300">You are on board. Your trip completes when the flight arrives.</p>}
      {!live && b.status === "refunded" && <p className="mt-2 text-[11px] text-white/60">This flight was cancelled and your fare was refunded in full.</p>}
    </div>; })}</>;
}

function Careers({ d, act, busy }: P) {
  const c = d.career;
  if (!c) return <div className={card}><b className="text-sm text-[#f0cf72]">Airport careers</b><p className="mt-1 text-[11px] text-white/60">Pick one job. Your rank grows with experience (XP) from shifts and missions. Airport Manager is by appointment only.</p>
    <div className="mt-2 grid gap-2">{d.careers.map(r => <div key={r.role} className="flex items-center justify-between rounded-xl bg-white/5 p-2"><div className="text-xs"><b>{r.title}</b><div className="text-[10px] text-white/50">Starts at {money(r.salary)} per pay cycle</div></div><button className={green} disabled={busy} onClick={() => void act(() => A.airApply(r.role), "Application accepted: you are hired")}>Apply</button></div>)}</div></div>;
  const mins = d.shift_started ? Math.floor((Date.now() - new Date(d.shift_started).getTime()) / 60000) : 0;
  return <>
    <div className={card}><div className="flex justify-between"><div><b className="text-sm">{c.title}</b><div className="text-[10px] text-white/55">Rank {c.rank + 1} · {c.points} XP{c.next_points != null ? ` / ${c.next_points} for promotion` : " (top rank)"} · salary {money(c.salary)}</div></div>
      <span className={"self-start rounded-full px-2 py-1 text-[10px] font-black " + (d.on_shift ? "bg-emerald-500 text-[#06231a]" : "bg-white/10")}>{d.on_shift ? `On shift · ${mins} min` : "Off duty"}</span></div>
      <div className="mt-2 flex flex-wrap gap-2">{!d.on_shift ? <button className={green} disabled={busy} onClick={() => void act(A.airShiftStart)}>Start shift</button> : <button className={gold} disabled={busy} onClick={() => void act(A.airShiftEnd)}>End shift &amp; get paid</button>}
        <button className={ghost} disabled={busy} onClick={() => void act(A.airSalary, "Salary claimed")}>Claim salary</button><button className={ghost} disabled={busy} onClick={() => void act(A.airQuit, "You resigned")}>Resign</button></div></div>
    <div className={card}><b className="text-sm text-[#f0cf72]">Missions</b>{!d.on_shift && <p className="mt-1 text-[11px] text-white/55">Start a shift to work missions. Each can be claimed once per shift, after its time on duty.</p>}
      <div className="mt-2 space-y-2">{d.missions.map(m => { const ready = d.on_shift && mins >= m.min_minutes && !m.done; return <div key={m.code} className="flex items-center justify-between gap-2 rounded-xl bg-white/5 p-2"><div className="text-xs"><b>{m.title}</b><div className="text-[10px] text-white/55">{m.descr} · {money(m.reward)} · {m.xp} XP · after {m.min_minutes} min</div></div>
        <button className={green} disabled={busy || !ready} onClick={() => void act(() => A.airMission(m.code))}>{m.done ? "Done" : "Claim"}</button></div>; })}</div></div>
    {d.history.length > 0 && <div className={card}><b className="text-sm text-[#f0cf72]">Mission history</b>{d.history.map((h, i) => <div key={i} className="mt-1 flex justify-between text-[11px]"><span>{h.title}</span><span className="text-white/60">{money(h.reward)} · {h.xp} XP</span></div>)}</div>}</>;
}

function Shops({ d, act, busy, only }: P & { only: string }) {
  const shops = useMemo(() => [...new Set(d.shop.map(s => s.shop))].filter(s => !only || s === only), [d.shop, only]);
  return <>{shops.map(sh => <div key={sh} className={card}><b className="text-sm text-[#f0cf72]">{sh}</b>
    <div className="mt-2 space-y-2">{d.shop.filter(s => s.shop === sh).map(s => <div key={s.code} className="flex items-center justify-between rounded-xl bg-white/5 p-2 text-xs"><span><b>{s.name}</b><span className="ml-2 text-[10px] text-white/50">{s.kind === "food" || s.kind === "drink" ? "restores hunger" : "goes to inventory"}</span></span>
      <button className={green} disabled={busy || d.balance < s.price} onClick={() => void act(() => A.airShopBuy(s.code))}>{money(s.price)}</button></div>)}</div></div>)}</>;
}

function Manage({ d, act, busy }: P) {
  const [code, setCode] = useState(""), [city, setCity] = useState(""), [country, setCountry] = useState("Nigeria"), [price, setPrice] = useState("50000"), [mins, setMins] = useState("30");
  const [dest, setDest] = useState(""), [inMin, setInMin] = useState("30"), [gate, setGate] = useState("A1"), [cap, setCap] = useState("60");
  const inp = "w-full rounded-lg bg-white/10 px-2 py-2 text-xs outline-none";
  return <>
    <div className={card}><b className="text-sm text-[#f0cf72]">Destinations</b>
      <p className="mt-1 text-[11px] text-white/55">Only open destinations appear on the boards and in booking. {d.destinations.length ? "Open: " + d.destinations.map(x => x.code).join(", ") : "None are open yet."}</p>
      <div className="mt-2 grid grid-cols-2 gap-2"><input className={inp} placeholder="Code (ABC)" maxLength={3} value={code} onChange={e => setCode(e.target.value.toUpperCase())} /><input className={inp} placeholder="City" value={city} onChange={e => setCity(e.target.value)} />
        <input className={inp} placeholder="Country" value={country} onChange={e => setCountry(e.target.value)} /><input className={inp} placeholder="Base fare" inputMode="numeric" value={price} onChange={e => setPrice(e.target.value)} /><input className={inp} placeholder="Minutes" inputMode="numeric" value={mins} onChange={e => setMins(e.target.value)} /></div>
      <div className="mt-2 flex gap-2"><button className={green} disabled={busy} onClick={() => void act(() => A.airAdminDestination(code, city, country, Number(price) || 0, Number(mins) || 30, true))}>Save &amp; open</button><button className={ghost} disabled={busy} onClick={() => void act(() => A.airAdminDestination(code, city, country, Number(price) || 0, Number(mins) || 30, false))}>Save closed</button></div></div>
    <div className={card}><b className="text-sm text-[#f0cf72]">Schedule a flight</b>
      <div className="mt-2 grid grid-cols-2 gap-2"><select className={inp} value={dest} onChange={e => setDest(e.target.value)}><option value="" className="text-black">Destination</option>{d.destinations.map(x => <option key={x.code} value={x.code} className="text-black">{x.city} ({x.code})</option>)}</select>
        <input className={inp} placeholder="Departs in (min)" inputMode="numeric" value={inMin} onChange={e => setInMin(e.target.value)} /><input className={inp} placeholder="Gate" maxLength={4} value={gate} onChange={e => setGate(e.target.value)} /><input className={inp} placeholder="Seats" inputMode="numeric" value={cap} onChange={e => setCap(e.target.value)} /></div>
      <button className={green + " mt-2"} disabled={busy || !dest} onClick={() => void act(() => A.airAdminFlight(dest, Number(inMin) || 30, gate, null, Number(cap) || 60))}>Schedule</button></div>
    <div className={card}><b className="text-sm text-[#f0cf72]">Flight status</b>
      {d.flights.length === 0 && <p className="mt-1 text-[11px] text-white/55">No flights to manage.</p>}
      {d.flights.map(f => <div key={f.id} className="mt-2 rounded-xl bg-white/5 p-2 text-xs"><b>{f.flight_no} · {f.city}</b> <span className="text-white/50">{hhmm(f.depart_at)} · {A.AIR_STATUS[f.status]?.label}</span>
        <div className="mt-1 flex flex-wrap gap-1">{(["check_in", "boarding", "delayed", "departed", "arrived", "cancelled"] as const).map(s => <button key={s} className={ghost} disabled={busy || f.status === s} onClick={() => void act(() => A.airFlightStatus(f.id, s, 20, ""))}>{A.AIR_STATUS[s]?.label}</button>)}</div></div>)}
      <p className="mt-2 text-[10px] text-white/45">Cancelling refunds every passenger in full automatically.</p></div></>;
}

/** Terminal lift: same doors-and-indicator ride as the casino lift, with the terminal's two floors. */
export function AirportLift({ from, onClose, onArrive }: { from: number; onClose: () => void; onArrive: (floor: number) => void }) {
  const [phase, setPhase] = useState<"pick" | "closing" | "moving" | "opening">("pick"); const [shown, setShown] = useState(from);
  const go = (n: number) => {
    if (n === from || phase !== "pick") return; setPhase("closing");
    window.setTimeout(() => { setPhase("moving"); const dir = n > shown ? 1 : -1; let f = shown;
      const t = window.setInterval(() => { f += dir; setShown(f); if (f === n) { window.clearInterval(t); onArrive(n); setPhase("opening"); window.setTimeout(onClose, 900); } }, 700); }, 800);
  };
  const open = phase === "pick" || phase === "opening";
  return (<div className="absolute inset-0 z-[90] flex items-center justify-center bg-black/60 p-3" onClick={phase === "pick" ? onClose : undefined}>
    <div className="w-full max-w-sm rounded-3xl bg-[#0c1a33] p-4 text-white shadow-2xl" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between"><b className="text-sm text-[#f0cf72]">✈ Terminal Lift</b>{phase === "pick" && <button onClick={onClose}><X size={18} /></button>}</div>
      <div className="mt-3 flex gap-3">
        <div className="relative h-36 flex-1 overflow-hidden rounded-xl border border-[#d9b04c]/40 bg-[#10223d]">
          <div className="absolute inset-y-0 left-0 w-1/2 bg-[#aab6c2] transition-transform duration-700" style={{ transform: open ? "translateX(-100%)" : "translateX(0)" }} />
          <div className="absolute inset-y-0 right-0 w-1/2 bg-[#c4ccd2] transition-transform duration-700" style={{ transform: open ? "translateX(100%)" : "translateX(0)" }} />
          <div className="absolute inset-0 flex items-center justify-center text-[11px] text-white/60">{open ? "Doors open" : phase === "closing" ? "Doors closing" : "Moving"}</div>
        </div>
        <div className="flex w-24 flex-col items-center justify-center rounded-xl bg-black/50 py-2"><div className="text-[10px] text-white/50">FLOOR</div><div className="font-mono text-4xl font-black text-[#f0cf72]">{AIRPORT_FLOORS[shown]?.label}</div></div>
      </div>
      <div className="mt-3 grid gap-2">{[...AIRPORT_FLOORS].reverse().map(f => <button key={f.n} disabled={phase !== "pick" || f.n === from} onClick={() => go(f.n)} className={"rounded-xl px-3 py-3 text-left text-xs font-bold disabled:opacity-40 " + (f.n === from ? "bg-[#d9b04c]/30" : "bg-white/15")}><span className="mr-2 font-mono text-base">{f.label}</span>{f.name}</button>)}</div>
    </div></div>);
}
