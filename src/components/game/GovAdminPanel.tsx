import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { naira, refreshPlayer } from "@/lib/civic";
import { gov, GOV_CATEGORIES } from "@/lib/govAdmin";
import { Btn, Card, H, Inp, PlayerPick, Tabs, Bar } from "@/components/game/CivicUi";

const when = (d: string) => new Date(d).toLocaleString("en-NG", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" });
const sel = "w-full rounded-xl border border-black/10 bg-white px-2 py-2.5 text-xs";

function useGov<T = any>(fn: string, args?: Record<string, unknown>, poll = 0) {
  const [d, setD] = useState<T | null>(null);
  const key = JSON.stringify(args ?? {});
  const load = useCallback(() => { void gov<T>(fn, args).then(setD).catch(() => undefined); }, [fn, key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); if (!poll) return; const t = window.setInterval(load, poll); return () => window.clearInterval(t); }, [load, poll]);
  return [d, load] as const;
}
function useDo(reload: () => void) {
  const [busy, setBusy] = useState(false);
  const run = async (fn: string, args: Record<string, unknown>, ok: string) => {
    setBusy(true);
    try { const r = await gov(fn, args); toast.success(ok); reload(); refreshPlayer(); return r ?? true; }
    catch (e) { toast.error((e as Error).message); return null; } finally { setBusy(false); }
  };
  return { busy, run };
}

export function GovAdminPanel() {
  const [dash, reload] = useGov<any>("gov_dashboard", undefined, 15000);
  const [tab, setTab] = useState("overview");
  if (!dash) return <p className="p-6 text-center text-xs text-black/50">Loading Government House…</p>;
  const me = dash.me ?? {};
  const tabs: [string, string][] = [["overview", "Overview"], ["budget", "Budget"], ["projects", "Projects"], ["jobs", "Jobs & ID"], ["meetings", "Meetings"], ["events", "Events & Press"], ["emergency", "Emergency"], ["oversight", "Oversight"]];
  return <div className="pb-8"><Tabs value={tab} onChange={setTab} tabs={tabs} /><div className="space-y-3 px-3">
    {tab === "overview" && <Overview d={dash} />}
    {tab === "budget" && <Budget d={dash} reloadDash={reload} />}
    {tab === "projects" && <Projects d={dash} />}
    {tab === "jobs" && <Jobs d={dash} />}
    {tab === "meetings" && <Meetings d={dash} />}
    {tab === "events" && <Events d={dash} />}
    {tab === "emergency" && <Emergency d={dash} />}
    {tab === "oversight" && <Oversight d={dash} />}
    {me.admin && <p className="text-center text-[10px] text-black/40">Admin override is active and every override is audit-logged.</p>}
  </div></div>;
}

function Overview({ d }: { d: any }) {
  return <>
    <Card className="bg-gradient-to-br from-emerald-800 to-slate-900 text-white"><div className="text-[10px] font-bold uppercase tracking-widest text-white/60">State treasury{d.acting ? " · Deputy acting" : ""}</div>
      <div className="text-2xl font-black">{naira(d.treasury)}</div><div className="mt-1 text-[10px] text-white/70">30 days: in {naira(d.revenue30)} · out {naira(d.spend30)}</div></Card>
    <div className="grid grid-cols-3 gap-2 text-center">{([["Projects live", d.projects?.active], ["Completed", d.projects?.completed], ["Pending", d.projects?.pending], ["Staff", d.employees], ["Petitions", d.petitions_pending], ["Emergencies", d.emergencies_active]] as [string, number][]).map(([k, v]) =>
      <Card key={k}><div className="text-lg font-black">{v ?? 0}</div><div className="text-[9px] font-bold uppercase text-black/40">{k}</div></Card>)}</div>
    <H>Ministries</H>
    {(d.ministries ?? []).map((m: any) => <Card key={m.code}><div className="flex justify-between"><b className="text-sm">{m.name}</b><span className="text-[10px] text-black/40">{m.staff} staff</span></div>
      <p className="text-[11px] text-black/60">{m.commissioner ? "Commissioner: " + m.commissioner : "Commissioner seat vacant"}{m.perm_sec ? " · Perm Sec: " + m.perm_sec : ""}</p>
      <div className="mt-1 text-[10px] text-black/50">Budget {naira(m.budget)} · spent {naira(m.spent)} · reserved {naira(m.reserved)}</div><Bar v={m.budget ? ((m.spent + m.reserved) / m.budget) * 100 : 0} color="bg-amber-500" /></Card>)}
    <H>Offices</H>
    {(d.offices ?? []).map((o: any) => <Card key={o.code}><b className="text-xs">{o.title}</b><span className="ml-2 text-[10px] text-black/40">{o.elected ? "elected" : "appointed"}</span>
      <p className="text-[11px] text-black/60">{(o.holders ?? []).length ? (o.holders as any[]).map(h => h.name).join(", ") : "Vacant"}</p></Card>)}
  </>;
}

