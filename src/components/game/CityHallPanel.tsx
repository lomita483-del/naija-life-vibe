import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { rp, naira, refreshPlayer } from "@/lib/civic";

/** CITY HALL civic services: every action runs a database function (hall_* plus the existing licence, SIM, company and public-service functions). */
type Svc = { code: string; name: string; category: string; descr: string; fee: number; needs_citizen: boolean; hint: string };
type Req = { id: string; ref: string; service: string; service_name: string; details: string; fee: number; status: string; reply: string | null; created_at: string };
type Overview = {
  citizen: { citizen_no: string; issued_at: string; name: string } | null; sim: string | null; licenses: string[]; company: { name: string; reg_no: string } | null;
  services: Svc[]; requests: Req[]; notices: { title: string; body: string; author_title: string | null; created_at: string }[]; staff: boolean; pending_review: number;
};
const TABS: [string, string][] = [["home", "🏛️ My City ID"], ["services", "📝 Apply"], ["requests", "📂 My requests"], ["docs", "📄 Documents"], ["licences", "🪪 Licences"], ["fines", "⚖️ Fines"], ["jobs", "💼 Public jobs"], ["notices", "📢 Notices & events"], ["review", "🗂️ Review desk"]];
const LICENCES: [string, string, string, number][] = [["driver", "Driver's licence", "Required to drive on the city roads.", 25000], ["business", "Business licence", "Lets you run a registered trade.", 75000], ["hawker", "Hawker's permit", "Sell small goods on the street.", 5000], ["voter_card", "Voter card", "Free. Needed to vote at the polling unit.", 0]];
const field = "w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-white/40";
const gold = "rounded-xl bg-[#d4a93c] px-3 py-2 text-xs font-black text-[#1c1a10] disabled:opacity-40";
const card = "rounded-2xl border border-white/10 bg-white/5 p-3";
const when = (s: string) => new Date(s).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
const STATUS: Record<string, string> = { pending: "bg-amber-400/20 text-amber-200", approved: "bg-emerald-400/20 text-emerald-200", rejected: "bg-red-400/20 text-red-200", cancelled: "bg-white/10 text-white/60" };

export function CityHallPanel({ tab: start, onClose }: { tab: string; onClose: () => void }) {
  const counter = start.startsWith("counter:"), first = counter ? start.slice(8) : start;
  const [tab, setTab] = useState(TABS.some(t => t[0] === first) ? first : "home"), [routed, setRouted] = useState(false);
  const [d, setD] = useState<Overview | null>(null), [err, setErr] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const load = useCallback(async () => { try { setD(await rp<Overview>("hall_overview")); setErr(null); } catch (e) { setErr(e instanceof Error ? e.message : "Could not load City Hall."); } }, []);
  useEffect(() => { void load(); const t = window.setInterval(() => void load(), 10000); return () => window.clearInterval(t); }, [load]);
  const act = async (fn: string, args: Record<string, unknown> | undefined, ok?: string) => {
    if (busy) return false; setBusy(true);
    try { const r = await rp<{ message?: string; ok?: boolean }>(fn, args); if (r && r.ok === false) toast.error(r.message ?? "Not done"); else toast.success(ok ?? r?.message ?? "Done"); await load(); refreshPlayer(); return !(r && r.ok === false); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong."); return false; } finally { setBusy(false); }
  };
  useEffect(() => { if (counter && d && !routed) { setRouted(true); if (d.staff) setTab("review"); } }, [counter, d, routed]);   // staff serving a counter land on the review desk
  const tabs = TABS.filter(([k]) => k !== "review" || d?.staff);
  return (<div className="absolute inset-0 z-[90] flex items-end justify-center bg-black/65 p-2 sm:items-center" onClick={onClose}>
    <div className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0d1218]/95 text-white shadow-2xl backdrop-blur" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between bg-gradient-to-r from-[#0a5a32] via-[#1b3a5c] to-[#0f2236] px-4 py-3">
        <div><div className="text-[10px] tracking-widest text-[#f0d37a]">🇳🇬 MICHAEL CITY · CITY HALL</div><b className="text-sm">Civic Registry & Public Services{d?.citizen ? ` · ${d.citizen.citizen_no}` : ""}</b></div>
        <button onClick={onClose} aria-label="Close"><X size={18} /></button>
      </div>
      <div className="flex gap-1 overflow-x-auto bg-black/40 px-2 py-2">{tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={"shrink-0 rounded-full px-3 py-1.5 text-[11px] font-black " + (tab === k ? "bg-[#d4a93c] text-[#1c1a10]" : "bg-white/10 text-white/80")}>{l}{k === "review" && d?.pending_review ? ` (${d.pending_review})` : ""}</button>)}</div>
      <div className="space-y-3 overflow-y-auto p-3 pb-6">
        {err && <p className="rounded-xl bg-red-500/20 p-3 text-xs font-bold text-red-200">{err}</p>}
        {!d && !err && <p className="p-6 text-center text-xs text-white/60">Loading…</p>}
        {d && tab === "home" && <Home d={d} act={act} busy={busy} go={setTab} />}
        {d && tab === "services" && <Services d={d} act={act} busy={busy} />}
        {d && tab === "requests" && <Requests d={d} act={act} busy={busy} />}
        {tab === "docs" && <Docs />}
        {d && tab === "licences" && <Licences d={d} act={act} busy={busy} />}
        {tab === "fines" && <Fines act={act} busy={busy} />}
        {tab === "jobs" && <Jobs act={act} busy={busy} />}
        {d && tab === "notices" && <Notices d={d} act={act} busy={busy} />}
        {d && tab === "review" && d.staff && <Review act={act} busy={busy} onDone={load} />}
      </div>
    </div></div>);
}
type Ctx = { act: (fn: string, args?: Record<string, unknown>, ok?: string) => Promise<boolean>; busy: boolean };

