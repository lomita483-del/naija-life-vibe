import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Scale, X } from "lucide-react";
import { naira } from "@/lib/civic";
import { COURT_CATEGORIES, COURT_ROOMS, courtAddWitness, courtAppealDecide, courtAppealFile, courtAiJudge, courtDocket, courtEvidence, courtFile, courtJudgment, courtProceed, courtRequestHearing, courtSchedule, courtTake, courtWarrantIssue, courtWarrantServe, courtWarrants, type CourtAccess, type CourtCase, type CourtWarrant } from "@/lib/court";
import type { CourtTab } from "@/components/game/courtInteriors";

const box = "w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-white/40";
const btn = "rounded-xl bg-amber-300 px-3 py-2 text-xs font-black text-[#1d2a24] disabled:opacity-40";
const ghost = "rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white disabled:opacity-40";
const STATE: Record<string, string> = { filed: "Filed", hearing_requested: "Hearing requested", scheduled: "Scheduled", in_session: "In session", adjourned: "Adjourned", closed_hearing: "Awaiting judgment", judged: "Judged" };
type View = "docket" | "file" | "warrants" | "info";
const viewOf = (t: CourtTab): View => t === "file" ? "file" : t === "warrants" ? "warrants" : t === "info" || t === "staff" ? "info" : "docket";