function Budget({ d, reloadDash }: { d: any; reloadDash: () => void }) {
  const [st, reload] = useGov<any>("gov_budget_state", undefined, 10000);
  const { busy, run } = useDo(() => { reload(); reloadDash(); });
  const [m, setM] = useState(""); const [amt, setAmt] = useState("1000000"); const [note, setNote] = useState("");
  const me = d.me ?? {};
  return <>
    <Card><H>Request ministry budget</H>
      <select className={sel} value={m} onChange={e => setM(e.target.value)}><option value="">Ministry…</option>{(d.ministries ?? []).map((x: any) => <option key={x.code} value={x.code}>{x.name}</option>)}</select>
      <Inp className="mt-2" inputMode="numeric" value={amt} onChange={e => setAmt(e.target.value.replace(/\D/g, ""))} /><Inp className="mt-2" placeholder="Justification" value={note} onChange={e => setNote(e.target.value)} />
      <div className="mt-2 grid grid-cols-2 gap-2"><Btn disabled={busy || !m} onClick={() => void run("gov_budget_request", { _ministry: m, _amount: Number(amt), _note: note }, "Request filed")}>Commissioner request</Btn>
        <Btn tone="blue" disabled={busy || !m} onClick={() => void run("gov_budget_review", { _ministry: m, _amount: Number(amt), _note: note }, "Review recorded")}>Finance review</Btn></div></Card>
    <Card><H>Annual budget (Governor submits · Senators vote)</H>
      <div className="grid grid-cols-2 gap-2"><Btn disabled={busy} onClick={() => void run("gov_budget_submit", {}, "Budget submitted to the Legislature")}>Submit budget</Btn>
        <Btn tone="amber" disabled={busy} onClick={() => void run("gov_budget_enact_vacant", {}, "Budget enacted")}>Enact (no Senate)</Btn></div>
      <p className="mt-2 text-[10px] text-black/50">Senators seated: {st?.senators ?? 0}. {me.senator ? "You are a Senator." : ""}</p>
      {(st?.cycles ?? []).map((c: any) => <div key={c.id} className="mt-2 rounded-xl bg-black/5 p-2 text-xs"><b>{c.ref}</b> · {c.status} · yes {c.yes} / no {c.no}
        {c.status === "submitted" && !c.voted && <div className="mt-1 flex gap-2"><Btn disabled={busy} onClick={() => void run("gov_budget_vote", { _yes: true }, "Voted yes")}>Approve</Btn><Btn tone="red" disabled={busy} onClick={() => void run("gov_budget_vote", { _yes: false }, "Voted no")}>Reject</Btn></div>}</div>)}</Card></>;
}

