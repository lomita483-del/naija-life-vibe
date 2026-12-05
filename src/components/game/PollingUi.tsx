import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import * as P from "@/lib/polling";

const money = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
const TABS = [["status", "Status"], ["register", "Register"], ["vote", "Vote"], ["info", "Info"], ["campaign", "Parties"], ["observer", "Observer"], ["jobs", "Jobs"], ["results", "Results"], ["admin", "Officials"]] as const;
type Tab = (typeof TABS)[number][0];
const card = "rounded-2xl border border-white/10 bg-white/[.06] p-3";
const btn = "rounded-xl px-3 py-2 text-xs font-black disabled:opacity-40 ";
const gold = btn + "bg-[#d4a93c] text-[#1c1a10]", green = btn + "bg-emerald-500 text-[#06231a]", ghost = btn + "bg-white/10 text-white", red = btn + "bg-red-500/80 text-white", purple = btn + "bg-purple-500/80 text-white";
const STAGE: Record<string, [string, string]> = { registration: ["Candidate sign-up", "bg-amber-400 text-black"], voting: ["Voting open", "bg-emerald-400 text-black"], closed: ["Closed", "bg-white/20 text-white"] };
const KINDS: [string, string][] = [["observation", "Observation"], ["irregularity", "Irregularity"], ["intimidation", "Intimidation"], ["disruption", "Disruption"], ["duplicate_voting", "Duplicate voting"], ["disturbance", "Disturbance"]];
const left = (iso?: string) => { if (!iso) return "—"; const s = Math.max(0, Math.floor((new Date(iso).getTime() - Date.now()) / 1000)); const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`; };

/** Polling unit screens: status board, registration + verification, ballot, info, parties, observer reports, election jobs, results and officials. All actions are server RPCs. */
export function PollingPanel({ tab: start, onClose }: { tab: string; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>((TABS.some(t => t[0] === start) ? start : start === "verify" || start === "report" ? (start === "verify" ? "register" : "observer") : "status") as Tab);
  const [d, setD] = useState<P.EcOverview | null>(null), [el, setEl] = useState<any>(null), [pu, setPu] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { const [a, b] = await Promise.all([P.ecOverview(), P.electionList()]); setD(a); setEl(b); setErr(null); } catch (e) { setErr(e instanceof Error ? e.message : "Could not load the polling unit."); }
  }, []);
  useEffect(() => { void load(); const t = window.setInterval(() => void load(), 8000); return () => window.clearInterval(t); }, [load]);
  useEffect(() => { void P.electionSchedule().then(setPu).catch(() => undefined); }, []);
  const act = async (fn: () => Promise<unknown>, ok?: string) => {
    if (busy) return; setBusy(true);
    try { const r = await fn() as { message?: string } | undefined; toast.success(ok ?? r?.message ?? "Done"); await load(); } catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong."); } finally { setBusy(false); }
  };
  const tabs = TABS.filter(([k]) => k !== "admin" || d?.official || d?.admin || (d?.career?.role === "ec_security"));
  const ctx = { d, el, pu, act, busy };
  return (<div className="absolute inset-0 z-[90] flex items-end justify-center bg-black/65 p-2 sm:items-center" onClick={onClose}>
    <div className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0d1a14]/95 text-white shadow-2xl backdrop-blur" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between bg-gradient-to-r from-[#10402a] via-[#1f6b3f] to-[#4a2a74] px-4 py-3">
        <div><div className="text-[10px] tracking-widest text-[#f0d37a]">🗳️ OASIS CITY ELECTORAL COMMISSION</div><b className="text-sm">Polling Unit 009 · Ward I{d?.voter ? ` · Card ${d.voter.voter_no}` : ""}</b></div>
        <button onClick={onClose} aria-label="Close"><X size={18} /></button>
      </div>
      <div className="flex gap-1 overflow-x-auto bg-black/40 px-2 py-2">{tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={"shrink-0 rounded-full px-3 py-1.5 text-[11px] font-black " + (tab === k ? "bg-[#d4a93c] text-[#1c1a10]" : "bg-white/10 text-white/80")}>{l}</button>)}</div>
      <div className="space-y-3 overflow-y-auto p-3 pb-6">
        {err && <p className="rounded-xl bg-red-500/20 p-3 text-xs font-bold text-red-200">{err}</p>}
        {!d && !err && <p className="p-6 text-center text-xs text-white/60">Loading…</p>}
        {d && tab === "status" && <Status {...ctx} />}
        {d && tab === "register" && <Register {...ctx} />}
        {d && tab === "vote" && <Vote {...ctx} />}
        {d && tab === "info" && <Info {...ctx} />}
        {d && tab === "campaign" && <Parties {...ctx} />}
        {d && tab === "observer" && <Observer {...ctx} />}
        {d && tab === "jobs" && <Jobs {...ctx} />}
        {tab === "results" && <Results />}
        {d && tab === "admin" && <Officials {...ctx} />}
      </div>
    </div></div>);
}
type Ctx = { d: P.EcOverview | null; el: any; pu: any; act: (fn: () => Promise<unknown>, ok?: string) => Promise<void>; busy: boolean };

function Status({ d, el }: Ctx) {
  const list: any[] = el?.elections ?? [];
  return <>
    <div className={card + " grid grid-cols-3 gap-2 text-center"}>{[["Voters", d!.stats.voters], ["This unit", d!.stats.unit_voters], ["Ballots cast", d!.stats.ballots]].map(([l, v]) => <div key={String(l)}><b className="text-lg text-[#f0d37a]">{v}</b><p className="text-[10px] text-white/60">{l}</p></div>)}</div>
    <p className="text-[11px] font-black uppercase tracking-wide text-white/60">Live election status</p>
    {list.length === 0 && <p className={card + " text-xs text-white/60"}>No election is running. The commission announces the next one on the Info tab.</p>}
    {list.map(x => { const st = STAGE[x.status] ?? [x.status, "bg-white/20"]; return <div key={x.id} className={card}>
      <div className="flex items-center justify-between"><b className="text-sm">{x.title}</b><span className={"rounded-full px-2 py-0.5 text-[10px] font-black uppercase " + st[1]}>{st[0]}</span></div>
      <p className="mt-1 text-[11px] text-white/60">{x.status === "registration" ? `Sign-up closes in ${left(x.reg_ends)}` : x.status === "voting" ? `Voting closes in ${left(x.vote_ends)}` : "Voting has ended."} · {(x.candidates ?? []).length} candidates</p></div>; })}
    {!d!.voter && <p className="rounded-xl bg-amber-400/15 p-3 text-xs font-bold text-amber-200">You are not registered. Use the Register tab at the registration desk.</p>}
  </>;
}

function Register({ d, act, busy }: Ctx) {
  const at = d!.here === "michael-polling-unit";
  return <>
    {d!.voter ? <div className={card + " border-emerald-400/40"}><b className="text-sm text-emerald-300">✅ Verified voter</b>
      <div className="mt-2 rounded-xl bg-gradient-to-br from-[#1f6b3f] to-[#4a2a74] p-3 text-xs"><p className="text-[10px] tracking-widest text-[#f0d37a]">VIRTUAL VOTER CARD</p><b className="text-lg tracking-widest">{d!.voter.voter_no}</b><p className="mt-1">{d!.voter.unit} · {d!.voter.ward}</p><p className="text-white/70">Registered {new Date(d!.voter.registered_at).toLocaleDateString("en-NG")}</p></div>
      <p className="mt-2 text-[11px] text-white/60">One card per player. You vote at your own polling unit; duplicate registration is refused by the server.</p></div>
    : <div className={card}><b className="text-sm">Register as a voter</b><p className="mt-1 text-[11px] text-white/60">Registration is free and happens once, at this polling unit. You receive a unique voter card number.</p>
      <button className={green + " mt-3 w-full"} disabled={busy || !at} onClick={() => void act(P.voterRegister, "Registered! Your voter card is ready.")}>{at ? "Register here" : "Go to the polling unit to register"}</button></div>}
  <div className={card}><b className="text-xs">Verification checklist</b>
    <p className="mt-1 text-[11px]">{d!.voter ? "✅" : "⬜"} Voter card issued</p><p className="text-[11px]">{d!.voter?.slug === "michael-polling-unit" ? "✅" : "⬜"} Assigned to this polling unit</p></div></>;
}

function Vote({ d, el, act, busy }: Ctx) {
  const list: any[] = (el?.elections ?? []).filter((x: any) => x.status === "voting");
  const at = d!.here === "michael-polling-unit" || d!.voter?.slug === d!.here;
  return <>
    <p className="text-[11px] text-white/60">🔒 Your ballot is secret. One vote per election; the server records it and you cannot change it.</p>
    {!d!.voter && <p className="rounded-xl bg-amber-400/15 p-3 text-xs font-bold text-amber-200">Register as a voter first.</p>}
    {list.length === 0 && <p className={card + " text-xs text-white/60"}>No election is open for voting right now.</p>}
    {list.map(x => <div key={x.id} className={card}>
      <div className="flex justify-between"><b className="text-sm">{x.title}</b><span className="text-[10px] text-white/60">closes in {left(x.vote_ends)}</span></div>
      {x.voted ? <p className="mt-2 rounded-xl bg-emerald-400/15 p-2 text-xs font-bold text-emerald-200">✅ Your vote has been cast. Thank you.</p> :
        <div className="mt-2 space-y-1">{(x.candidates ?? []).map((c: any) => <div key={c.id} className="flex items-center justify-between rounded-xl bg-white/5 px-2 py-2 text-xs">
          <span><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: c.color ?? "#999" }} /><b>{c.name}</b> {c.party && <span className="text-white/50">({c.party})</span>}</span>
          <button className={gold} disabled={busy || !d!.voter || !at} onClick={() => void act(() => P.electionVote(x.id, c.id), "Vote cast. It is confidential.")}>Vote</button></div>)}
          {(x.candidates ?? []).length === 0 && <p className="text-[11px] text-white/50">No candidates stood in this election.</p>}</div>}
    </div>)}
  </>;
}

function Info({ el, pu }: Ctx) {
  const when = (s: string) => new Date(s).toLocaleString("en-NG", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return <>
    <div className={card}><b className="text-sm">How to vote</b><ol className="mt-1 list-decimal space-y-1 pl-4 text-[11px] text-white/80"><li>Register once at the registration desk.</li><li>Check your status at verification.</li><li>When voting is open, go to a booth and choose your candidate.</li><li>Results appear on the board after the election closes.</li></ol></div>
    {pu && <div className={card}><b className="text-sm">Election calendar</b><p className="mt-1 text-[11px] text-white/70">Sign-up lasts {pu.reg_days} days, voting {pu.vote_days} days, terms {pu.term_days} days.</p>
      <div className="mt-2 space-y-1">{(pu.offices ?? []).map((o: any) => <div key={o.office} className="rounded-xl bg-white/5 px-2 py-1.5 text-[11px]"><b>{o.title}</b> · {o.election ? (o.election.status === "registration" ? "sign-up until " + when(o.election.reg_ends) : "voting until " + when(o.election.vote_ends)) : o.next_open ? "next opens " + when(o.next_open) : "—"}</div>)}</div></div>}
    <div className={card}><b className="text-sm">Candidates on the ballot</b>{(el?.elections ?? []).filter((x: any) => x.status !== "closed").map((x: any) => <div key={x.id} className="mt-2"><p className="text-[11px] font-black text-[#f0d37a]">{x.title}</p>{(x.candidates ?? []).map((c: any) => <p key={c.id} className="text-[11px]">• {c.name} {c.party && <span className="text-white/50">({c.party})</span>}</p>)}</div>)}</div>
  </>;
}

function Parties({ d, el, act, busy }: Ctx) {
  const reg = (el?.elections ?? []).filter((x: any) => x.status === "registration");
  return <>
    {d!.party && <div className={card + " border-purple-400/40"}><b className="text-sm">Your party: {d!.party.name} ({d!.party.acronym})</b><p className="text-[11px] capitalize text-white/60">Role: {d!.party.role}</p></div>}
    {reg.length > 0 && <div className={card}><b className="text-sm">Campaign: stand for office</b>{reg.map((x: any) => <div key={x.id} className="mt-2 rounded-xl bg-white/5 p-2"><p className="text-xs font-black">{x.title}</p>
      {x.i_am_candidate ? <p className="text-[11px] text-emerald-300">You are a candidate.</p> : <div className="mt-1 flex gap-2"><button className={green} disabled={busy || !d!.voter || !d!.party} onClick={() => void act(() => P.candidateRegister(x.id, true), "You are a candidate")}>Run with my party</button><button className={ghost} disabled={busy || !d!.voter} onClick={() => void act(() => P.candidateRegister(x.id, false), "You are a candidate")}>Independent</button></div>}</div>)}
      <p className="mt-2 text-[10px] text-white/50">Candidate fees apply. Campaign rewards never depend on who you vote for.</p></div>}
    <p className="text-[11px] font-black uppercase tracking-wide text-white/60">Political parties</p>
    {d!.parties.map(x => <div key={x.id} className={card + " flex items-center justify-between"}><div className="min-w-0"><b className="text-sm"><i className="mr-1.5 inline-block h-3 w-3 rounded-full align-middle" style={{ background: x.color }} />{x.name} ({x.acronym})</b><p className="text-[11px] italic text-white/50">“{x.slogan}”</p><p className="text-[10px] text-white/45">{x.members} members</p></div>
      {!d!.party && <button className={purple} disabled={busy} onClick={() => void act(() => P.partyJoin(x.id), "Joined " + x.acronym)}>Join</button>}</div>)}
  </>;
}

function Observer({ d, act, busy }: Ctx) {
  const [kind, setKind] = useState("observation"), [body, setBody] = useState("");
  const at = d!.here === "michael-polling-unit";
  return <>
    <div className={card}><b className="text-sm">Observer programme</b><p className="mt-1 text-[11px] text-white/70">Watch the process and report problems. When an election official verifies your report you earn {money(2500)} and observer XP. Rewards never depend on any candidate or party. Reports have a short cooldown, and false reports are dismissed.</p>
      {!d!.career && <button className={gold + " mt-2"} disabled={busy} onClick={() => void act(() => P.ecApply("ec_observer"), "Accredited as an observer trainee")}>Apply as an observer</button>}</div>
    <div className={card}><b className="text-xs">File a report</b>
      <select className="mt-2 w-full rounded-xl bg-white/10 p-2 text-xs" value={kind} onChange={e => setKind(e.target.value)}>{KINDS.map(([k, l]) => <option key={k} value={k} className="text-black">{l}</option>)}</select>
      <textarea className="mt-2 h-20 w-full rounded-xl bg-white/10 p-2 text-xs" maxLength={600} placeholder="What did you see? (5 to 600 characters)" value={body} onChange={e => setBody(e.target.value)} />
      <button className={green + " mt-2 w-full"} disabled={busy || !at || body.trim().length < 5} onClick={() => void act(async () => { const r = await P.ecReport(kind, body.trim()); setBody(""); return r; })}>{at ? "Submit report" : "Be at the polling unit to report"}</button></div>
    {d!.my_reports.length > 0 && <><p className="text-[11px] font-black uppercase tracking-wide text-white/60">My reports</p>{d!.my_reports.map(r => <div key={r.id} className={card + " text-[11px]"}><b className="capitalize">{r.kind.replace("_", " ")}</b> · <span className={r.status === "verified" ? "text-emerald-300" : r.status === "dismissed" ? "text-red-300" : "text-amber-200"}>{r.status}</span>{r.reward > 0 && <span className="text-[#f0d37a]"> · +{money(r.reward)}</span>}<p className="mt-1 text-white/70">{r.body}</p></div>)}</>}
  </>;
}

function Jobs({ d, act, busy }: Ctx) {
  const c = d!.career;
  return <>
    {c ? <div className={card}><div className="flex justify-between"><div><b className="text-sm">{c.title}</b><p className="text-[11px] text-white/60">{money(c.salary)} base · {c.points} XP{c.next_points ? ` / ${c.next_points} for promotion` : " · top rank"}</p></div>
      {d!.on_shift ? <button className={red} disabled={busy} onClick={() => void act(P.ecShiftEnd)}>End shift</button> : <button className={green} disabled={busy} onClick={() => void act(P.ecShiftStart)}>Start shift</button>}</div>
      <p className="mt-1 text-[10px] text-white/45">Shifts pay by the minute (max 60) and must be at the polling unit.</p></div>
    : <p className={card + " text-xs text-white/70"}>You are not election staff. Pick a job below to apply.</p>}
    {c && d!.missions.map(m => <div key={m.code} className={card + " flex items-center justify-between"}><div><b className="text-xs">{m.title}</b><p className="text-[11px] text-white/60">{m.descr}</p><p className="text-[10px] text-[#f0d37a]">{money(m.reward)} · {m.xp} XP · after {m.min_minutes} min</p></div>
      <button className={gold} disabled={busy || !d!.on_shift || m.done} onClick={() => void act(() => P.ecMission(m.code))}>{m.done ? "Done" : "Claim"}</button></div>)}
    {!c && d!.careers.map(r => <div key={r.role} className={card + " flex items-center justify-between"}><div><b className="text-sm">{r.title}</b><p className="text-[11px] text-white/60">Starting {money(r.salary)}</p></div><button className={gold} disabled={busy} onClick={() => void act(() => P.ecApply(r.role), "Hired as " + r.title)}>Apply</button></div>)}
  </>;
}

function Results() {
  const [r, setR] = useState<P.EcResult[] | null>(null), [err, setErr] = useState<string | null>(null);
  useEffect(() => { let on = true; const go = () => P.ecResults().then(x => on && setR(x)).catch(e => on && setErr(e instanceof Error ? e.message : "Could not load results.")); void go(); const t = window.setInterval(go, 10000); return () => { on = false; window.clearInterval(t); }; }, []);
  if (err) return <p className="rounded-xl bg-red-500/20 p-3 text-xs text-red-200">{err}</p>;
  if (!r) return <p className="p-6 text-center text-xs text-white/60">Loading…</p>;
  return <>{r.length === 0 && <p className={card + " text-xs text-white/60"}>No election has closed yet. Results are published only after voting ends.</p>}
    {r.map(x => <div key={x.id} className={card}><div className="flex justify-between"><b className="text-sm">{x.title}</b><span className="text-[10px] text-white/50">{new Date(x.closed_at).toLocaleDateString("en-NG")}</span></div>
      {x.result && <p className="text-xs font-bold text-[#f0d37a]">🏆 {x.result}</p>}
      <div className="mt-2 space-y-1">{x.candidates.map((c, i) => { const pct = x.total ? Math.round(c.votes / x.total * 100) : 0; return <div key={i} className="text-[11px]"><div className="flex justify-between"><span>{c.name} {c.party && <span className="text-white/50">({c.party})</span>}</span><b>{c.votes} · {pct}%</b></div><div className="h-1.5 rounded-full bg-white/10"><div className="h-1.5 rounded-full bg-emerald-400" style={{ width: pct + "%" }} /></div></div>; })}</div>
      <p className="mt-1 text-[10px] text-white/45">{x.total} votes counted from recorded ballots.</p></div>)}</>;
}

function Officials({ d, pu, act, busy }: Ctx) {
  const [rows, setRows] = useState<P.EcReport[] | null>(null);
  const load = useCallback(() => P.ecReportsList().then(setRows).catch(() => setRows([])), []);
  useEffect(() => { void load(); }, [load]);
  const can = d!.official || d!.admin;
  return <>
    {can && <div className={card}><b className="text-sm">Open an election</b><p className="text-[11px] text-white/60">Opens a 5 minute candidate sign-up, then 10 minutes of voting.</p>
      <div className="mt-2 flex flex-wrap gap-2">{(pu?.offices ?? [{ office: "president", title: "President" }, { office: "mayor", title: "Mayor" }, { office: "senator", title: "Senator" }]).map((o: any) => <button key={o.office} className={purple} disabled={busy} onClick={() => void act(() => P.electionOpen(o.office), "Election opened: " + o.title)}>{o.title}</button>)}</div></div>}
    <p className="text-[11px] font-black uppercase tracking-wide text-white/60">Incident &amp; observer reports</p>
    {rows && rows.length === 0 && <p className={card + " text-xs text-white/60"}>No reports.</p>}
    {(rows ?? []).map(r => <div key={r.id} className={card + " text-[11px]"}><b className="capitalize">{r.kind.replace("_", " ")}</b> · {r.status} · <span className="text-white/50">{r.who}</span><p className="mt-1 text-white/80">{r.body}</p>
      {r.status === "open" && can && <div className="mt-2 flex gap-2"><button className={green} disabled={busy} onClick={() => void act(async () => { const x = await P.ecReportResolve(r.id, true); await load(); return x; })}>Verify</button><button className={ghost} disabled={busy} onClick={() => void act(async () => { const x = await P.ecReportResolve(r.id, false); await load(); return x; })}>Dismiss</button></div>}</div>)}
  </>;
}