export function CourtPanel({ tab, onClose, onChanged }: { tab: CourtTab; onClose: () => void; onChanged?: () => void }) {
  const [view, setView] = useState<View>(viewOf(tab));
  const [acc, setAcc] = useState<CourtAccess | null>(null), [cases, setCases] = useState<CourtCase[]>([]), [warrants, setWarrants] = useState<CourtWarrant[]>([]);
  const [busy, setBusy] = useState(false), [open, setOpen] = useState<string | null>(null);
  const [fd, setFd] = useState({ defendant: "", category: "civil", title: "", description: "" }), [wname, setWname] = useState(""), [wreason, setWreason] = useState("");
  const load = useCallback(async () => {
    try { const d = await courtDocket(); setAcc(d.access); setCases(d.cases ?? []); } catch (e) { toast.error((e as Error).message); }
  }, []);
  useEffect(() => { void load(); const t = window.setInterval(() => void load(), 3000); return () => window.clearInterval(t); }, [load]);
  useEffect(() => { if (view === "warrants") void courtWarrants().then(setWarrants).catch(e => { setWarrants([]); toast.error((e as Error).message); }); }, [view]);
  const run = async (fn: () => Promise<unknown>, ok: string) => { setBusy(true); try { await fn(); toast.success(ok); await load(); onChanged?.(); return true; } catch (e) { toast.error((e as Error).message); return false; } finally { setBusy(false); } };

  const tabs: { id: View; label: string }[] = [{ id: "docket", label: "Docket" }, { id: "file", label: "File a case" }, ...(acc && (acc.judge || acc.staff || acc.police || acc.prosecutor) ? [{ id: "warrants" as View, label: "Warrants" }] : []), { id: "info", label: "About" }];
  return createPortal(<div className="court-action-backdrop fixed inset-0 z-[200] flex items-end justify-center bg-black/60 sm:items-center" onClick={onClose}>
    <div className="court-action-panel flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-amber-300/30 bg-[#14201b] text-white shadow-2xl sm:rounded-3xl" onClick={e => e.stopPropagation()}>
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3"><Scale className="h-5 w-5 text-amber-300" /><div className="flex-1"><div className="text-sm font-black">High Court of Justice</div><div className="text-[10px] text-white/60">{acc ? `You: ${acc.label}` : "Loading…"}</div></div><button onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button></div>
      <div className="flex gap-1 overflow-x-auto px-3 py-2">{tabs.map(t => <button key={t.id} onClick={() => setView(t.id)} className={"whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold " + (view === t.id ? "bg-amber-300 text-[#1d2a24]" : "bg-white/10")}>{t.label}</button>)}</div>
      <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-4">
        {view === "info" && <div className="space-y-2 text-xs text-white/80">
          <p>The High Court hears criminal, civil, property, contract, traffic, fraud, assault, theft and government matters. Anyone may file a complaint at the Case Filing Office; the Registrar schedules the hearing; a judge presides; prosecutors, defence lawyers or public defenders appear; witnesses testify; the judge delivers judgment, and fines and jail terms flow through the police and treasury systems.</p>
          <p>Restricted areas (chambers, administration, security, lawyers' areas) are locked to those without the right role. Appointments are made by the Chief Judge from the Chambers.</p>
          {acc && <p className="rounded-xl bg-white/10 p-2">Your access: {acc.label}. Zones: {["public", ...acc.zones].join(", ")}.</p>}
        </div>}
        {view === "file" && <div className="space-y-2">
          <div className="text-xs text-white/70">Filing fee ₦5,000. Name the person you are complaining about exactly as their username or display name.</div>
          <input className={box} placeholder="Defendant name" value={fd.defendant} onChange={e => setFd({ ...fd, defendant: e.target.value })} />
          <select className={box} value={fd.category} onChange={e => setFd({ ...fd, category: e.target.value })}>{COURT_CATEGORIES.map(c => <option key={c} value={c} className="text-black">{c}</option>)}</select>
          <input className={box} placeholder="Case title" value={fd.title} onChange={e => setFd({ ...fd, title: e.target.value })} />
          <textarea className={box} rows={4} placeholder="What happened?" value={fd.description} onChange={e => setFd({ ...fd, description: e.target.value })} />
          <button disabled={busy || !fd.defendant.trim() || fd.title.trim().length < 3} className={btn} onClick={async () => { if (await run(() => courtFile(fd.defendant.trim(), fd.category, fd.title.trim(), fd.description.trim()), "Case filed")) { setFd({ defendant: "", category: "civil", title: "", description: "" }); setView("docket"); } }}>File case</button>
          {acc && (acc.police || acc.prosecutor || acc.judge) && <p className="text-[10px] text-white/50">Police and prosecutors file arrest reports from the Prosecutor's Office via the docket.</p>}
        </div>}
        {view === "warrants" && <div className="space-y-2">
          {(acc?.judge) && <div className="space-y-2 rounded-xl bg-white/5 p-2"><div className="text-xs font-black">Issue a warrant</div><input className={box} placeholder="Name" value={wname} onChange={e => setWname(e.target.value)} /><input className={box} placeholder="Reason" value={wreason} onChange={e => setWreason(e.target.value)} />
            <button disabled={busy || !wname.trim() || wreason.trim().length < 3} className={btn} onClick={async () => { if (await run(() => courtWarrantIssue(wname.trim(), wreason.trim()), "Warrant issued")) { setWname(""); setWreason(""); void courtWarrants().then(setWarrants).catch(() => {}); } }}>Issue warrant</button></div>}
          {warrants.length === 0 && <div className="text-xs text-white/60">No warrants on record.</div>}
          {warrants.map(w => <div key={w.id} className="rounded-xl bg-white/10 p-2 text-xs"><div className="font-black">{w.target} <span className="font-normal text-white/60">· {w.status}</span></div><div className="text-white/70">{w.reason} — by {w.issued_by}</div>
            {w.status === "active" && <button disabled={busy} className={btn + " mt-1"} onClick={() => void run(async () => { await courtWarrantServe(w.id); setWarrants(await courtWarrants()); }, "Warrant served")}>Serve warrant</button>}</div>)}
        </div>}
        {view === "docket" && <>
          {cases.length === 0 && <div className="py-6 text-center text-xs text-white/60">No cases on the docket.</div>}
          {cases.map(c => <CaseCard key={c.id} c={c} acc={acc} open={open === c.id} toggle={() => setOpen(open === c.id ? null : c.id)} busy={busy} run={run} />)}
        </>}
      </div>
    </div></div>, document.body);
}

function CaseCard({ c, acc, open, toggle, busy, run }: { c: CourtCase; acc: CourtAccess | null; open: boolean; toggle: () => void; busy: boolean; run: (fn: () => Promise<unknown>, ok: string) => Promise<boolean> }) {
  const [text, setText] = useState(""), [mins, setMins] = useState(10), [room, setRoom] = useState<string>(COURT_ROOMS[0]), [wit, setWit] = useState(""), [ev, setEv] = useState("");
  const [verdict, setVerdict] = useState(""), [fine, setFine] = useState(0), [jail, setJail] = useState(0), [dmg, setDmg] = useState(0);
  const crim = c.kind !== "civil" && ["criminal", "traffic", "fraud", "assault", "theft"].includes(c.category) || c.kind === "arrest";
  const verdicts = crim ? ["convict", "dismiss"] : ["plaintiff", "defendant"];
  const mine = c.my_role, a = acc, st = c.court_state;
  const canSchedule = !!a && (a.registrar || a.judge || a.chief) && ["filed", "hearing_requested", "adjourned"].includes(st);
  const sitting = st === "in_session";
  const speak = (act: string, label: string) => <button key={act} disabled={busy || (!["adjourn", "close", "open", "call"].includes(act) && text.trim().length < 2)} className={ghost} onClick={() => void run(async () => { await courtProceed(c.id, act, text.trim()); setText(""); }, label)}>{label}</button>;
  return <div className="rounded-2xl border border-white/10 bg-white/5">
    <button onClick={toggle} className="flex w-full items-start gap-2 p-3 text-left"><div className="flex-1"><div className="text-[10px] font-bold text-amber-300">{c.case_no} · {c.category}</div><div className="text-sm font-black">{c.title}</div><div className="text-[11px] text-white/60">{c.defendant ?? "—"}{c.plaintiff ? ` v ${c.plaintiff}` : ""}</div></div><span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold">{STATE[st] ?? st}</span></button>
    {open && <div className="space-y-2 border-t border-white/10 p-3 text-xs">
      {c.description && <p className="text-white/80">{c.description}</p>}
      <div className="grid grid-cols-2 gap-1 text-[11px] text-white/70"><div>Judge: {c.judge ?? "—"}</div><div>Room: {c.court_room ?? "—"}</div><div>Prosecutor: {c.prosecutor ?? "—"}</div><div>Defence: {c.lawyer ?? "—"}</div><div>Hearing: {c.hearing_at ? new Date(c.hearing_at).toLocaleString() : "—"}</div><div>{mine ? "You: " + mine : ""}</div></div>
      {(c.witnesses?.length ?? 0) > 0 && <div className="text-white/70">Witnesses: {c.witnesses!.length}</div>}
      {(c.evidence?.length ?? 0) > 0 && <div className="text-white/70">Evidence: {c.evidence!.join(" · ")}</div>}
      {c.verdict && <div className="rounded-xl bg-amber-300/15 p-2"><b>Verdict: {c.verdict}</b>{c.fine ? ` · fine ${naira(c.fine)}` : ""}{c.jail_minutes ? ` · ${c.jail_minutes} min jail` : ""}<div className="text-white/80">{c.judgment}</div></div>}
      {(c.proceedings_recent?.length ?? 0) > 0 && <div className="max-h-32 space-y-1 overflow-y-auto rounded-xl bg-black/25 p-2">{c.proceedings_recent!.map((p, i) => <div key={i}><b className="text-amber-200">{p.who}</b> <span className="text-white/50">({p.act})</span> {p.text}</div>)}</div>}
      <div className="flex flex-wrap gap-1">
        {["filed"].includes(st) && mine && <button disabled={busy} className={ghost} onClick={() => void run(() => courtRequestHearing(c.id), "Hearing requested")}>Request hearing</button>}
        {a?.prosecutor && !c.prosecutor && st !== "judged" && <button disabled={busy} className={ghost} onClick={() => void run(() => courtTake(c.id, "prosecutor"), "You are prosecuting")}>Take as prosecutor</button>}
        {(a?.defender || a?.lawyer) && !c.lawyer && st !== "judged" && <button disabled={busy} className={ghost} onClick={() => void run(() => courtTake(c.id, "defender"), "You are defending")}>Take as defence</button>}
        {a?.judge && !c.judge && st !== "judged" && <button disabled={busy} className={ghost} onClick={() => void run(() => courtTake(c.id, "judge"), "You are presiding")}>Preside</button>}
      </div>
      {canSchedule && <div className="flex flex-wrap items-center gap-1"><select className={box + " !w-auto"} value={room} onChange={e => setRoom(e.target.value)}>{COURT_ROOMS.map(r => <option key={r} className="text-black">{r}</option>)}</select><input type="number" min={1} max={240} className={box + " !w-20"} value={mins} onChange={e => setMins(Number(e.target.value) || 10)} /><span className="text-white/60">min</span><button disabled={busy} className={btn} onClick={() => void run(() => courtSchedule(c.id, mins, room), "Hearing scheduled")}>Schedule</button></div>}
      {st !== "judged" && mine && <div className="flex gap-1"><input className={box} placeholder="Add evidence" value={ev} onChange={e => setEv(e.target.value)} /><button disabled={busy || ev.trim().length < 2} className={ghost} onClick={() => void run(async () => { await courtEvidence(c.id, ev.trim()); setEv(""); }, "Evidence added")}>Add</button></div>}
      {st !== "judged" && (mine || a?.judge || a?.registrar) && <div className="flex gap-1"><input className={box} placeholder="Add witness (player name)" value={wit} onChange={e => setWit(e.target.value)} /><button disabled={busy || wit.trim().length < 2} className={ghost} onClick={() => void run(async () => { await courtAddWitness(c.id, wit.trim()); setWit(""); }, "Witness listed")}>Add</button></div>}
      {st !== "judged" && (sitting || ["scheduled", "adjourned", "hearing_requested", "filed"].includes(st)) && <div className="space-y-1 rounded-xl bg-white/5 p-2">
        <input className={box} placeholder={sitting ? "Say something for the record" : "Statement (for the record once in session)"} value={text} onChange={e => setText(e.target.value)} />
        <div className="flex flex-wrap gap-1">
          {a?.judge && !sitting && st !== "closed_hearing" && speak("open", "Open court")}
          {a?.judge && sitting && <>{speak("call", "Call to order")}{speak("request_evidence", "Request evidence")}{speak("question", "Question")}{speak("adjourn", "Adjourn")}{speak("close", "Close hearing")}</>}
          {sitting && <>{speak("introduce", "Introduce")}{speak("represent", "Represent")}{speak("argue", "Argue")}{speak("object", "Object")}{speak("cross", "Cross-examine")}{speak("respond", "Respond")}{speak("testify", "Testify")}{speak("answer", "Answer")}</>}
        </div></div>}
      {st === "closed_hearing" && <div className="space-y-1 rounded-xl border border-violet-300/30 bg-violet-300/10 p-2"><div className="font-black text-violet-200">⚖️ AI Judge</div><p className="text-[11px] text-white/70">Automated court decision based on the case file, recorded evidence and response opportunity. Cases with no evidence cannot be convicted.</p><button disabled={busy} className="rounded-xl bg-violet-300 px-3 py-2 text-xs font-black text-[#21172f] disabled:opacity-40" onClick={() => void run(() => courtAiJudge(c.id), "AI Judge delivered judgment")}>Let AI Judge decide</button></div>}
      {a?.judge && (sitting || st === "closed_hearing") && <div className="space-y-1 rounded-xl bg-amber-300/10 p-2"><div className="font-black">Deliver judgment</div>
        <div className="flex flex-wrap gap-1">{verdicts.map(v => <button key={v} onClick={() => setVerdict(v)} className={(verdict === v ? btn : ghost)}>{v}</button>)}</div>
        <div className="flex gap-1"><input type="number" min={0} className={box} placeholder="Fine ₦" value={fine || ""} onChange={e => setFine(Math.max(0, Number(e.target.value) || 0))} />{crim ? <input type="number" min={0} className={box} placeholder="Jail min" value={jail || ""} onChange={e => setJail(Math.max(0, Number(e.target.value) || 0))} /> : <input type="number" min={0} className={box} placeholder="Damages ₦" value={dmg || ""} onChange={e => setDmg(Math.max(0, Number(e.target.value) || 0))} />}</div>
        <input className={box} placeholder="Reasons for judgment" value={text} onChange={e => setText(e.target.value)} />
        <button disabled={busy || !verdict || text.trim().length < 3} className={btn} onClick={() => void run(() => courtJudgment(c.id, verdict, fine, jail, dmg, text.trim()), "Judgment delivered")}>Deliver judgment</button></div>}
      {c.appeal_state && <div className="rounded-xl bg-sky-300/10 p-2">Appeal: <b>{c.appeal_state}</b>{c.appeal_reason ? " — " + c.appeal_reason : ""}</div>}
      {st === "judged" && c.status === "convicted" && !c.appeal_state && (mine === "Defendant" || mine === "Defence lawyer") && c.ruled_at && Date.now() - new Date(c.ruled_at).getTime() < 864e5 && <div className="space-y-1 rounded-xl bg-white/5 p-2"><div className="font-black">Appeal conviction (within 24h)</div>
        <input className={box} placeholder="Grounds of appeal" value={text} onChange={e => setText(e.target.value)} />
        <button disabled={busy || text.trim().length < 5} className={btn} onClick={() => void run(async () => { await courtAppealFile(c.id, text.trim()); setText(""); }, "Appeal filed")}>File appeal</button></div>}
      {c.appeal_state === "pending" && a?.judge && mine !== "Judge" && <div className="space-y-1 rounded-xl bg-amber-300/10 p-2"><div className="font-black">Decide appeal</div>
        <input className={box} placeholder="Reasons" value={text} onChange={e => setText(e.target.value)} />
        <div className="flex gap-1"><button disabled={busy} className={btn} onClick={() => void run(() => courtAppealDecide(c.id, true, text.trim()), "Conviction overturned")}>Overturn</button><button disabled={busy} className={ghost} onClick={() => void run(() => courtAppealDecide(c.id, false, text.trim()), "Appeal dismissed")}>Dismiss appeal</button></div></div>}
    </div>}
  </div>;
}