function Projects({ d }: { d: any }) {
  const [list, reload] = useGov<any[]>("gov_projects_list", undefined, 12000);
  const { busy, run } = useDo(reload);
  const [cat, setCat] = useState("school"); const [sites, setSites] = useState<any[]>([]); const [site, setSite] = useState("");
  const [title, setTitle] = useState(""); const [desc, setDesc] = useState(""); const [scale, setScale] = useState(1);
  const [company, setCompany] = useState(""); const [quote, setQuote] = useState("");
  useEffect(() => { void gov<any[]>("gov_sites_free", { _category: cat }).then(s => { setSites(s); setSite(s[0]?.code ?? ""); }).catch(() => setSites([])); }, [cat]);
  const me = d.me ?? {};
  return <>
    <Card><H>Propose a public project</H>
      <select className={sel} value={cat} onChange={e => setCat(e.target.value)}>{GOV_CATEGORIES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
      <select className={sel + " mt-2"} value={site} onChange={e => setSite(e.target.value)}>{sites.length === 0 && <option value="">No free sites</option>}{sites.map(s => <option key={s.code} value={s.code}>{s.label}</option>)}</select>
      <Inp className="mt-2" placeholder="Project title" value={title} onChange={e => setTitle(e.target.value)} /><Inp className="mt-2" placeholder="Description" value={desc} onChange={e => setDesc(e.target.value)} />
      <select className={sel + " mt-2"} value={scale} onChange={e => setScale(Number(e.target.value))}><option value={1}>Standard scale</option><option value={2}>Large (×2 cost)</option><option value={3}>Major (×3 cost)</option></select>
      <Btn className="mt-2 w-full" disabled={busy || !site || title.trim().length < 4} onClick={() => void run("gov_project_propose", { _category: cat, _title: title, _desc: desc, _site: site, _scale: scale }, "Project proposed").then(r => r && setTitle(""))}>Propose</Btn></Card>
    <Card><H>Contractor company</H>{me.company ? <p className="text-xs">Registered: <b>{me.company}</b></p> : <><Inp placeholder="Company name" value={company} onChange={e => setCompany(e.target.value)} />
      <Btn className="mt-2 w-full" disabled={busy || company.trim().length < 3} onClick={() => void run("gov_company_register", { _name: company }, "Company registered")}>Register company</Btn></>}</Card>
    {(list ?? []).map((p: any) => <Card key={p.id}>
      <div className="flex justify-between gap-2"><b className="text-sm">{p.title}</b><span className="rounded bg-black/10 px-1.5 text-[9px] font-black uppercase">{String(p.status).replace("_", " ")}</span></div>
      <p className="text-[11px] text-black/60">{p.ref} · {p.category_label} · {p.site_label} · est. {naira(p.est_cost)}{p.contract_amount ? " · contract " + naira(p.contract_amount) + " paid " + naira(p.paid) : ""}</p>
      {p.status === "in_progress" || p.status === "contracted" ? <Bar v={p.progress} /> : null}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {p.status === "proposed" && <><Btn disabled={busy} onClick={() => void run("gov_project_finance", { _id: p.id, _ok: true, _note: "Funds available" }, "Finance cleared")}>Finance clear</Btn><Btn tone="red" disabled={busy} onClick={() => void run("gov_project_finance", { _id: p.id, _ok: false, _note: "Declined" }, "Declined")}>Decline</Btn></>}
        {p.status === "finance_cleared" && <><Btn disabled={busy} onClick={() => void run("gov_project_approve", { _id: p.id, _ok: true, _note: "Approved" }, "Approved")}>Approve</Btn><Btn tone="red" disabled={busy} onClick={() => void run("gov_project_approve", { _id: p.id, _ok: false, _note: "Rejected" }, "Rejected")}>Reject</Btn></>}
        {p.status === "approved" && <Btn tone="blue" disabled={busy} onClick={() => void run("gov_tender_open", { _id: p.id, _mins: 5 }, "Tender opened")}>Open tender (5 min)</Btn>}
        {p.status === "tendering" && <Tender p={p} busy={busy} run={run} quote={quote} setQuote={setQuote} />}
        {(p.status === "contracted" || p.status === "in_progress") && <><Btn disabled={busy} onClick={() => void run("gov_project_work", { _id: p.id }, "Work done")}>Do work</Btn>
          {[25, 50, 75, 100].map(ms => <Btn key={ms} tone="gray" disabled={busy} onClick={() => void run("gov_invoice_submit", { _id: p.id, _milestone: ms }, "Invoice " + ms + "% sent")}>Invoice {ms}%</Btn>)}</>}
        {p.status === "inspection" && <><Btn disabled={busy} onClick={() => void run("gov_project_inspect", { _id: p.id, _pass: true, _note: "Passed" }, "Commissioned")}>Pass inspection</Btn><Btn tone="red" disabled={busy} onClick={() => void run("gov_project_inspect", { _id: p.id, _pass: false, _note: "Rework needed" }, "Sent back")}>Fail</Btn></>}
        {!["commissioned", "cancelled"].includes(p.status) && <Btn tone="gray" disabled={busy} onClick={() => void run("gov_project_cancel", { _id: p.id, _reason: "Cancelled by official" }, "Cancelled")}>Cancel</Btn>}
      </div>
      {(p.invoices ?? []).filter((i: any) => i.status === "submitted").map((i: any) => <div key={i.id} className="mt-2 flex items-center justify-between rounded-xl bg-black/5 p-2 text-xs"><span>Invoice {i.milestone}% · {naira(i.amount)}</span><Btn disabled={busy} onClick={() => void run("gov_invoice_pay", { _invoice: i.id }, "Invoice paid")}>Pay</Btn></div>)}
    </Card>)}
    {(list ?? []).length === 0 && <Card className="text-xs text-black/50">No projects yet.</Card>}</>;
}
function Tender({ p, busy, run, quote, setQuote }: any) {
  const [bids, setBids] = useState<any[]>([]);
  useEffect(() => { void gov<any[]>("gov_bids_list", { _project: p.id }).then(setBids).catch(() => setBids([])); }, [p.id, p.tender?.bids]);
  return <div className="w-full space-y-2"><p className="text-[10px] text-black/50">Tender closes {p.tender ? when(p.tender.closes_at) : "—"} · {p.tender?.bids ?? 0} bids{p.tender?.my_bid ? " · your bid " + naira(p.tender.my_bid) : ""}</p>
    <div className="flex gap-2"><Inp inputMode="numeric" placeholder="Your quote ₦" value={quote} onChange={(e: any) => setQuote(e.target.value.replace(/\D/g, ""))} /><Btn disabled={busy || !quote} onClick={() => void run("gov_bid", { _project: p.id, _quote: Number(quote), _note: "" }, "Bid placed")}>Bid</Btn></div>
    {bids.map((b: any) => <div key={b.id} className="flex items-center justify-between rounded-xl bg-black/5 p-2 text-xs"><span>{b.company} · {naira(b.quote)}</span><Btn disabled={busy} onClick={() => void run("gov_tender_award", { _project: p.id, _bid: b.id, _why: "Best value" }, "Awarded")}>Award</Btn></div>)}</div>;
}

function Jobs({ d }: { d: any }) {
  const [card, reloadCard] = useGov<any>("gov_my_card");
  const [vac, reloadVac] = useGov<any[]>("gov_vacancies");
  const [apps, reloadApps] = useGov<any[]>("gov_applications_list", undefined, 15000);
  const reload = () => { reloadCard(); reloadVac(); reloadApps(); };
  const { busy, run } = useDo(reload);
  const [letter, setLetter] = useState("");
  const [target, setTarget] = useState<any>(null); const [pos, setPos] = useState(""); const [reason, setReason] = useState("");
  return <>
    {card && <Card className="bg-gradient-to-br from-emerald-700 to-emerald-950 text-white"><div className="text-[10px] font-bold uppercase tracking-widest text-white/60">Government ID</div>
      <div className="text-base font-black">{card.name}</div><div className="text-xs">{card.title} · {card.ministry}</div><div className="mt-1 text-[10px] text-white/70">No. {card.emp_no} · Salary {naira(card.salary)} · Owed {naira(card.owed)} · Attendance {card.attendance}</div>
      <Btn className="mt-2" tone="amber" disabled={busy} onClick={() => void run("gov_clock_in", {}, "Clocked in")}>Clock in</Btn></Card>}
    <Card><H>Open positions</H><Inp placeholder="Cover letter (optional)" value={letter} onChange={e => setLetter(e.target.value)} />
      {(vac ?? []).map((v: any) => <div key={v.position + v.ministry} className="mt-2 flex items-center justify-between rounded-xl bg-black/5 p-2 text-xs"><div><b>{v.title}</b><div className="text-[10px] text-black/50">{v.ministry_name} · {naira(v.salary)} · {v.open} open</div></div>
        <Btn disabled={busy} onClick={() => void run("gov_apply", { _position: v.position, _ministry: v.ministry, _letter: letter }, "Application sent")}>Apply</Btn></div>)}
      {(vac ?? []).length === 0 && <p className="mt-2 text-xs text-black/50">No openings right now.</p>}</Card>
    <Card><H>Applications</H>{(apps ?? []).length === 0 && <p className="text-xs text-black/50">None.</p>}
      {(apps ?? []).map((a: any) => <div key={a.id} className="mt-2 rounded-xl bg-black/5 p-2 text-xs"><div className="flex justify-between"><b>{a.title} · {a.who}</b><span className="uppercase text-[9px] font-black">{a.status}</span></div>
        <p className="text-black/60">{a.ref} · skill {a.skill}{a.letter ? " · " + a.letter : ""}</p>
        {!a.mine && a.status === "pending" && <div className="mt-1 flex gap-2"><Btn disabled={busy} onClick={() => void run("gov_application_decide", { _id: a.id, _action: "hire", _note: "Welcome aboard" }, "Hired")}>Hire</Btn><Btn tone="red" disabled={busy} onClick={() => void run("gov_application_decide", { _id: a.id, _action: "reject", _note: "Not selected" }, "Rejected")}>Reject</Btn></div>}</div>)}</Card>
    <Card><H>Promote or terminate</H><PlayerPick onPick={setTarget} label="Employee" />
      {target && <p className="mt-1 text-xs font-bold">{target.name}</p>}<Inp className="mt-2" placeholder="New position code (promotion)" value={pos} onChange={e => setPos(e.target.value)} /><Inp className="mt-2" placeholder="Reason" value={reason} onChange={e => setReason(e.target.value)} />
      <div className="mt-2 grid grid-cols-2 gap-2"><Btn disabled={busy || !target || !pos} onClick={() => void run("gov_promote", { _player: target.id, _position: pos, _note: reason }, "Promoted")}>Promote</Btn><Btn tone="red" disabled={busy || !target || reason.length < 4} onClick={() => void run("gov_terminate", { _player: target.id, _reason: reason }, "Terminated")}>Terminate</Btn></div></Card>
    <Card><H>Appoint to office (Governor)</H><AppointBox d={d} /></Card></>;
}
function AppointBox({ d }: { d: any }) {
  const [t, setT] = useState<any>(null); const [off, setOff] = useState("");
  const { busy, run } = useDo(() => undefined);
  const offices = (d.offices ?? []).filter((o: any) => !o.elected);
  return <><select className={sel} value={off} onChange={e => setOff(e.target.value)}><option value="">Office…</option>{offices.map((o: any) => <option key={o.code} value={o.code}>{o.title}</option>)}</select>
    <div className="mt-2"><PlayerPick onPick={setT} label="Appointee" /></div>{t && <p className="mt-1 text-xs font-bold">{t.name}</p>}
    <div className="mt-2 grid grid-cols-2 gap-2"><Btn disabled={busy || !t || !off} onClick={() => void run("gov_appoint", { _office: off, _target: t.id }, "Appointed")}>Appoint</Btn><Btn tone="red" disabled={busy || !t || !off} onClick={() => void run("gov_remove", { _office: off, _target: t.id, _reason: "Removed by the Governor" }, "Removed")}>Remove</Btn></div></>;
}

function Meetings({ d }: { d: any }) {
  const [ms, reload] = useGov<any[]>("gov_meeting_list", undefined, 6000);
  const { busy, run } = useDo(reload);
  const [title, setTitle] = useState(""); const [kind, setKind] = useState("cabinet"); const [mins, setMins] = useState("2"); const [agenda, setAgenda] = useState("");
  const [motion, setMotion] = useState(""); const [note, setNote] = useState(""); const [seat, setSeat] = useState(1);
  return <>
    <Card><H>Schedule a meeting</H><Inp placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} />
      <div className="mt-2 grid grid-cols-2 gap-2"><select className={sel} value={kind} onChange={e => setKind(e.target.value)}>{["cabinet", "executive", "ministry", "emergency", "security"].map(k => <option key={k} value={k}>{k}</option>)}</select><Inp inputMode="numeric" placeholder="Starts in (min)" value={mins} onChange={e => setMins(e.target.value.replace(/\D/g, ""))} /></div>
      <textarea className="mt-2 w-full rounded-xl border border-black/10 px-3 py-2 text-sm" rows={2} placeholder="Agenda (one item per line)" value={agenda} onChange={e => setAgenda(e.target.value)} />
      <Btn className="mt-2 w-full" disabled={busy || title.trim().length < 4} onClick={() => void run("gov_meeting_create", { _title: title, _kind: kind, _mins: Number(mins || 0), _agenda: agenda, _invitees: [] }, "Meeting scheduled").then(r => r && setTitle(""))}>Schedule (invites cabinet automatically)</Btn></Card>
    {(ms ?? []).map((m: any) => <Card key={m.id}>
      <div className="flex justify-between gap-2"><b className="text-sm">{m.title}</b><span className="rounded bg-black/10 px-1.5 text-[9px] font-black uppercase">{m.status}</span></div>
      <p className="text-[11px] text-black/60">{m.ref} · {m.kind} · {when(m.starts_at)} · host {m.host}</p>
      {(m.agenda ?? []).map((a: string, i: number) => <p key={i} className="text-[11px]">• {a}</p>)}
      <p className="mt-1 text-[10px] text-black/50">Seated: {(m.seated ?? []).map((s: any) => s.player + " (" + s.seat + ")").join(", ") || "nobody"}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {m.status === "scheduled" && m.is_host && <Btn disabled={busy} onClick={() => void run("gov_meeting_start", { _id: m.id }, "Meeting started")}>Start</Btn>}
        {m.status === "live" && <><select className="rounded-xl border border-black/10 px-2 text-xs" value={seat} onChange={e => setSeat(Number(e.target.value))}>{Array.from({ length: 15 }, (_, i) => <option key={i} value={i}>Seat {i}</option>)}</select>
          <Btn disabled={busy} onClick={() => void run("gov_meeting_join", { _id: m.id, _seat: seat }, "Seated")}>Take seat</Btn></>}
        {m.status === "live" && m.is_host && <Btn tone="red" disabled={busy} onClick={() => void run("gov_meeting_end", { _id: m.id }, "Meeting ended; minutes filed")}>End</Btn>}
      </div>
      {m.status === "live" && <><div className="mt-2 flex gap-2"><Inp placeholder="Move a motion" value={motion} onChange={e => setMotion(e.target.value)} /><Btn disabled={busy || motion.length < 5} onClick={() => void run("gov_meeting_motion", { _id: m.id, _text: motion }, "Motion tabled").then(r => r && setMotion(""))}>Table</Btn></div>
        <div className="mt-2 flex gap-2"><Inp placeholder="Minute note" value={note} onChange={e => setNote(e.target.value)} /><Btn tone="gray" disabled={busy || !note} onClick={() => void run("gov_meeting_minutes", { _id: m.id, _text: note }, "Minuted").then(r => r && setNote(""))}>Minute</Btn></div></>}
      {(m.motions ?? []).map((t: any) => <div key={t.id} className="mt-2 rounded-xl bg-black/5 p-2 text-xs"><b>{t.text}</b> <span className="text-black/50">by {t.by} · {t.status} · {t.yes} yes / {t.no} no</span>
        {t.status === "open" && <div className="mt-1 flex gap-2">{!t.voted && <><Btn disabled={busy} onClick={() => void run("gov_meeting_vote", { _motion: t.id, _yes: true }, "Voted yes")}>Yes</Btn><Btn tone="red" disabled={busy} onClick={() => void run("gov_meeting_vote", { _motion: t.id, _yes: false }, "Voted no")}>No</Btn></>}
          {m.is_host && <Btn tone="gray" disabled={busy} onClick={() => void run("gov_motion_close", { _motion: t.id }, "Motion closed")}>Close</Btn>}</div>}</div>)}
    </Card>)}
    {(ms ?? []).length === 0 && <Card className="text-xs text-black/50">No meetings in the last 3 days.</Card>}</>;
}

