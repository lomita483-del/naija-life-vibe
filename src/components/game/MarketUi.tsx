import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import * as M from "@/lib/market";

const money = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
const TABS = [["shop", "Shop"], ["food", "Food"], ["mall", "Mall"], ["business", "My business"], ["permits", "Permits"], ["jobs", "Jobs"], ["office", "Office"]] as const;
type Tab = (typeof TABS)[number][0];
const card = "rounded-2xl border border-white/10 bg-white/[.06] p-3";
const btn = "rounded-xl px-3 py-2 text-xs font-black disabled:opacity-40 ";
const gold = btn + "bg-[#f2a93b] text-[#1b1406]", green = btn + "bg-emerald-500 text-[#06231a]", ghost = btn + "bg-white/10 text-white", red = btn + "bg-red-500/80 text-white";
const inp = "w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none";
const left = (iso?: string | null) => { if (!iso) return "—"; if (iso.startsWith("infinity") || iso.startsWith("294")) return "owned"; const s = Math.max(0, Math.floor((new Date(iso).getTime() - Date.now()) / 1000)); const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`; };
const PERMITS: [keyof M.MkOverview["prices"], string, string][] = [["trader", "Trader permit", "Rent and run an open stall, order wholesale stock."], ["retailer", "Retailer permit", "Rent or buy a shop in the Shopping Mall."], ["wholesaler", "Wholesaler permit", "15% off every wholesale order."]];

/** Market Square screens: shop at stalls, food court, mall units, your own business, permits, market jobs and the administration office. All actions are server RPCs. */
export function MarketPanel({ tab: start, onClose, fixed, stall }: { tab: string; onClose: () => void; fixed?: boolean; stall?: string }) {
  const [tab, setTab] = useState<Tab>((TABS.some(t => t[0] === start) ? start : "shop") as Tab);
  const [d, setD] = useState<M.MkOverview | null>(null), [err, setErr] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { setD(await M.mkOverview()); setErr(null); } catch (e) { setErr(e instanceof Error ? e.message : "Could not load the market."); }
  }, []);
  useEffect(() => { void load(); const t = window.setInterval(() => void load(), 10000); return () => window.clearInterval(t); }, [load]);
  const act = async (fn: () => Promise<unknown>, ok?: string) => {
    if (busy) return; setBusy(true);
    try { const r = await fn() as { message?: string } | undefined; toast.success(ok ?? r?.message ?? "Done"); await load(); } catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong."); } finally { setBusy(false); }
  };
  const tabs = TABS.filter(([k]) => k !== "office" || d?.manager || d?.here?.endsWith("market-admin"));
  const ctx = { d: d as M.MkOverview, act, busy, stall };
  return (<div className={(fixed ? "fixed" : "absolute") + " inset-0 z-[90] flex items-end justify-center bg-black/65 p-2 sm:items-center"} onClick={onClose}>
    <div className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0d1620]/95 text-white shadow-2xl backdrop-blur" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between bg-gradient-to-r from-[#12356b] via-[#1d5fb0] to-[#c9731c] px-4 py-3">
        <div><div className="text-[10px] tracking-widest text-[#ffe0a3]">🛒 {d?.region === "village" ? "VILLAGE" : "OASIS CITY"} MARKET SQUARE</div>
          <b className="text-sm">{d ? `${money(d.balance)} · Rep ${d.profile.rep} · XP ${d.profile.xp}` : "Market"}</b></div>
        <button onClick={onClose} aria-label="Close"><X size={18} /></button>
      </div>
      <div className="flex gap-1 overflow-x-auto bg-black/40 px-2 py-2">{tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={"shrink-0 rounded-full px-3 py-1.5 text-[11px] font-black " + (tab === k ? "bg-[#f2a93b] text-[#1b1406]" : "bg-white/10 text-white/80")}>{l}</button>)}</div>
      <div className="space-y-3 overflow-y-auto p-3 pb-6">
        {err && <p className="rounded-xl bg-red-500/20 p-3 text-xs font-bold text-red-200">{err}</p>}
        {!d && !err && <p className="p-6 text-center text-xs text-white/60">Loading…</p>}
        {d && tab === "shop" && <Browse {...ctx} kinds={["stall"]} title="Open-air stalls" />}
        {d && tab === "food" && <Browse {...ctx} kinds={["vendor"]} title="Food court vendors" />}
        {d && tab === "mall" && <Mall {...ctx} />}
        {d && tab === "business" && <Business {...ctx} />}
        {d && tab === "permits" && <Permits {...ctx} />}
        {d && tab === "jobs" && <Jobs {...ctx} />}
        {d && tab === "office" && <Office {...ctx} />}
      </div>
    </div></div>);
}
type Ctx = { d: M.MkOverview; act: (fn: () => Promise<unknown>, ok?: string) => Promise<void>; busy: boolean; stall?: string | undefined };

function Browse({ d, act, busy, kinds, title, stall }: Ctx & { kinds: string[]; title: string }) {
  const list = d.stalls.filter(s => kinds.includes(s.kind) && s.region === d.region);
  const [sel, setSel] = useState<string | null>(null), [v, setV] = useState<M.MkView | null>(null), [q, setQ] = useState(1);
  const dep = [...new Set(list.map(s => s.dept))];
  const first = useRef(true);
  const open = async (id: string) => { setSel(id); setV(null); try { setV(await M.mkView(id)); } catch (e) { toast.error(e instanceof Error ? e.message : "Could not open the stall."); } };
  useEffect(() => { if (stall && first.current) { first.current = false; void open(stall); } }, [stall]); // eslint-disable-line react-hooks/exhaustive-deps
  const buy = async (good: string) => { await act(() => M.mkBuy(sel!, good, q)); if (sel) { try { setV(await M.mkView(sel)); } catch { /* keep the old view */ } } };
  return <>
    <p className="text-[11px] font-black uppercase tracking-wide text-white/60">{title}</p>
    {dep.map(dp => <div key={dp}><p className="mb-1 text-[10px] font-black uppercase text-[#ffe0a3]">{dp}</p>
      <div className="flex flex-wrap gap-1.5">{list.filter(s => s.dept === dp).map(s => <button key={s.id} onClick={() => void open(s.id)} className={"rounded-lg px-2.5 py-1.5 text-[11px] font-black " + (sel === s.id ? "bg-[#f2a93b] text-[#1b1406]" : s.mine ? "bg-emerald-500/30 text-white" : "bg-white/10 text-white/85")}>{s.id.replace(/^V/, "")}{s.vacant ? "" : " •"}</button>)}</div></div>)}
    {sel && <div className={card}>
      {!v ? <p className="text-xs text-white/60">Opening…</p> : <>
        <div className="flex items-center justify-between"><b className="text-sm">{v.biz_name || v.label}</b><span className="text-[10px] text-white/60">{v.owner ? `Owner: ${v.owner}` : "Market-run stall"}</span></div>
        <label className="mt-2 flex items-center gap-2 text-[11px] text-white/70">Quantity <select className="rounded-lg bg-black/50 px-2 py-1" value={q} onChange={e => setQ(Number(e.target.value))}>{[1, 2, 3, 4, 5].map(n => <option key={n}>{n}</option>)}</select></label>
        <div className="mt-2 space-y-1.5">{v.items.length === 0 && <p className="text-xs text-white/60">Nothing in stock right now.</p>}
          {v.items.map(it => <div key={it.good} className="flex items-center justify-between rounded-xl bg-black/30 px-3 py-2"><div><b className="text-xs">{it.name}</b><p className="text-[10px] text-white/60">{money(it.price)}{it.qty != null ? ` · ${it.qty} left` : ""}</p></div>
            <button className={green} disabled={busy || v.mine} onClick={() => void buy(it.good)}>Buy</button></div>)}</div></>}
    </div>}
  </>;
}

function Mall({ d, act, busy }: Ctx) {
  const units = d.stalls.filter(s => s.kind === "unit" && s.region === d.region);
  const have = d.permits.some(p => p.kind === "retailer");
  const [sel, setSel] = useState<string | null>(null), [v, setV] = useState<M.MkView | null>(null);
  const open = async (id: string) => { setSel(id); setV(null); try { setV(await M.mkView(id)); } catch (e) { toast.error(e instanceof Error ? e.message : "Could not open the shop."); } };
  return <>
    <p className="text-[11px] font-black uppercase tracking-wide text-white/60">Shopping mall units</p>
    {!have && <p className="rounded-xl bg-amber-400/15 p-3 text-xs font-bold text-amber-200">You need a retailer permit to rent or buy a unit (Permits tab).</p>}
    {units.map(s => <div key={s.id} className={card}>
      <div className="flex items-center justify-between"><b className="text-sm">{s.id.replace(/^V/, "")} · {s.dept}</b><span className="text-[10px] text-white/60">{s.floor ? `Floor ${s.floor}` : ""}</span></div>
      <p className="mt-0.5 text-[11px] text-white/60">{s.vacant ? `Vacant · ${money(s.rent)}/day or buy ${money(s.buy_price ?? 0)}` : `${s.biz_name || "Shop"} · ${s.owner}${s.mine ? " (you)" : ""} · ${left(s.rented_until)}`}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {s.vacant && <><button className={gold} disabled={busy || !have} onClick={() => void act(() => M.mkRent(s.id, 1))}>Rent 1 day</button><button className={green} disabled={busy || !have} onClick={() => void act(() => M.mkRent(s.id, 7))}>Rent 7 days</button><button className={ghost} disabled={busy || !have} onClick={() => void act(() => M.mkUnitBuy(s.id))}>Buy outright</button></>}
        {!s.vacant && !s.mine && <button className={ghost} onClick={() => void open(s.id)}>Browse</button>}
        {!s.vacant && !s.mine && !s.assistant && <button className={ghost} disabled={busy} onClick={() => void act(() => M.mkAssistApply(s.id))}>Work here</button>}
        {s.mine && <span className="text-[11px] font-bold text-emerald-300">Manage it in My business.</span>}
      </div>
      {sel === s.id && v && <div className="mt-2 space-y-1.5">{v.items.length === 0 && <p className="text-xs text-white/60">Nothing in stock.</p>}{v.items.map(it => <div key={it.good} className="flex items-center justify-between rounded-xl bg-black/30 px-3 py-2"><div><b className="text-xs">{it.name}</b><p className="text-[10px] text-white/60">{money(it.price)} · {it.qty} left</p></div><button className={green} disabled={busy} onClick={() => void act(() => M.mkBuy(s.id, it.good, 1))}>Buy</button></div>)}</div>}
    </div>)}
  </>;
}

function Business({ d, act, busy }: Ctx) {
  const mine = d.stalls.filter(s => s.mine);
  const [name, setName] = useState<Record<string, string>>({}), [pick, setPick] = useState<Record<string, string>>({}), [qty, setQty] = useState<Record<string, number>>({}), [px, setPx] = useState<Record<string, string>>({});
  if (mine.length === 0) return <p className={card + " text-xs text-white/70"}>You do not run a shop yet. Buy a permit, then rent a stall (Shop tab) or a mall unit (Mall tab).</p>;
  return <>{mine.map(s => { const goods = d.goods.filter(g => g.dept === s.dept); const gsel = pick[s.id] ?? goods[0]?.code; const g = goods.find(x => x.code === gsel);
    return <div key={s.id} className={card}>
      <div className="flex items-center justify-between"><b className="text-sm">{s.biz_name || s.label} · {s.id.replace(/^V/, "")}</b><span className="text-[10px] text-white/60">{left(s.rented_until)} left · rep {s.rep}</span></div>
      <p className="mt-1 text-[11px] text-white/70">Takings waiting: <b className="text-[#ffe0a3]">{money(s.cash ?? 0)}</b>{s.assistant ? ` · Assistant: ${s.assistant}` : ""}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <button className={gold} disabled={busy || !(s.cash && s.cash > 0)} onClick={() => void act(() => M.mkCollect(s.id))}>Collect takings</button>
        {s.rented_until && !left(s.rented_until).includes("owned") && <button className={ghost} disabled={busy} onClick={() => void act(() => M.mkRent(s.id, 1))}>Extend 1 day ({money(s.rent)})</button>}
        {s.assistant && <button className={ghost} disabled={busy} onClick={() => void act(() => M.mkAssistEnd(s.id))}>Dismiss assistant</button>}
        <button className={red} disabled={busy} onClick={() => { if (window.confirm("Give up this space? Your stock is lost, takings are paid out.")) void act(() => M.mkRelease(s.id)); }}>Give up</button>
      </div>
      <div className="mt-2 flex gap-1.5"><input className={inp} placeholder="Business name" value={name[s.id] ?? ""} onChange={e => setName({ ...name, [s.id]: e.target.value })} /><button className={ghost} disabled={busy} onClick={() => void act(() => M.mkRename(s.id, name[s.id] ?? ""))}>Rename</button></div>
      <p className="mt-3 text-[10px] font-black uppercase text-white/60">Order wholesale stock</p>
      <div className="mt-1 flex gap-1.5"><select className={inp} value={gsel} onChange={e => setPick({ ...pick, [s.id]: e.target.value })}>{goods.map(x => <option key={x.code} value={x.code}>{x.name} · cost {money(x.wholesale)} · retail {money(x.retail)}</option>)}</select>
        <select className="rounded-xl bg-black/50 px-2 text-xs" value={qty[s.id] ?? 10} onChange={e => setQty({ ...qty, [s.id]: Number(e.target.value) })}>{[5, 10, 20, 40].map(n => <option key={n}>{n}</option>)}</select>
        <button className={green} disabled={busy || !g} onClick={() => void act(() => M.mkStock(s.id, gsel!, qty[s.id] ?? 10))}>Order</button></div>
      <p className="mt-3 text-[10px] font-black uppercase text-white/60">Shelf</p>
      {(s.stock ?? []).length === 0 && <p className="text-[11px] text-white/60">Empty shelves sell nothing. Order stock above.</p>}
      {(s.stock ?? []).map(k => { const gd = d.goods.find(x => x.code === k.good); const key = s.id + k.good; return <div key={k.good} className="mt-1.5 flex items-center gap-1.5 rounded-xl bg-black/30 px-2 py-1.5">
        <div className="min-w-0 flex-1"><b className="text-xs">{gd?.name ?? k.good}</b><p className="text-[10px] text-white/60">{k.qty} left · {money(k.price)}</p></div>
        <input className="w-20 rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-xs" inputMode="numeric" placeholder={String(k.price)} value={px[key] ?? ""} onChange={e => setPx({ ...px, [key]: e.target.value.replace(/\D/g, "") })} />
        <button className={ghost} disabled={busy || !px[key]} onClick={() => void act(() => M.mkPrice(s.id, k.good, Number(px[key])))}>Set</button></div>; })}
      <p className="mt-2 text-[10px] text-white/45">Prices can be 60%–250% of retail. Cheaper shelves sell faster; the market takes a 5% levy on sales.</p>
    </div>; })}</>;
}

function Permits({ d, act, busy }: Ctx) {
  return <>{PERMITS.map(([k, t, desc]) => { const p = d.permits.find(x => x.kind === k); return <div key={k} className={card}>
    <div className="flex items-center justify-between"><b className="text-sm">{t}</b>{p && <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[10px] font-black text-black">Valid · {left(p.expires_at)}</span>}</div>
    <p className="mt-1 text-[11px] text-white/60">{desc} Valid 7 days.</p>
    <button className={gold + " mt-2 w-full"} disabled={busy} onClick={() => void act(() => M.mkPermit(k))}>{p ? "Extend" : "Buy"} · {money(d.prices[k])}</button></div>; })}
    <p className="text-[10px] text-white/45">Permits are bought at the administration building or anywhere in the market compound.</p></>;
}

function Jobs({ d, act, busy }: Ctx) {
  const c = d.career, needy = d.stalls.filter(s => !s.mine && !s.vacant && !s.assistant && s.kind !== "vendor");
  return <>
    <div className={card}><b className="text-sm">Market career</b>
      {c ? <><p className="mt-1 text-xs">{c.title} · {money(c.salary)} per shift-hour · {c.points} XP{c.next_points ? ` / ${c.next_points}` : ""}</p>
        <div className="mt-2 flex gap-1.5">{d.on_shift ? <button className={red} disabled={busy} onClick={() => void act(M.mkShiftEnd)}>End shift</button> : <button className={green} disabled={busy} onClick={() => void act(M.mkShiftStart)}>Start shift</button>}</div></>
      : <><p className="mt-1 text-[11px] text-white/60">Apply for a market job. Ranks rise with XP.</p><div className="mt-2 flex flex-wrap gap-1.5">{d.careers.map(r => <button key={r.role} className={ghost} disabled={busy} onClick={() => void act(() => M.mkApply(r.role))}>{r.title} · {money(r.salary)}</button>)}</div></>}
    </div>
    {c && d.on_shift && <><p className="text-[11px] font-black uppercase tracking-wide text-white/60">Missions this shift</p>
      {d.missions.map(m => <div key={m.code} className={card + " flex items-center justify-between gap-2"}><div><b className="text-xs">{m.title}</b><p className="text-[10px] text-white/60">{m.descr} · {m.min_minutes} min · {money(m.reward)} · {m.xp} XP</p></div>
        <button className={green} disabled={busy || m.done} onClick={() => void act(() => M.mkMission(m.code))}>{m.done ? "Done" : "Claim"}</button></div>)}</>}
    <div className="flex items-center justify-between"><p className="text-[11px] font-black uppercase tracking-wide text-white/60">Delivery orders</p><button className={ghost} disabled={busy} onClick={() => void act(M.mkOrdersRefresh, "Orders refreshed")}>Refresh</button></div>
    {d.orders.length === 0 && <p className={card + " text-xs text-white/60"}>No orders yet. Tap Refresh.</p>}
    {d.orders.map(o => <div key={o.id} className={card + " flex items-center justify-between gap-2"}><div><b className="text-xs">{o.title}</b><p className="text-[10px] text-white/60">To: {o.dest} · {money(o.reward)} · {o.xp} XP</p></div>
      {o.mine ? <button className={gold} disabled={busy} onClick={() => void act(() => M.mkOrderDeliver(o.id))}>Deliver</button> : <button className={green} disabled={busy} onClick={() => void act(() => M.mkOrderTake(o.id))}>Take</button>}</div>)}
    {needy.length > 0 && <><p className="text-[11px] font-black uppercase tracking-wide text-white/60">Shop assistant vacancies</p>
      {needy.map(s => <div key={s.id} className={card + " flex items-center justify-between gap-2"}><div><b className="text-xs">{s.biz_name || s.label}</b><p className="text-[10px] text-white/60">{s.owner} · {s.id.replace(/^V/, "")}</p></div><button className={ghost} disabled={busy} onClick={() => void act(() => M.mkAssistApply(s.id))}>Work here</button></div>)}</>}
    {d.stalls.some(s => s.i_assist) && <button className={ghost + " w-full"} disabled={busy} onClick={() => void act(() => M.mkAssistEnd(d.stalls.find(s => s.i_assist)!.id))}>Leave my assistant job</button>}
  </>;
}

function Office({ d, act, busy }: Ctx) {
  const [body, setBody] = useState(""), [a, setA] = useState<M.MkAdmin | null>(null), [rent, setRent] = useState<Record<string, string>>({});
  const loadA = useCallback(async () => { if (d.manager) { try { setA(await M.mkAdmin()); } catch { /* not allowed */ } } }, [d.manager]);
  useEffect(() => { void loadA(); }, [loadA, d.stalls.length]);
  const run = async (fn: () => Promise<unknown>) => { await act(fn); await loadA(); };
  return <>
    <div className={card}><b className="text-sm">File a complaint</b><textarea className={inp + " mt-2 h-20"} maxLength={400} placeholder="Describe the problem (5–400 characters)" value={body} onChange={e => setBody(e.target.value)} />
      <button className={gold + " mt-2 w-full"} disabled={busy || body.trim().length < 5} onClick={() => void act(async () => { const r = await M.mkComplaint(body); setBody(""); return r; })}>Submit</button>
      {d.my_complaints.map(c => <p key={c.id} className="mt-1.5 text-[10px] text-white/60">• {c.body.slice(0, 60)} — <b className={c.status === "open" ? "text-amber-300" : "text-emerald-300"}>{c.status}</b></p>)}</div>
    {d.manager && a && <>
      <div className={card + " grid grid-cols-4 gap-2 text-center"}>{[["Rented", a.stats.rented], ["Spaces", a.stats.spaces], ["Permits", a.stats.permits], ["7d fees", money(a.stats.revenue_7d)]].map(([l, v]) => <div key={String(l)}><b className="text-sm text-[#ffe0a3]">{v}</b><p className="text-[9px] text-white/60">{l}</p></div>)}</div>
      <p className="text-[11px] font-black uppercase tracking-wide text-white/60">Complaints</p>
      {a.complaints.length === 0 && <p className={card + " text-xs text-white/60"}>None.</p>}
      {a.complaints.map(c => <div key={c.id} className={card}><p className="text-xs">{c.body}</p><p className="mt-1 text-[10px] text-white/50">{c.who} · {c.status}</p>{c.status === "open" && <button className={green + " mt-2"} disabled={busy} onClick={() => void run(() => M.mkResolve(c.id))}>Resolve</button>}</div>)}
      <p className="text-[11px] font-black uppercase tracking-wide text-white/60">Stall allocation</p>
      {d.stalls.filter(s => s.kind !== "vendor").map(s => <div key={s.id} className={card + " flex flex-wrap items-center gap-1.5"}>
        <b className="w-10 text-xs">{s.id.replace(/^V/, "")}</b><span className="min-w-0 flex-1 text-[10px] text-white/60">{s.vacant ? "vacant" : s.owner} · {money(s.rent)}/day</span>
        <input className="w-20 rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-xs" inputMode="numeric" placeholder="rent" value={rent[s.id] ?? ""} onChange={e => setRent({ ...rent, [s.id]: e.target.value.replace(/\D/g, "") })} />
        <button className={ghost} disabled={busy || !rent[s.id]} onClick={() => void run(() => M.mkSetRent(s.id, Number(rent[s.id])))}>Set</button>
        {!s.vacant && <button className={red} disabled={busy} onClick={() => void run(() => M.mkEvict(s.id))}>Evict</button>}</div>)}</>}
  </>;
}