function Home({ d, act, busy, go }: { d: Overview; go: (t: string) => void } & Ctx) {
  return (<>
    <div className="rounded-2xl border border-[#d4a93c]/40 bg-gradient-to-br from-[#14304a] to-[#0a1a2a] p-4">
      <div className="flex items-center justify-between"><span className="text-[10px] tracking-widest text-[#f0d37a]">FEDERAL REPUBLIC · MICHAEL CITY</span><span className="text-lg">🇳🇬</span></div>
      {d.citizen ? <><div className="mt-2 text-xl font-black">{d.citizen.name}</div><div className="font-mono text-sm text-[#f0d37a]">{d.citizen.citizen_no}</div><div className="mt-1 text-[11px] text-white/60">Citizen since {when(d.citizen.issued_at)}{d.sim ? ` · SIM ${d.sim}` : ""}</div></>
        : <><div className="mt-2 text-base font-black">You are not yet a registered citizen</div><p className="mt-1 text-xs text-white/70">A Citizen ID unlocks certificates, permits and public-service jobs. Fee ₦2,000, issued instantly.</p>
          <button className={gold + " mt-3 w-full"} disabled={busy} onClick={() => void act("hall_citizen_register")}>Get my Citizen ID · ₦2,000</button></>}
    </div>
    <div className="grid grid-cols-2 gap-2">{[["services", "📝", "Apply for a permit or certificate"], ["licences", "🪪", "Licences, SIM & company"], ["jobs", "💼", "Public service jobs"], ["notices", "📢", "City notices"]].map(([k, i, l]) => <button key={k} onClick={() => go(k!)} className={card + " text-left"}><div className="text-xl">{i}</div><div className="text-xs font-bold">{l}</div></button>)}</div>
    <div className={card + " text-xs text-white/70"}>Licences: {d.licenses.length ? d.licenses.join(", ").replace(/_/g, " ") : "none yet"}<br />Company: {d.company ? `${d.company.name} (${d.company.reg_no})` : "none registered"}</div>
  </>);
}