const EVENT_KINDS = ["inauguration", "swearing_in", "budget_presentation", "award", "independence", "banquet", "vip_reception", "diplomatic", "town_hall", "accountability", "commissioning", "press_conference"];
function Events({ d }: { d: any }) {
  const [evs, reloadE] = useGov<any[]>("gov_events_list", undefined, 8000);
  const [docs, reloadD] = useGov<any[]>("gov_documents_list");
  const [pets, reloadP] = useGov<any[]>("gov_petitions_list", { _dept: "public_service" });
  const reload = () => { reloadE(); reloadD(); reloadP(); };
  const { busy, run } = useDo(reload);
  const [kind, setKind] = useState("town_hall"); const [title, setTitle] = useState(""); const [mins, setMins] = useState("5");
  const [pt, setPt] = useState(""); const [pb, setPb] = useState("");
  const [dk, setDk] = useState("directive"); const [dt, setDt] = useState(""); const [db, setDb] = useState("");
  return <>
    <Card><H>Schedule an event</H><select className={sel} value={kind} onChange={e => setKind(e.target.value)}>{EVENT_KINDS.map(k => <option key={k} value={k}>{k.replaceAll("_", " ")}</option>)}</select>
      <Inp className="mt-2" placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} /><Inp className="mt-2" inputMode="numeric" placeholder="Starts in (min)" value={mins} onChange={e => setMins(e.target.value.replace(/\D/g, ""))} />
      <Btn className="mt-2 w-full" disabled={busy || title.trim().length < 4} onClick={() => void run("gov_event_schedule", { _kind: kind, _title: title, _mins: Number(mins || 0), _note: "" }, "Event scheduled").then(r => r && setTitle(""))}>Schedule & announce</Btn></Card>
    {(evs ?? []).map((e: any) => <Card key={e.id}><div className="flex justify-between"><b className="text-sm">{e.title}</b><span className="rounded bg-black/10 px-1.5 text-[9px] font-black uppercase">{e.status}</span></div>
      <p className="text-[11px] text-black/60">{e.kind.replaceAll("_", " ")} · {when(e.at)} · {e.attendees} attending</p>
      <div className="mt-2 flex gap-2">{e.is_host && e.status === "scheduled" && <Btn disabled={busy} onClick={() => void run("gov_event_set", { _id: e.id, _status: "live" }, "Event live")}>Go live</Btn>}
        {e.is_host && e.status === "live" && <Btn tone="red" disabled={busy} onClick={() => void run("gov_event_set", { _id: e.id, _status: "ended" }, "Event ended")}>End</Btn>}
        {e.status === "live" && !e.attending && <Btn tone="blue" disabled={busy} onClick={() => void run("gov_event_attend", { _id: e.id }, "Checked in")}>Attend</Btn>}</div></Card>)}
    <Card><H>Press statement</H><Inp placeholder="Headline" value={pt} onChange={e => setPt(e.target.value)} /><textarea className="mt-2 w-full rounded-xl border border-black/10 px-3 py-2 text-sm" rows={3} placeholder="Statement" value={pb} onChange={e => setPb(e.target.value)} />
      <Btn className="mt-2 w-full" tone="blue" disabled={busy || pt.length < 4 || pb.length < 10} onClick={() => void run("gov_press_statement", { _title: pt, _body: pb }, "Statement published").then(r => { if (r) { setPt(""); setPb(""); } })}>Publish to the city</Btn></Card>
    <Card><H>Issue an official document</H><select className={sel} value={dk} onChange={e => setDk(e.target.value)}>{["directive", "memo", "correspondence", "permit", "policy"].map(k => <option key={k} value={k}>{k}</option>)}</select>
      <Inp className="mt-2" placeholder="Title" value={dt} onChange={e => setDt(e.target.value)} /><textarea className="mt-2 w-full rounded-xl border border-black/10 px-3 py-2 text-sm" rows={3} placeholder="Body" value={db} onChange={e => setDb(e.target.value)} />
      <Btn className="mt-2 w-full" disabled={busy || dt.length < 4 || db.length < 10} onClick={() => void run("gov_document_issue", { _kind: dk, _title: dt, _body: db, _to: null, _public: true }, "Document issued and signed").then(r => { if (r) { setDt(""); setDb(""); } })}>Issue (public for directives/policy)</Btn></Card>
    <H>Document register</H>{(docs ?? []).map((x: any) => <Card key={x.ref}><b className="text-xs">{x.title}</b> <span className="text-[10px] text-black/40">{x.kind}</span>
      <p className="text-[11px] text-black/70">{x.body}</p><p className="text-[10px] text-black/40">{x.ref} · {x.issuer ?? "Government"} · {when(x.at)} · {x.verified ? "✔ signature valid" : "✖ signature mismatch"}</p></Card>)}
    <H>Petitions</H>{(pets ?? []).map((p: any) => <Card key={p.id}><b className="text-xs">{p.title}</b> <span className="text-[10px] text-black/40">{p.ref} · {p.status}</span>
      <p className="text-[11px]">{p.body}</p>{p.reply && <p className="text-[11px] text-emerald-700">Reply: {p.reply}</p>}
      {(p.history ?? []).map((h: any, i: number) => <p key={i} className="text-[10px] text-black/40">{when(h.at)} · {h.status}{h.by ? " · " + h.by : ""}</p>)}</Card>)}</>;
}

