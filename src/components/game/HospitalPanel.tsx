import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { HeartPulse, X } from "lucide-react";
import { naira } from "@/lib/civic";
import * as H from "@/lib/hospital";
import { playerEmergencyStatus, playerEmergencyAccept, playerEmergencyComplete } from "@/lib/playerEmergency";
import type { HospAction } from "@/components/game/hospitalInteriors";

/** OASIS CITY HEALTH: the hospital panel (walk-up desks) and the phone app share this component. */
const box = "w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-white/40";
const sel = box + " [&>option]:text-black";
const btn = "rounded-xl bg-amber-300 px-3 py-2 text-xs font-black text-[#1d2a24] disabled:opacity-40";
const ghost = "rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white disabled:opacity-40";
const card = "rounded-2xl border border-white/10 bg-white/5 p-3";
type View = "home" | "book" | "record" | "bills" | "er" | "jobs" | "work" | "wards" | "manage";
const POS: Record<string, string> = { receptionist: "Receptionist", triage_nurse: "Triage Nurse", nurse: "Staff Nurse", midwife: "Midwife", paramedic: "Paramedic", pharmacist: "Pharmacist", lab_scientist: "Laboratory Scientist", radiographer: "Radiographer", doctor: "Medical Doctor", consultant: "Consultant Physician", surgeon: "Surgeon", medical_director: "Medical Director" };
const WARD: Record<string, string> = { er: "Emergency bays", icu: "ICU", male: "Male ward", female: "Female ward", maternity: "Maternity", private: "Private rooms" };
const startView = (a: HospAction | undefined, staff: boolean): View => {
  switch (a) {
    case "billing": return "bills"; case "emergency": case "ambulance": return "er"; case "ward": return staff ? "wards" : "home";
    case "consult": case "lab": case "imaging": case "pharmacy": case "records": case "theatre": case "duties": return staff ? "work" : a === "pharmacy" || a === "lab" || a === "imaging" ? "record" : "home";
    default: return "home";
  }
};
const dt = (s: string) => new Date(s).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function HospitalPanel({ action, embedded, onClose, onChanged }: { action?: HospAction; embedded?: boolean; onClose?: () => void; onChanged?: () => void }) {
  const [acc, setAcc] = useState<H.HospAccess | null>(null);
  const [ov, setOv] = useState<H.HospOverview | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const load = useCallback(async () => {
    try { const [a, o] = await Promise.all([H.hospAccess(), H.hospOverview()]); setAcc(a); setOv(o); setErr(""); setView(v => v ?? startView(action, a.staff)); } catch (e) { setErr((e as Error).message); }
  }, [action]);
  useEffect(() => { void load(); const t = window.setInterval(() => void load(), 4000); return () => window.clearInterval(t); }, [load]);
  const run = async (fn: () => Promise<any>, ok?: string) => {
    setBusy(true);
    try { const r = await fn(); toast.success(r?.message || ok || "Done"); await load(); onChanged?.(); try { window.dispatchEvent(new CustomEvent("lagos-refresh-player")); } catch { /* ignore */ } return r; }
    catch (e) { toast.error((e as Error).message); return null; } finally { setBusy(false); }
  };
  const staff = !!acc?.staff;
  const tabs: [View, string][] = [["home", "Hospital"], ["book", "Appointments"], ["record", "My record"], ["bills", "Bills" + (acc && acc.owed > 0 ? " •" : "")], ["er", "Emergency"], ["jobs", "Jobs"],
    ...(staff ? [["work", "My desk"] as [View, string], ["wards", "Wards"] as [View, string]] : []), ...(acc?.admin ? [["manage", "Management"] as [View, string]] : [])];
  const body = <>
    <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
      <HeartPulse className="h-5 w-5 text-rose-300" />
      <div className="flex-1"><div className="text-sm font-black">OASIS CITY HEALTH</div><div className="text-[10px] text-white/60">{acc?.patient_no ? "Patient " + acc.patient_no : "Not registered"}{acc?.position ? " · " + (POS[acc.position] ?? acc.position) : ""}{acc && acc.owed > 0 ? " · owing " + naira(acc.owed) : ""}</div></div>
      {onClose && <button onClick={onClose} aria-label="Close" className="rounded-full bg-white/10 p-1.5"><X className="h-4 w-4" /></button>}
    </div>
    <div className="flex gap-1 overflow-x-auto px-3 py-2">{tabs.map(([id, l]) => <button key={id} onClick={() => setView(id)} className={"whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold " + (view === id ? "bg-amber-300 text-[#1d2a24]" : "bg-white/10 text-white")}>{l}</button>)}</div>
    <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-4">
      {err && <div className={card + " text-xs text-rose-200"}>{err}</div>}
      {!acc || !ov ? !err && <p className="py-6 text-center text-xs text-white/60">Loading…</p> : <>
        {view === "home" && <Home acc={acc} ov={ov} run={run} busy={busy} />}
        {view === "book" && <Book run={run} busy={busy} registered={!!acc.patient_no} />}
        {view === "record" && <Record />}
        {view === "bills" && <Bills run={run} busy={busy} />}
        {view === "er" && <Emergency ov={ov} run={run} busy={busy} acc={acc} />}
        {view === "jobs" && <Jobs run={run} busy={busy} />}
        {view === "work" && staff && <Work acc={acc} ov={ov} run={run} busy={busy} />}
        {view === "wards" && staff && <Wards acc={acc} ov={ov} run={run} busy={busy} />}
        {view === "manage" && acc.admin && <Manage run={run} busy={busy} />}
      </>}
    </div>
  </>;
  if (embedded) return <div className="flex max-h-[78vh] min-h-[22rem] flex-col overflow-hidden rounded-2xl bg-[#14201b] text-white">{body}</div>;
  return createPortal(<div className="court-action-backdrop fixed inset-0 z-[200] flex items-end justify-center bg-black/60 sm:items-center" onClick={onClose}>
    <div className="court-action-panel flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-rose-300/30 bg-[#14201b] text-white shadow-2xl sm:rounded-3xl" onClick={e => e.stopPropagation()}>{body}</div></div>, document.body);
}
type Run = (fn: () => Promise<any>, ok?: string) => Promise<any>;
const Row = ({ children }: { children: ReactNode }) => <div className="flex items-center justify-between gap-2 text-xs">{children}</div>;