function Services({ d, act, busy }: { d: Overview } & Ctx) {
  const [open, setOpen] = useState<string | null>(null), [txt, setTxt] = useState("");
  const cats = [...new Set(d.services.map(s => s.category))];
  return (<>{cats.map(c => <div key={c}><div className="mb-1 text-[10px] font-black tracking-widest text-[#f0d37a]">{c.toUpperCase()}</div>
    {d.services.filter(s => s.category === c).map(s => <div key={s.code} className={card + " mb-2"}>
      <div className="flex items-center justify-between gap-2"><b className="text-sm">{s.name}</b><span className="text-xs font-black text-[#f0d37a]">{s.fee ? naira(s.fee) : "Free"}</span></div>
      <p className="text-[11px] text-white/65">{s.descr}</p>
      {open === s.code ? <div className="mt-2 space-y-2"><textarea className={field} rows={3} maxLength={600} placeholder={s.hint} value={txt} onChange={e => setTxt(e.target.value)} />
        <div className="flex gap-2"><button className={gold + " flex-1"} disabled={busy || txt.trim().length < 10} onClick={() => void act("hall_apply", { _service: s.code, _details: txt }).then(ok => { if (ok) { setOpen(null); setTxt(""); } })}>Submit{s.fee ? ` · pay ${naira(s.fee)}` : ""}</button><button className="rounded-xl bg-white/10 px-3 text-xs" onClick={() => setOpen(null)}>Cancel</button></div></div>
        : <button className={gold + " mt-2"} disabled={s.needs_citizen && !d.citizen} onClick={() => { setOpen(s.code); setTxt(""); }}>{s.needs_citizen && !d.citizen ? "Citizen ID required" : "Apply"}</button>}
    </div>)}</div>)}</>);
}

function Requests({ d, act, busy }: { d: Overview } & Ctx) {
  if (!d.requests.length) return <p className="p-6 text-center text-xs text-white/60">No requests yet. Use “Apply” to submit one.</p>;
  return (<>{d.requests.map(r => <div key={r.id} className={card}>
    <div className="flex items-center justify-between"><b className="text-sm">{r.service_name}</b><span className={"rounded-full px-2 py-0.5 text-[10px] font-black " + (STATUS[r.status] ?? "")}>{r.status.toUpperCase()}</span></div>
    <div className="font-mono text-[10px] text-white/50">{r.ref} · {when(r.created_at)}{r.fee ? ` · ${naira(r.fee)}` : ""}</div>
    <p className="mt-1 text-[11px] text-white/70">{r.details}</p>
    {r.reply && <p className="mt-1 rounded-lg bg-white/10 p-2 text-[11px]"><b>Official reply:</b> {r.reply}</p>}
    {r.status === "pending" && <button className="mt-2 rounded-xl bg-white/10 px-3 py-1.5 text-[11px] font-bold" disabled={busy} onClick={() => void act("hall_cancel", { _id: r.id })}>Cancel & refund</button>}
  </div>)}</>);
}

function Docs() {
  const [docs, setDocs] = useState<any[] | null>(null);
  useEffect(() => { void rp<any[]>("gov_documents_list").then(setDocs).catch(() => setDocs([])); }, []);
  if (!docs) return <p className="p-6 text-center text-xs text-white/60">Loading…</p>;
  if (!docs.length) return <p className="p-6 text-center text-xs text-white/60">No civic documents yet. Approved certificates and permits appear here.</p>;
  return (<>{docs.map(x => <div key={x.ref} className={card}><div className="flex items-center justify-between"><b className="text-sm">{x.title}</b>{x.verified && <span className="text-[10px] font-black text-emerald-300">✔ VERIFIED</span>}</div>
    <div className="font-mono text-[10px] text-white/50">{x.ref} · {when(x.at)} · issued by {x.issuer}</div><p className="mt-1 text-[11px] text-white/70">{x.body}</p></div>)}</>);
}