function Emergency({ d }: { d: any }) {
  const [ems, reload] = useGov<any[]>("gov_emergency_list", undefined, 8000);
  const { busy, run } = useDo(reload);
  const [kind, setKind] = useState("fire"); const [sev, setSev] = useState(2); const [title, setTitle] = useState(""); const [desc, setDesc] = useState("");
  const [agency, setAgency] = useState("police"); const [dir, setDir] = useState(""); const [amt, setAmt] = useState("100000");
  return <>
    <Card><H>Declare an emergency</H><select className={sel} value={kind} onChange={e => setKind(e.target.value)}>{["fire", "road_accident", "flood", "infrastructure_failure", "security_incident", "public_health"].map(k => <option key={k} value={k}>{k.replaceAll("_", " ")}</option>)}</select>
      <select className={sel + " mt-2"} value={sev} onChange={e => setSev(Number(e.target.value))}><option value={1}>Severity 1 — minor</option><option value={2}>Severity 2 — serious</option><option value={3}>Severity 3 — critical</option></select>
      <Inp className="mt-2" placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} /><Inp className="mt-2" placeholder="Details" value={desc} onChange={e => setDesc(e.target.value)} />
      <Btn className="mt-2 w-full" tone="red" disabled={busy || title.trim().length < 4} onClick={() => void run("gov_emergency_declare", { _kind: kind, _sev: sev, _title: title, _desc: desc }, "Emergency declared").then(r => r && setTitle(""))}>Declare & alert emergency services</Btn></Card>
    {(ems ?? []).map((e: any) => <Card key={e.id}><div className="flex justify-between"><b className="text-sm">{e.title}</b><span className="rounded bg-black/10 px-1.5 text-[9px] font-black uppercase">{e.status} · sev {e.severity}</span></div>
      <p className="text-[11px] text-black/60">{e.ref} · {e.kind.replaceAll("_", " ")} · fund {naira(e.fund)}</p>
      {(e.actions ?? []).map((a: any, i: number) => <p key={i} className="text-[11px]">→ {a.agency}: {a.directive} <span className="text-black/40">({a.by})</span></p>)}
      {e.status === "active" && <div className="mt-2 space-y-2">
        <div className="flex gap-2"><select className="rounded-xl border border-black/10 px-2 text-xs" value={agency} onChange={x => setAgency(x.target.value)}>{["police", "fire", "hospitals", "transport", "environment", "works"].map(k => <option key={k}>{k}</option>)}</select><Inp placeholder="Directive" value={dir} onChange={x => setDir(x.target.value)} />
          <Btn disabled={busy || dir.length < 5} onClick={() => void run("gov_emergency_action", { _id: e.id, _agency: agency, _directive: dir }, "Directive issued").then(r => r && setDir(""))}>Send</Btn></div>
        <div className="flex gap-2"><Inp inputMode="numeric" value={amt} onChange={x => setAmt(x.target.value.replace(/\D/g, ""))} /><Btn tone="amber" disabled={busy || !amt} onClick={() => void run("gov_emergency_fund", { _id: e.id, _amt: Number(amt) }, "Emergency funds released")}>Release funds</Btn></div>
        <Btn tone="gray" disabled={busy} onClick={() => void run("gov_emergency_close", { _id: e.id }, "Emergency closed")}>Stand down</Btn></div>}</Card>)}</>;
}