function Home({ acc, ov, run, busy }: { acc: H.HospAccess; ov: H.HospOverview; run: Run; busy: boolean }) {
  const [blood, setBlood] = useState(""), [alg, setAlg] = useState(""), [ct, setCt] = useState(""), [dept, setDept] = useState("general"), [why, setWhy] = useState("");
  const q = ov.me.queue;
  return <>
    {!acc.patient_no ? <div className={card + " space-y-2"}><div className="text-sm font-black">Register as a patient</div>
      <p className="text-[11px] text-white/70">Registration gives you a patient number. You must be at the hospital reception.</p>
      <select className={sel} value={blood} onChange={e => setBlood(e.target.value)}><option value="">Blood group (optional)</option>{["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(b => <option key={b}>{b}</option>)}</select>
      <input className={box} placeholder="Allergies (optional)" value={alg} onChange={e => setAlg(e.target.value)} /><input className={box} placeholder="Emergency contact (optional)" value={ct} onChange={e => setCt(e.target.value)} />
      <button disabled={busy} className={btn} onClick={() => void run(() => H.hospRegister(blood, alg, ct))}>Register</button></div>
    : <div className={card + " space-y-2"}>
      <div className="text-sm font-black">Queue</div>
      {q ? <><div className="text-xs">Ticket <b>{q.ticket}</b> · {ov.departments.find(d => d.code === q.dept)?.name} · {q.status === "called" ? "A doctor is ready for you" : q.ahead + " ahead of you"}</div>
        <button disabled={busy} className={ghost} onClick={() => void run(H.hospQueueCancel)}>Leave queue</button></>
      : <><select className={sel} value={dept} onChange={e => setDept(e.target.value)}>{ov.departments.filter(d => d.queue).map(d => <option key={d.code} value={d.code}>{d.name} ({d.waiting} waiting)</option>)}</select>
        <input className={box} placeholder="What is the problem?" value={why} onChange={e => setWhy(e.target.value)} />
        <button disabled={busy} className={btn} onClick={() => void run(() => H.hospQueueJoin(dept, why))}>Get a queue ticket</button></>}
      {ov.me.admission && <div className="text-xs text-emerald-200">Admitted: {WARD[ov.me.admission.ward]} · bed {ov.me.admission.bed}</div>}
    </div>}
    <div className={card + " space-y-1"}><div className="text-sm font-black">Departments</div>{ov.departments.map(d => <Row key={d.code}><span>{d.name}</span><span className="text-white/60">{d.queue ? d.waiting + " waiting" : "walk-in"}</span></Row>)}</div>
    <div className={card + " space-y-1"}><div className="text-sm font-black">Beds</div>{ov.wards.map(w => <Row key={w.code}><span>{w.name}</span><span className="text-white/60">{w.free}/{w.beds} free · {naira(w.rate)}/day</span></Row>)}<div className="pt-1 text-[10px] text-white/50">{ov.staff_on_duty} staff on duty{ov.me.insured ? " · insured: 50% off" : ""}</div></div>
  </>;
}

function Book({ run, busy, registered }: { run: Run; busy: boolean; registered: boolean }) {
  const [dept, setDept] = useState("general"), [day, setDay] = useState(1), [hour, setHour] = useState(10), [taken, setTaken] = useState<string[]>([]), [rec, setRec] = useState<any>(null);
  const load = useCallback(() => { void H.hospApptTaken(dept).then(setTaken).catch(() => setTaken([])); void H.hospRecord().then(setRec).catch(() => {}); }, [dept]);
  useEffect(load, [load]);
  const slot = (() => { const d = new Date(); d.setDate(d.getDate() + day); d.setHours(hour, 0, 0, 0); return d; })();
  const isTaken = taken.some(t => Math.abs(new Date(t).getTime() - slot.getTime()) < 60000);
  if (!registered) return <div className={card + " text-xs"}>Register at the reception desk first to book appointments.</div>;
  return <>
    <div className={card + " space-y-2"}><div className="text-sm font-black">Book an appointment</div>
      <select className={sel} value={dept} onChange={e => setDept(e.target.value)}>{[["general", "General Consultation"], ["antenatal", "Antenatal & Maternity"], ["paediatrics", "Paediatrics"], ["surgery", "Surgery"]].map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select>
      <div className="grid grid-cols-2 gap-2"><select className={sel} value={day} onChange={e => setDay(+e.target.value)}>{Array.from({ length: 14 }, (_, i) => i).map(i => { const d = new Date(); d.setDate(d.getDate() + i); return <option key={i} value={i}>{d.toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" })}</option>; })}</select>
        <select className={sel} value={hour} onChange={e => setHour(+e.target.value)}>{Array.from({ length: 11 }, (_, i) => i + 8).map(h => <option key={h} value={h}>{h}:00</option>)}</select></div>
      <button disabled={busy || isTaken} className={btn} onClick={async () => { await run(() => H.hospBook(dept, slot.toISOString())); load(); }}>{isTaken ? "Slot taken" : "Book " + dt(slot.toISOString())}</button></div>
    <div className={card + " space-y-2"}><div className="text-sm font-black">Upcoming</div>{(rec?.appointments ?? []).length === 0 && <div className="text-xs text-white/60">No appointments.</div>}
      {(rec?.appointments ?? []).map((a: any) => <Row key={a.id}><span>{a.dept} · {dt(a.slot)}</span><button disabled={busy} className={ghost} onClick={async () => { await run(() => H.hospApptCancel(a.id)); load(); }}>Cancel</button></Row>)}</div>
  </>;
}

function Record() {
  const [r, setR] = useState<any>(null), [err, setErr] = useState("");
  useEffect(() => { const go = () => void H.hospRecord().then(x => { setR(x); setErr(""); }).catch(e => setErr((e as Error).message)); go(); const t = window.setInterval(go, 5000); return () => window.clearInterval(t); }, []);
  if (err) return <div className={card + " text-xs text-rose-200"}>{err}</div>;
  if (!r) return <p className="py-6 text-center text-xs text-white/60">Loading…</p>;
  if (!r.patient) return <div className={card + " text-xs"}>You are not registered yet. Register at the reception desk.</div>;
  return <>
    <div className={card + " space-y-1 text-xs"}><div className="text-sm font-black">{r.patient.patient_no}</div><div>Health {r.health}/100 · Blood {r.patient.blood ?? "—"} · Allergies {r.patient.allergies || "none"}</div></div>
    <Sec title="Visits" empty={!r.visits.length}>{r.visits.map((v: any) => <div key={v.id} className="rounded-xl bg-white/5 p-2 text-xs"><b>{v.diagnosis}</b> · {v.service} · Dr {v.doctor}<div className="text-white/70">{v.complaint}{v.findings ? " — " + v.findings : ""}</div>{v.notes && <div className="text-white/60">{v.notes}</div>}{v.referral && <div className="text-amber-200">Referral: {v.referral}</div>}<div className="text-[10px] text-white/50">{dt(v.at)} · health {v.hp_before} → {v.hp_after}</div></div>)}</Sec>
    <Sec title="Tests & results" empty={!r.tests.length}>{r.tests.map((t: any) => <Row key={t.id}><span>{t.test}</span><span className={t.status === "done" ? "text-emerald-200" : "text-white/60"}>{t.status === "done" ? t.result : t.paid ? "in progress" : "pay bill first"}</span></Row>)}</Sec>
    <Sec title="Prescriptions" empty={!r.prescriptions.length}>{r.prescriptions.map((p: any) => <Row key={p.id}><span>{p.drug} x{p.qty} {p.dosage}</span><span className={p.status === "dispensed" ? "text-emerald-200" : "text-white/60"}>{p.status === "dispensed" ? "collected" : p.paid ? "collect at pharmacy" : "pay bill first"}</span></Row>)}</Sec>
    <Sec title="Admissions" empty={!r.admissions.length}>{r.admissions.map((a: any) => <Row key={a.id}><span>{WARD[a.ward]} · bed {a.bed}</span><span className="text-white/60">{a.status === "admitted" ? "admitted " + dt(a.since) : "discharged " + dt(a.until)}</span></Row>)}</Sec>
  </>;
}
const Sec = ({ title, empty, children }: { title: string; empty: boolean; children: ReactNode }) => <div className={card + " space-y-2"}><div className="text-sm font-black">{title}</div>{empty ? <div className="text-xs text-white/60">Nothing yet.</div> : children}</div>;

function Bills({ run, busy }: { run: Run; busy: boolean }) {
  const [r, setR] = useState<any>(null);
  const load = useCallback(() => void H.hospRecord().then(setR).catch(() => setR({ invoices: [] })), []);
  useEffect(() => { load(); const t = window.setInterval(load, 5000); return () => window.clearInterval(t); }, [load]);
  if (!r) return <p className="py-6 text-center text-xs text-white/60">Loading…</p>;
  const un = (r.invoices ?? []).filter((i: any) => i.status === "unpaid"), total = un.reduce((s: number, i: any) => s + i.amount, 0);
  return <>
    <div className={card + " space-y-2"}><div className="text-sm font-black">Outstanding: {naira(total)}</div>
      {un.map((i: any) => <Row key={i.id}><span>{i.label} <span className="text-white/50">{i.ref}</span></span><span className="flex items-center gap-2"><b>{naira(i.amount)}</b><button disabled={busy} className={btn} onClick={async () => { await run(() => H.hospPay(i.id)); load(); }}>Pay</button></span></Row>)}
      {total > 0 && <button disabled={busy} className={btn} onClick={async () => { await run(H.hospPayAll); load(); }}>Pay everything</button>}</div>
    <Sec title="Paid bills" empty={!(r.invoices ?? []).some((i: any) => i.status === "paid")}>{(r.invoices ?? []).filter((i: any) => i.status === "paid").map((i: any) => <Row key={i.id}><span>{i.label} <span className="text-white/50">{i.ref}</span></span><span>{naira(i.amount)}</span></Row>)}</Sec>
  </>;
}

function Emergency({ ov, run, busy, acc }: { ov: H.HospOverview; run: Run; busy: boolean; acc: H.HospAccess }) {
  const [note, setNote] = useState(""), [st, setSt] = useState<any>(null), [rescueCalls, setRescueCalls] = useState<any[]>([]), arrived = useRef("");
  const poll = useCallback(() => { void H.hospAmbStatus().then(setSt).catch(() => {}); if (acc.staff) void playerEmergencyStatus().then(s => setRescueCalls(s.open ?? [])).catch(() => {}); }, [acc.staff]);
  useEffect(() => { poll(); const t = window.setInterval(poll, 2000); return () => window.clearInterval(t); }, [poll]);
  const m = st?.mine;
  useEffect(() => { if (m && m.remaining <= 0 && arrived.current !== m.id) { arrived.current = m.id; void run(() => H.hospAmbArrive(m.id)); } }, [m, run]);
  const [tp, setTp] = useState<any[]>([]), [lvl, setLvl] = useState(2);
  useEffect(() => { if (acc.staff) void H.hospQueueList("emergency").then(setTp).catch(() => {}); }, [acc.staff, ov]);
  return <>
    <div className={card + " space-y-2"}><div className="text-sm font-black">Ambulance</div>
      {m ? <><div className="text-xs">An ambulance is on its way. Arriving in about <b>{m.remaining}s</b>. Stay where you are.</div>
        <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-rose-400" style={{ width: Math.min(100, 100 - (m.remaining / Math.max(1, m.eta)) * 100) + "%" }} /></div>
        <button disabled={busy} className={ghost} onClick={() => void run(() => H.hospAmbCancel(m.id))}>Cancel ambulance</button></>
      : <><p className="text-[11px] text-white/70">Call an ambulance from anywhere. It brings you to Emergency; a transport fee is added to your bill.</p>
        <input className={box} placeholder="What happened? (optional)" value={note} onChange={e => setNote(e.target.value)} />
        <button disabled={busy} className={btn} onClick={() => void run(() => H.hospAmbRequest(note))}>Call ambulance</button></>}</div>
    <div className={card + " space-y-2"}><div className="text-sm font-black">At the hospital</div><p className="text-[11px] text-white/70">Already here and urgent? Book into Emergency. Sicker patients are seen first.</p>
      <button disabled={busy} className={btn} onClick={() => void run(H.hospErArrive)}>Book into Emergency</button></div>
    {acc.staff && <div className={card + " space-y-2"}><div className="text-sm font-black">Emergency queue (staff)</div>
      {tp.length === 0 && <div className="text-xs text-white/60">Nobody waiting.</div>}
      {tp.map(q => <Row key={q.id}><span>#{q.ticket} {q.name} · level {q.priority}</span><span className="flex items-center gap-1"><select className="rounded bg-white/10 px-1 py-1 text-[11px] [&>option]:text-black" value={lvl} onChange={e => setLvl(+e.target.value)}>{[1, 2, 3].map(n => <option key={n}>{n}</option>)}</select>
        <button disabled={busy} className={ghost} onClick={() => void run(() => H.hospTriage(q.player, lvl, q.complaint ?? ""))}>Triage</button></span></Row>)}
      {st?.open?.length > 0 && <div className="border-t border-white/10 pt-2 text-xs"><b>Ambulance calls:</b> {st.open.map((o: any) => o.name + (o.note ? " (" + o.note + ")" : "")).join(", ")}</div>}
      <div className="border-t border-white/10 pt-3"><div className="mb-2 text-xs font-black">Knocked-out player rescue requests</div>
       {rescueCalls.length===0 ? <p className="text-[11px] text-white/55">No active player rescue requests.</p> : <div className="space-y-2">{rescueCalls.map((q:any)=><div key={q.id} className="rounded-xl bg-white/5 p-2">
        <div className="text-xs font-bold">{q.name}</div><div className="text-[10px] text-white/55">Location: {q.location_id??"Unknown"} · Real EMS request</div>
        {q.responder_id ? <div className="mt-1 text-[10px] text-sky-200">Accepted by {q.responder_name??"a responder"}</div> : <div className="mt-1 text-[10px] text-amber-200">Awaiting an emergency worker</div>}
        <div className="mt-2 flex gap-2">
         {!q.responder_id&&<button disabled={busy} className={btn} onClick={()=>void run(()=>playerEmergencyAccept(q.id),"Emergency accepted")}>Accept · ₦35,000</button>}
         {q.is_responder&&<button disabled={busy} className={btn} onClick={()=>void run(()=>playerEmergencyComplete(q.id),"Player revived")}>Arrived · Revive player</button>}
        </div>
       </div>)}</div>}
      </div></div>}
  </>;
}

function Jobs({ run, busy }: { run: Run; busy: boolean }) {
  const [j, setJ] = useState<any>(null);
  const load = useCallback(() => void H.hospJobs().then(setJ).catch(() => {}), []);
  useEffect(() => { load(); const t = window.setInterval(load, 6000); return () => window.clearInterval(t); }, [load]);
  if (!j) return <p className="py-6 text-center text-xs text-white/60">Loading…</p>;
  return <>
    {j.mine && j.mine.status === "active" && <div className={card + " space-y-1 text-xs"}><div className="text-sm font-black">You work here</div><div>{POS[j.mine.position]} · employee {j.mine.emp_no} · {j.mine.attendance} shifts{j.mine.owed > 0 ? " · owed " + naira(j.mine.owed) : ""}</div></div>}
    {j.mine && j.mine.status === "active" && <button disabled={busy} className={ghost} onClick={async () => { await run(H.hospResign); load(); }}>Resign from the hospital</button>}
    {j.application && <div className={card + " text-xs"}>Application pending: {POS[j.application.position]}</div>}
    {j.positions.map((p: any) => <div key={p.code} className={card + " space-y-1"}><Row><b className="text-sm">{p.title}</b><span className="text-amber-200">{naira(p.salary)} / shift</span></Row>
      <div className="text-[11px] text-white/60">{p.dept} · {p.shift} · {p.filled} on staff</div><div className="text-[11px] text-white/80">{p.req}</div>
      <button disabled={busy || !!j.application || j.mine?.position === p.code} className={btn} onClick={async () => { await run(() => H.hospApply(p.code, "")); load(); }}>{j.mine?.position === p.code ? "Current position" : "Apply (be at the hospital)"}</button></div>)}
  </>;
}

function Work({ acc, ov, run, busy }: { acc: H.HospAccess; ov: H.HospOverview; run: Run; busy: boolean }) {
  const pos = acc.position ?? "";
  const md = ["doctor", "consultant", "surgeon", "midwife", "medical_director"].includes(pos);
  return <>
    <div className={card + " space-y-2"}><div className="text-sm font-black">{POS[pos] ?? "Hospital management"}</div><p className="text-[11px] text-white/70">Clock in at the hospital to log a shift and be paid.</p>
      <button disabled={busy || !acc.position} className={btn} onClick={() => void run(H.hospClockIn)}>Clock in / start shift</button></div>
    {(pos === "receptionist" || acc.admin) && <Desk run={run} busy={busy} />}
    {md && <Doctor ov={ov} run={run} busy={busy} pos={pos} />}
    {(pos === "lab_scientist" || pos === "radiographer") && <Orders run={run} busy={busy} />}
    {pos === "pharmacist" && <Pharmacy run={run} busy={busy} />}
    {["nurse", "triage_nurse", "paramedic"].includes(pos) && <div className={card + " text-xs"}>Use the Emergency tab to triage arrivals and the Wards tab to add ward notes.</div>}
  </>;
}

function Desk({ run, busy }: { run: Run; busy: boolean }) {
  const [q, setQ] = useState(""), [p, setP] = useState<any>(null), [queue, setQueue] = useState<any[]>([]), [ap, setAp] = useState<any[]>([]);
  useEffect(() => { const go = () => { void H.hospQueueList().then(setQueue).catch(() => {}); void H.hospApptStaff().then(setAp).catch(() => {}); }; go(); const t = window.setInterval(go, 5000); return () => window.clearInterval(t); }, []);
  return <div className={card + " space-y-2"}><div className="text-sm font-black">Reception desk</div>
    <div className="flex gap-2"><input className={box} placeholder="Patient number or username" value={q} onChange={e => setQ(e.target.value)} /><button disabled={busy} className={btn} onClick={async () => { try { setP(await H.hospDeskLookup(q)); } catch (e) { toast.error((e as Error).message); } }}>Find</button></div>
    <div className="flex gap-2"><button disabled={busy || !q} className={ghost} onClick={() => void run(() => H.hospRegisterUser(q, "", "", ""))}>Register this username as a patient</button></div>
    {p && <div className="rounded-xl bg-white/5 p-2 text-xs"><b>{p.name}</b> · {p.patient_no} · {p.here ? "at hospital" : "away"} · owes {naira(p.owed)}{p.queue ? " · queue " + p.queue.dept + " #" + p.queue.ticket : ""}{p.admitted ? " · admitted" : ""}
      {p.invoices.map((i: any, k: number) => <div key={k} className="text-white/60">{i.kind} {naira(i.amount)} {i.status}</div>)}</div>}
    <div className="text-xs"><b>Registered patients waiting ({queue.length})</b>{queue.map(x => <div key={x.id} className="text-white/70">#{x.ticket} {x.name} · {x.patient_no} · {x.dept} · {x.waiting_min}m</div>)}</div>
    <div className="text-xs"><b>Appointments</b>{ap.length === 0 && <div className="text-white/60">None soon.</div>}{ap.map(a => <div key={a.id} className="text-white/70">{dt(a.slot)} · {a.name} · {a.dept}</div>)}</div>
    <p className="text-[10px] text-white/50">The person must be inside the hospital to be registered by username.</p>
  </div>;
}

function Doctor({ ov, run, busy, pos }: { ov: H.HospOverview; run: Run; busy: boolean; pos: string }) {
  const [cur, setCur] = useState<any>(null), [queue, setQueue] = useState<any[]>([]), [visit, setVisit] = useState("");
  const [f, setF] = useState({ service: "consultation", complaint: "", findings: "", diagnosis: "", notes: "", referral: "" });
  const [test, setTest] = useState("malaria"), [drug, setDrug] = useState("paracetamol"), [dose, setDose] = useState("1 tab x3 daily"), [qty, setQty] = useState(1), [rec, setRec] = useState<any>(null);
  useEffect(() => { const go = () => void H.hospQueueList().then(setQueue).catch(() => {}); go(); const t = window.setInterval(go, 4000); return () => window.clearInterval(t); }, []);
  const set = (k: string) => (e: { target: { value: string } }) => setF(o => ({ ...o, [k]: e.target.value }));
  const surgical = ["surgeon", "consultant", "medical_director"].includes(pos);
  return <div className={card + " space-y-2"}><div className="text-sm font-black">Consulting room</div>
    <button disabled={busy} className={btn} onClick={async () => { const r = await run(() => H.hospQueueCall()); if (r?.patient) { setCur({ id: r.patient, name: r.name, no: r.patient_no, complaint: r.complaint }); setF(o => ({ ...o, complaint: r.complaint ?? "" })); setVisit(""); } }}>Call next patient</button>
    <div className="text-[11px] text-white/60">Queue: {queue.filter(q => q.status === "waiting").length} waiting. Pick a patient already called or in Emergency/admitted:</div>
    <div className="flex flex-wrap gap-1">{queue.map(q => <button key={q.id} className={ghost} onClick={() => { setCur({ id: q.player, name: q.name, no: q.patient_no, complaint: q.complaint }); setF(o => ({ ...o, complaint: q.complaint ?? "" })); setVisit(""); }}>#{q.ticket} {q.name}</button>)}</div>
    {cur && <div className="space-y-2 rounded-xl bg-white/5 p-2"><div className="flex items-center justify-between text-xs"><b>{cur.name} · {cur.no}</b><button className={ghost} onClick={async () => { try { setRec(await H.hospPatientRecord(cur.id)); } catch (e) { toast.error((e as Error).message); } }}>Open record</button></div>
      {rec && <div className="max-h-32 overflow-y-auto text-[11px] text-white/70">Health {rec.health} · allergies {rec.patient?.allergies || "none"} · blood {rec.patient?.blood ?? "—"}{rec.visits.map((v: any) => <div key={v.id}>{dt(v.at)} {v.diagnosis} ({v.doctor})</div>)}{rec.tests.map((t: any) => <div key={t.id}>{t.test}: {t.result ?? t.status}</div>)}</div>}
      <select className={sel} value={f.service} onChange={set("service")}><option value="consultation">Consultation (₦4,000 · +15 health)</option><option value="treatment">Treatment (₦18,000 · +50 health)</option>{surgical && <option value="surgery">Surgery (₦90,000 · full recovery)</option>}</select>
      <input className={box} placeholder="Complaint" value={f.complaint} onChange={set("complaint")} /><input className={box} placeholder="Findings" value={f.findings} onChange={set("findings")} /><input className={box} placeholder="Diagnosis (required)" value={f.diagnosis} onChange={set("diagnosis")} />
      <input className={box} placeholder="Notes" value={f.notes} onChange={set("notes")} /><input className={box} placeholder="Referral (optional)" value={f.referral} onChange={set("referral")} />
      <button disabled={busy} className={btn} onClick={async () => { const r = await run(() => H.hospConsult(cur.id, f.service, f.complaint, f.findings, f.diagnosis, f.notes, f.referral)); if (r?.visit) setVisit(r.visit); }}>Save consultation</button>
      {visit && <div className="space-y-2 border-t border-white/10 pt-2"><div className="flex gap-2"><select className={sel} value={test} onChange={e => setTest(e.target.value)}>{ov.tests.map(t => <option key={t.code} value={t.code}>{t.name} · {naira(t.price)}</option>)}</select><button disabled={busy} className={ghost} onClick={() => void run(() => H.hospOrderTest(visit, test))}>Order test</button></div>
        <div className="grid grid-cols-[1fr_1fr_4rem] gap-2"><select className={sel} value={drug} onChange={e => setDrug(e.target.value)}>{ov.drugs.map(d => <option key={d.code} value={d.code}>{d.name} · {naira(d.price)}</option>)}</select><input className={box} value={dose} onChange={e => setDose(e.target.value)} /><input className={box} type="number" min={1} max={5} value={qty} onChange={e => setQty(Math.max(1, Math.min(5, +e.target.value || 1)))} /></div>
        <button disabled={busy} className={ghost} onClick={() => void run(() => H.hospPrescribe(visit, drug, dose, qty))}>Prescribe</button></div>}
    </div>}
  </div>;
}

function Orders({ run, busy }: { run: Run; busy: boolean }) {
  const [o, setO] = useState<any[]>([]), [res, setRes] = useState<Record<string, string>>({});
  const load = useCallback(() => void H.hospOrdersPending().then(setO).catch(() => setO([])), []);
  useEffect(() => { load(); const t = window.setInterval(load, 4000); return () => window.clearInterval(t); }, [load]);
  return <div className={card + " space-y-2"}><div className="text-sm font-black">Requests</div>{o.length === 0 && <div className="text-xs text-white/60">No pending requests.</div>}
    {o.map(x => <div key={x.id} className="space-y-1 rounded-xl bg-white/5 p-2 text-xs"><b>{x.test}</b> · {x.name} · {x.patient_no} · {x.paid ? "paid" : "awaiting payment"}
      <div className="flex gap-2"><input className={box} placeholder="Result" value={res[x.id] ?? ""} onChange={e => setRes(r => ({ ...r, [x.id]: e.target.value }))} /><button disabled={busy || !x.paid} className={btn} onClick={async () => { await run(() => H.hospResult(x.id, res[x.id] ?? "")); load(); }}>Save</button></div></div>)}</div>;
}

function Pharmacy({ run, busy }: { run: Run; busy: boolean }) {
  const [o, setO] = useState<any[]>([]);
  const load = useCallback(() => void H.hospRxPending().then(setO).catch(() => setO([])), []);
  useEffect(() => { load(); const t = window.setInterval(load, 4000); return () => window.clearInterval(t); }, [load]);
  return <div className={card + " space-y-2"}><div className="text-sm font-black">Prescriptions</div>{o.length === 0 && <div className="text-xs text-white/60">No pending prescriptions.</div>}
    {o.map(x => <Row key={x.id}><span>{x.drug} x{x.qty} · {x.name} · {x.patient_no} · {x.paid ? (x.here ? "ready" : "patient away") : "unpaid"}</span><button disabled={busy || !x.paid || !x.here} className={btn} onClick={async () => { await run(() => H.hospDispense(x.id)); load(); }}>Dispense</button></Row>)}</div>;
}

function Wards({ acc, ov, run, busy }: { acc: H.HospAccess; ov: H.HospOverview; run: Run; busy: boolean }) {
  const [b, setB] = useState<any[]>([]), [note, setNote] = useState<Record<string, string>>({}), [pat, setPat] = useState(""), [ward, setWard] = useState("male"), [why, setWhy] = useState(""), [q, setQ] = useState<any[]>([]);
  const load = useCallback(() => { void H.hospWardsState().then(setB).catch(() => setB([])); void H.hospQueueList().then(setQ).catch(() => {}); }, []);
  useEffect(() => { load(); const t = window.setInterval(load, 4000); return () => window.clearInterval(t); }, [load]);
  const md = ["doctor", "consultant", "surgeon", "midwife", "medical_director"].includes(acc.position ?? "");
  const nurse = md || ["nurse", "triage_nurse"].includes(acc.position ?? "");
  return <>
    {md && <div className={card + " space-y-2"}><div className="text-sm font-black">Admit a patient</div>
      <select className={sel} value={pat} onChange={e => setPat(e.target.value)}><option value="">Choose a patient from the queue</option>{q.map(x => <option key={x.id} value={x.player}>{x.name} · {x.patient_no}</option>)}</select>
      <select className={sel} value={ward} onChange={e => setWard(e.target.value)}>{ov.wards.map(w => <option key={w.code} value={w.code}>{w.name} ({w.free} free)</option>)}</select>
      <input className={box} placeholder="Reason" value={why} onChange={e => setWhy(e.target.value)} />
      <button disabled={busy || !pat} className={btn} onClick={async () => { await run(() => H.hospAdmit(pat, ward, why)); load(); }}>Admit</button></div>}
    {ov.wards.map(w => <div key={w.code} className={card + " space-y-1"}><div className="text-sm font-black">{w.name} <span className="text-[11px] font-normal text-white/60">{w.free}/{w.beds} free</span></div>
      {b.filter(x => x.ward === w.code).map(x => <div key={x.bed} className="rounded-xl bg-white/5 p-2 text-xs"><Row><span>{x.label} · {x.occupied ? (x.name ?? "occupied") : "free"}</span>{x.occupied && md && <button disabled={busy} className={ghost} onClick={async () => { await run(() => H.hospDischarge(x.adm)); load(); }}>Discharge</button>}</Row>
        {x.occupied && nurse && <div className="mt-1 flex gap-2"><input className={box} placeholder="Ward note" value={note[x.adm] ?? ""} onChange={e => setNote(n => ({ ...n, [x.adm]: e.target.value }))} /><button disabled={busy} className={ghost} onClick={async () => { await run(() => H.hospWardNote(x.adm, note[x.adm] ?? "")); setNote(n => ({ ...n, [x.adm]: "" })); }}>Add</button></div>}</div>)}</div>)}
  </>;
}

function Manage({ run, busy }: { run: Run; busy: boolean }) {
  const [apps, setApps] = useState<any[]>([]), [st, setSt] = useState<any[]>([]);
  const load = useCallback(() => { void H.hospApplications().then(setApps).catch(() => {}); void H.hospStaffList().then(setSt).catch(() => {}); }, []);
  useEffect(() => { load(); const t = window.setInterval(load, 6000); return () => window.clearInterval(t); }, [load]);
  return <>
    <Sec title={"Applications (" + apps.length + ")"} empty={!apps.length}>{apps.map(a => <div key={a.id} className="rounded-xl bg-white/5 p-2 text-xs"><b>{a.name}</b> → {a.title}{a.note ? " — " + a.note : ""}
      <div className="mt-1 flex gap-2"><button disabled={busy} className={btn} onClick={async () => { await run(() => H.hospReview(a.id, true, "")); load(); }}>Hire</button><button disabled={busy} className={ghost} onClick={async () => { await run(() => H.hospReview(a.id, false, "")); load(); }}>Reject</button></div></div>)}</Sec>
    <Sec title={"Staff (" + st.length + ")"} empty={!st.length}>{st.map(s => <Row key={s.player}><span>{s.name} · {s.title} · {s.attendance} shifts{s.owed > 0 ? " · owed " + naira(s.owed) : ""}</span><button disabled={busy} className={ghost} onClick={async () => { await run(() => H.hospDismiss(s.player)); load(); }}>Dismiss</button></Row>)}</Sec>
  </>;
}