function Licences({ d, act, busy }: { d: Overview } & Ctx) {
  const [co, setCo] = useState("");
  return (<>
    <div className={card}><div className="flex items-center justify-between"><b className="text-sm">📱 SIM registration</b><span className="text-xs font-black text-[#f0d37a]">{naira(1500)}</span></div>
      <p className="text-[11px] text-white/65">{d.sim ? `Your registered number: ${d.sim}` : "Register a phone number to use Messages and send money to contacts."}</p>
      {!d.sim && <button className={gold + " mt-2"} disabled={busy} onClick={() => void act("dm_sim_register")}>Register SIM</button>}</div>
    {LICENCES.map(([k, n, ds, p]) => <div key={k} className={card}><div className="flex items-center justify-between"><b className="text-sm">{n}</b><span className="text-xs font-black text-[#f0d37a]">{p ? naira(p) : "Free"}</span></div><p className="text-[11px] text-white/65">{ds}</p>
      {d.licenses.includes(k) ? <span className="mt-2 inline-block text-[11px] font-black text-emerald-300">✔ You hold this licence</span> : <button className={gold + " mt-2"} disabled={busy} onClick={() => void act("license_buy", { _kind: k }, `${n} issued`)}>Get licence</button>}</div>)}
    <div className={card}><div className="flex items-center justify-between"><b className="text-sm">🏢 Company registration</b><span className="text-xs font-black text-[#f0d37a]">{naira(50000)}</span></div>
      {d.company ? <p className="mt-1 text-[11px] text-emerald-300">✔ {d.company.name} · {d.company.reg_no}</p> : <><p className="text-[11px] text-white/65">Register a contractor company to bid for city tenders.</p><input className={field + " mt-2"} placeholder="Company name (4+ characters)" value={co} onChange={e => setCo(e.target.value)} maxLength={60} />
        <button className={gold + " mt-2"} disabled={busy || co.trim().length < 4} onClick={() => void act("gov_company_register", { _name: co }, "Company registered")}>Register company</button></>}</div>
  </>);
}

function Jobs({ act, busy }: Ctx) {
  const [vac, setVac] = useState<any[] | null>(null), [open, setOpen] = useState<string | null>(null), [letter, setLetter] = useState("");
  useEffect(() => { void rp<any[]>("gov_vacancies").then(setVac).catch(() => setVac([])); }, []);
  if (!vac) return <p className="p-6 text-center text-xs text-white/60">Loading…</p>;
  if (!vac.length) return <p className="p-6 text-center text-xs text-white/60">No public-service vacancies right now.</p>;
  return (<>{vac.map(v => { const k = v.position + "/" + v.ministry; return <div key={k} className={card}><div className="flex items-center justify-between gap-2"><b className="text-sm">{v.title}</b><span className="text-xs font-black text-[#f0d37a]">{naira(v.salary)}</span></div>
    <div className="text-[11px] text-white/60">{v.ministry_name} · {v.open} open{v.qual ? ` · ${v.qual}` : ""}</div>
    {open === k ? <div className="mt-2 space-y-2"><textarea className={field} rows={3} maxLength={500} placeholder="Write a short application letter (10+ characters)" value={letter} onChange={e => setLetter(e.target.value)} />
      <div className="flex gap-2"><button className={gold + " flex-1"} disabled={busy || letter.trim().length < 10} onClick={() => void act("gov_apply", { _position: v.position, _ministry: v.ministry, _letter: letter }, "Application sent").then(() => setOpen(null))}>Send application</button><button className="rounded-xl bg-white/10 px-3 text-xs" onClick={() => setOpen(null)}>Cancel</button></div></div>
      : <button className={gold + " mt-2"} onClick={() => { setOpen(k); setLetter(""); }}>Apply</button>}</div>; })}</>);
}

function Fines({ act, busy }: Ctx) {
  const [list, setList] = useState<{ id: string; fine: number; created_at: string }[] | null>(null);
  const reload = useCallback(() => rp<{ id: string; fine: number; created_at: string }[]>("hall_fines").then(setList).catch(() => setList([])), []);
  useEffect(() => { void reload(); }, [reload]);
  if (!list) return <p className="p-6 text-center text-xs text-white/60">Loading…</p>;
  if (!list.length) return <p className="p-6 text-center text-xs text-white/60">You have no unpaid fines. ✔</p>;
  return (<>{list.map(f => <div key={f.id} className={card}><div className="flex items-center justify-between"><b className="text-sm">Court / police fine</b><span className="text-sm font-black text-red-300">{naira(f.fine)}</span></div>
    <div className="text-[10px] text-white/50">Issued {when(f.created_at)}</div>
    <button className={gold + " mt-2"} disabled={busy} onClick={() => void act("hall_pay_fine", { _id: f.id }).then(ok => { if (ok) void reload(); })}>Pay {naira(f.fine)}</button></div>)}</>);
}