function Oversight({ d }: { d: any }) {
  const [audit, reloadA] = useGov<any[]>("gov_audit_list", { _limit: 40 });
  const [ledger, reloadL] = useGov<any[]>("gov_ledger_list", { _limit: 25 });
  const [inv, reloadI] = useGov<any[]>("gov_investigations_list", undefined, 10000);
  const [perf] = useGov<any[]>("gov_performance");
  const reload = () => { reloadA(); reloadL(); reloadI(); };
  const { busy, run } = useDo(reload);
  const [t, setT] = useState<any>(null); const [kind, setKind] = useState("misuse_of_funds"); const [sum, setSum] = useState(""); const [ev, setEv] = useState(""); const [rsp, setRsp] = useState("");
  const [em, setEm] = useState(""); const [sc, setSc] = useState("7");
  return <>
    <Card><H>Open an investigation (police, prosecutors, Justice)</H><PlayerPick onPick={setT} label="Official, employee or contractor" />{t && <p className="mt-1 text-xs font-bold">{t.name}</p>}
      <select className={sel + " mt-2"} value={kind} onChange={e => setKind(e.target.value)}>{["misuse_of_funds", "contract_manipulation", "unauthorised_appointment", "fraudulent_procurement", "bribery", "fund_diversion"].map(k => <option key={k} value={k}>{k.replaceAll("_", " ")}</option>)}</select>
      <Inp className="mt-2" placeholder="Allegation summary (15+ characters)" value={sum} onChange={e => setSum(e.target.value)} />
      <Btn className="mt-2 w-full" disabled={busy || !t || sum.length < 15} onClick={() => void run("gov_investigation_open", { _subject: t.id, _kind: kind, _summary: sum }, "Investigation opened; subject notified").then(r => r && setSum(""))}>Open (not a finding of guilt)</Btn></Card>
    {(inv ?? []).map((i: any) => <Card key={i.id}><div className="flex justify-between"><b className="text-xs">{i.ref} · {i.subject}</b><span className="rounded bg-black/10 px-1.5 text-[9px] font-black uppercase">{i.status}</span></div>
      <p className="text-[11px] text-black/60">{i.kind.replaceAll("_", " ")} — {i.summary}</p>
      {(i.evidence ?? []).map((e: any, k: number) => <p key={k} className="text-[10px] text-black/50">{e.kind}: {e.text} ({e.by})</p>)}
      {i.status === "open" && (i.i_am_subject ? <div className="mt-2 flex gap-2"><Inp placeholder="Your statement" value={rsp} onChange={e => setRsp(e.target.value)} /><Btn disabled={busy || rsp.length < 5} onClick={() => void run("gov_investigation_respond", { _id: i.id, _text: rsp }, "Statement filed").then(r => r && setRsp(""))}>Respond</Btn></div> :
        <div className="mt-2 space-y-2"><div className="flex gap-2"><Inp placeholder="Evidence (10+ characters)" value={ev} onChange={e => setEv(e.target.value)} /><Btn disabled={busy || ev.length < 10} onClick={() => void run("gov_investigation_evidence", { _id: i.id, _text: ev }, "Evidence logged").then(r => r && setEv(""))}>Add</Btn></div>
          <div className="flex gap-2"><Btn tone="blue" disabled={busy} onClick={() => void run("gov_investigation_refer", { _id: i.id }, "Referred to the High Court")}>Refer to court</Btn><Btn tone="gray" disabled={busy} onClick={() => void run("gov_investigation_close", { _id: i.id, _note: "Insufficient evidence" }, "Closed")}>Close</Btn></div></div>)}</Card>)}
    <H>Ministry performance</H>{(perf ?? []).map((p: any) => <Card key={p.ministry}><div className="flex justify-between"><b className="text-xs">{p.name}</b><span className="text-[10px] text-black/50">rating {p.rating ?? "—"}</span></div>
      <p className="text-[10px] text-black/60">Projects {p.completed}/{p.approved} done · {p.delayed} delayed · petitions {p.petitions_resolved} resolved / {p.petitions_open} open · staff {p.employees} · shifts 7d {p.attendance_7d}</p></Card>)}
    <Card><H>Evaluate a ministry (Governor)</H><select className={sel} value={em} onChange={e => setEm(e.target.value)}><option value="">Ministry…</option>{(d.ministries ?? []).map((m: any) => <option key={m.code} value={m.code}>{m.name}</option>)}</select>
      <div className="mt-2 flex gap-2"><Inp inputMode="numeric" value={sc} onChange={e => setSc(e.target.value.replace(/\D/g, ""))} /><Btn disabled={busy || !em} onClick={() => void run("gov_evaluate", { _ministry: em, _score: Number(sc), _note: "" }, "Evaluation recorded")}>Score 1–10</Btn></div></Card>
    {(ledger ?? []).length > 0 && <><H>Treasury ledger</H>{(ledger ?? []).map((l: any) => <div key={l.id} className="flex justify-between rounded-xl bg-white px-3 py-1.5 text-[11px]"><span>{when(l.at)} · {l.src}{l.note ? " · " + l.note : ""}</span><b className={l.delta < 0 ? "text-red-600" : "text-emerald-700"}>{l.delta < 0 ? "−" : "+"}{naira(Math.abs(l.delta))}</b></div>)}</>}
    {(audit ?? []).length > 0 && <><H>Audit trail</H>{(audit ?? []).map((a: any) => <div key={a.id} className="rounded-xl bg-white px-3 py-1.5 text-[10px]"><b>{a.action}</b> · {a.actor ?? "system"} · {when(a.at)}{a.ref ? " · " + a.ref : ""}</div>)}</>}</>;
}