function Notices({ d, act, busy }: { d: Overview } & Ctx) {
  const [evs, setEvs] = useState<any[]>([]);
  const reload = useCallback(() => rp<any[]>("gov_events_list").then(setEvs).catch(() => setEvs([])), []);
  useEffect(() => { void reload(); }, [reload]);
  return (<>
    {evs.length > 0 && <div><div className="mb-1 text-[10px] font-black tracking-widest text-[#f0d37a]">CITY EVENTS</div>{evs.map(e => <div key={e.id} className={card + " mb-2"}>
      <div className="flex items-center justify-between"><b className="text-sm">{e.title}</b><span className={"rounded-full px-2 py-0.5 text-[10px] font-black " + (e.status === "live" ? "bg-emerald-400/20 text-emerald-200" : "bg-white/10 text-white/60")}>{String(e.status).toUpperCase()}</span></div>
      <div className="text-[10px] text-white/50">{e.kind} · {when(e.at)} · host {e.host} · {e.attendees} attending</div>{e.note && <p className="mt-1 text-[11px] text-white/70">{e.note}</p>}
      {e.status === "live" && !e.attending && <button className={gold + " mt-2"} disabled={busy} onClick={() => void act("gov_event_attend", { _id: e.id }, "You are attending").then(() => reload())}>Attend</button>}
      {e.attending && <span className="mt-2 inline-block text-[11px] font-black text-emerald-300">✔ You are attending</span>}</div>)}</div>}
    <div className="mb-1 text-[10px] font-black tracking-widest text-[#f0d37a]">NOTICES</div>
    {!d.notices.length && <p className="p-4 text-center text-xs text-white/60">No city notices have been posted.</p>}
    {d.notices.map((n, i) => <div key={i} className={card}><b className="text-sm">{n.title}</b><div className="text-[10px] text-white/50">{n.author_title ?? "City Hall"} · {when(n.created_at)}</div><p className="mt-1 text-[11px] text-white/75">{n.body}</p></div>)}</>);
}

function Review({ act, busy, onDone }: Ctx & { onDone: () => Promise<void> }) {
  const [list, setList] = useState<any[] | null>(null), [note, setNote] = useState<Record<string, string>>({});
  const refresh = useCallback(() => rp<any[]>("hall_review_list").then(setList).catch(() => setList([])), []);
  useEffect(() => { void refresh(); }, [refresh]);
  const decide = async (id: string, approve: boolean) => { if (await act("hall_decide", { _id: id, _approve: approve, _reply: note[id] ?? "" })) { await refresh(); await onDone(); } };
  if (!list) return <p className="p-6 text-center text-xs text-white/60">Loading…</p>;
  if (!list.length) return <p className="p-6 text-center text-xs text-white/60">Nothing waiting for review. 🎉</p>;
  return (<>{list.map(r => <div key={r.id} className={card}><div className="flex items-center justify-between"><b className="text-sm">{r.service_name}</b><span className="text-[10px] text-white/50">{r.ref}</span></div>
    <div className="text-[11px] text-white/60">{r.applicant} · {when(r.created_at)} · {r.fee ? naira(r.fee) : "free"}</div><p className="mt-1 text-[11px] text-white/80">{r.details}</p>
    <input className={field + " mt-2"} placeholder="Reply to applicant (required to reject)" value={note[r.id] ?? ""} onChange={e => setNote(o => ({ ...o, [r.id]: e.target.value }))} maxLength={300} />
    <div className="mt-2 flex gap-2"><button className={gold + " flex-1"} disabled={busy} onClick={() => void decide(r.id, true)}>Approve</button><button className="flex-1 rounded-xl bg-red-500/80 px-3 py-2 text-xs font-black disabled:opacity-40" disabled={busy || !(note[r.id] ?? "").trim()} onClick={() => void decide(r.id, false)}>Reject & refund</button></div></div>)}</>);
}
