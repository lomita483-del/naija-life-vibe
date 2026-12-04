import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { X } from "lucide-react";
import { rp } from "@/lib/civic";
import * as P from "@/lib/policeHq";
import { Btn, Card, H, Inp, PlayerPick, Tabs } from "@/components/game/CivicUi";
import { PoliceDesk, ReportTab } from "@/components/game/CivicApps";
import { POLICE_FLOORS, type PoliceAction } from "@/components/game/policeHqInterior";

const KIND: Record<string, string> = { complaint: "Complaint", crime: "Crime", stolen_vehicle: "Stolen vehicle", assistance: "Help request" };
const ago = (s: string) => new Date(s).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Lift: call it, choose a floor. The server (police_lift) decides; civilians are told "Access denied". Plays door + floor-indicator animation. */
export function PoliceLift({ from, onClose, onArrive }: { from: number; onClose: () => void; onArrive: (floor: number) => void }) {
  const [acc, setAcc] = useState<P.PdAccess | null>(null);
  const [phase, setPhase] = useState<"pick" | "closing" | "moving" | "opening">("pick");
  const [shown, setShown] = useState(from); const [denied, setDenied] = useState<string | null>(null);
  useEffect(() => { void P.pdAccess().then(setAcc).catch(() => setAcc({ member: false, rank: -1, title: null, floors: [0], zones: [] })); }, []);
  const go = async (n: number) => {
    if (n === from || phase !== "pick") return; setDenied(null);
    try { await P.pdLift(n); } catch (e) { setDenied((e as Error).message); return; }
    setPhase("closing");
    window.setTimeout(() => {
      setPhase("moving"); const dir = n > shown ? 1 : -1; let f = shown;
      const t = window.setInterval(() => { f += dir; setShown(f); if (f === n) { window.clearInterval(t); onArrive(n); setPhase("opening"); window.setTimeout(onClose, 900); } }, 700);
    }, 800);
  };
  const open = phase === "pick" || phase === "opening";
  return createPortal(<div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-3" onClick={phase === "pick" ? onClose : undefined}>
    <div className="w-full max-w-sm rounded-3xl bg-[#14284a] p-4 text-white shadow-2xl" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between"><b className="text-sm">Police Personnel Lift</b>{phase === "pick" && <button onClick={onClose}><X size={18} /></button>}</div>
      <div className="mt-3 flex gap-3">
        <div className="relative h-36 flex-1 overflow-hidden rounded-xl border border-white/20 bg-[#2b3340]">
          <div className="absolute inset-y-0 left-0 w-1/2 bg-[#aeb9c9] transition-transform duration-700" style={{ transform: open ? "translateX(-100%)" : "translateX(0)" }} />
          <div className="absolute inset-y-0 right-0 w-1/2 bg-[#b9c4d4] transition-transform duration-700" style={{ transform: open ? "translateX(100%)" : "translateX(0)" }} />
          <div className="absolute inset-0 flex items-center justify-center text-[11px] text-white/60">{open ? "Doors open" : phase === "closing" ? "Doors closing" : "Moving"}</div>
        </div>
        <div className="flex w-24 flex-col items-center justify-center rounded-xl bg-black/50 py-2"><div className="text-[10px] text-white/50">FLOOR</div><div className="font-mono text-4xl font-black text-emerald-400">{POLICE_FLOORS[shown]?.label}</div><div className="text-[10px] text-white/60">{phase === "moving" ? "▲▼" : POLICE_FLOORS[shown]?.name}</div></div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {[...POLICE_FLOORS].reverse().map(f => { const ok = acc ? acc.floors.includes(f.n) : f.n === 0; return <button key={f.n} disabled={phase !== "pick" || f.n === from} onClick={() => void go(f.n)}
          className={"rounded-xl px-3 py-3 text-left text-xs font-bold disabled:opacity-40 " + (f.n === from ? "bg-emerald-500/30" : ok ? "bg-white/15" : "bg-white/5 text-white/50")}><span className="mr-2 font-mono text-base">{f.label}</span>{f.name}{!ok && " 🔒"}</button>; })}
      </div>
      {denied && <p className="mt-3 rounded-xl bg-red-500/20 p-2 text-center text-xs font-bold text-red-200">⛔ {denied}</p>}
      {acc && <p className="mt-2 text-center text-[10px] text-white/40">{acc.member ? `Authorised: ${acc.title ?? "Police"}` : "Public access: ground floor only"}</p>}
    </div></div>, document.body);
}

const TABS: Record<string, [string, string][]> = {
  reception: [["complaint", "Complaint"], ["crime", "Report crime"], ["stolen", "Stolen vehicle"], ["recruit", "Join"]],
  complaint: [["complaint", "Complaint"], ["crime", "Report crime"], ["stolen", "Stolen vehicle"], ["recruit", "Join"]],
  crime: [["crime", "Report crime"], ["complaint", "Complaint"], ["stolen", "Stolen vehicle"]],
  stolen: [["stolen", "Stolen vehicle"], ["fleet", "Duty vehicles"], ["complaint", "Complaint"]],
  recruit: [["recruit", "Join the force"], ["ranks", "Ranks"]],
  desk: [["desk", "Officer desk"], ["reports", "Case reports"], ["ranks", "Ranks"]],
  reports: [["reports", "Case reports"], ["desk", "Officer desk"]],
  fleet: [["fleet", "Duty vehicles"], ["stolen", "Stolen vehicle"]],
  ranks: [["ranks", "Ranks"], ["reports", "Case reports"]],
};
export function PolicePanel({ action, onClose }: { action: PoliceAction; onClose: () => void }) {
  const tabs = TABS[action] ?? TABS.reception!; const [tab, setTab] = useState(tabs[0]![0]);
  return createPortal(<div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 p-2 sm:items-center" onClick={onClose}>
    <div className="flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-[#eef1f6] text-[#14284a] shadow-2xl" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between bg-[#14284a] px-4 py-3 text-white"><div><div className="text-[10px] tracking-widest text-white/60">NIGERIA POLICE FORCE</div><b className="text-sm">Oasis City Headquarters</b></div><button onClick={onClose}><X size={18} /></button></div>
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      <div className="space-y-3 overflow-y-auto p-3 pb-6">
        {tab === "complaint" && <FileForm kind="complaint" title="File a complaint" hint="Describe the issue. The front desk logs it for the duty officer." />}
        {tab === "stolen" && <FileForm kind="stolen_vehicle" title="Report a stolen vehicle" hint="Give the vehicle, plate or colour, where and when it was taken." />}
        {tab === "crime" && <><ReportTab /><FileForm kind="crime" title="Or report an incident with no suspect" hint="What happened and where?" /></>}
        {tab === "recruit" && <Recruit />}
        {tab === "desk" && <PoliceDesk />}
        {tab === "reports" && <Reports />}
        {tab === "fleet" && <Fleet />}
        {tab === "ranks" && <Ranks />}
      </div></div></div>, document.body);
}

function FileForm({ kind, title, hint }: { kind: string; title: string; hint: string }) {
  const [t, setT] = useState(""); const [busy, setBusy] = useState(false);
  const send = async () => { setBusy(true); try { const r = await P.pdFile(kind, t); toast.success(r.message); setT(""); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); } };
  return <Card><H>{title}</H><textarea value={t} maxLength={600} onChange={e => setT(e.target.value)} placeholder={hint} className="h-24 w-full rounded-xl border border-black/10 bg-white p-2 text-sm outline-none" />
    <Btn className="mt-2 w-full" tone="blue" disabled={busy || t.trim().length < 5} onClick={() => void send()}>Submit to the front desk</Btn></Card>;
}
function Recruit() {
  const [acc, setAcc] = useState<P.PdAccess | null>(null); const [busy, setBusy] = useState(false);
  useEffect(() => { void P.pdAccess().then(setAcc).catch(() => undefined); }, []);
  const apply = async () => { setBusy(true); try { await rp("role_apply", { _role: "police" }); toast.success("Application accepted: you are a Police Cadet"); setAcc(await P.pdAccess()); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); } };
  return <Card><H>Recruitment</H>
    {acc?.member ? <p className="text-sm">You serve as <b>{acc.title}</b>. Your rank opens floors: {acc.floors.map(f => POLICE_FLOORS[f]?.label).join(", ")}.</p>
      : <><p className="mb-2 text-xs text-black/60">Join the Nigeria Police Force as a Police Cadet. Earn service points on patrol and from handling reports to rise through the ranks.</p><Btn className="w-full" tone="blue" disabled={busy} onClick={() => void apply()}>Apply to join the Police</Btn></>}</Card>;
}
function Reports() {
  const [list, setList] = useState<P.PdReport[] | null>(null); const [err, setErr] = useState<string | null>(null);
  const load = useCallback(() => { P.pdReports().then(r => { setList(r ?? []); setErr(null); }).catch(e => setErr((e as Error).message)); }, []);
  useEffect(load, [load]);
  if (err) return <Card><p className="text-xs font-bold text-red-600">⛔ {err}</p></Card>;
  return <div className="space-y-2">{(list ?? []).length === 0 && <Card><p className="text-xs text-black/50">No reports on file.</p></Card>}
    {(list ?? []).map(r => <Card key={r.id}><div className="flex justify-between text-[10px] font-bold uppercase text-black/45"><span>{KIND[r.kind] ?? r.kind} · {r.who ?? "Unknown"}</span><span>{ago(r.created_at)}</span></div>
      <p className="mt-1 text-sm">{r.body}</p>
      {r.status === "open" ? <Btn className="mt-2" tone="blue" onClick={() => void P.pdClose(r.id, "Handled").then(() => { toast.success("Report closed (+2 points)"); load(); }).catch(e => toast.error((e as Error).message))}>Mark handled</Btn>
        : <p className="mt-1 text-[10px] text-emerald-700">Closed{r.note ? ": " + r.note : ""}</p>}</Card>)}</div>;
}
function Fleet() {
  const [cars, setCars] = useState<P.PdCar[] | null>(null); const [acc, setAcc] = useState<P.PdAccess | null>(null); const [err, setErr] = useState<string | null>(null);
  const load = useCallback(() => { void P.pdAccess().then(setAcc).catch(() => undefined); P.pdFleet().then(c => { setCars(c ?? []); setErr(null); }).catch(e => setErr((e as Error).message)); }, []);
  useEffect(load, [load]);
  const run = (f: () => Promise<{ message: string }>) => void f().then(r => { toast.success(r.message); load(); window.dispatchEvent(new CustomEvent("lagos-refresh-player")); }).catch(e => toast.error((e as Error).message));
  if (err) return <Card><p className="text-xs font-bold text-red-600">⛔ {err}</p></Card>;
  return <div className="space-y-2"><p className="px-1 text-[10px] text-black/50">Duty vehicles are issued from the police garage and sit in your garage until you return them.</p>
    {(cars ?? []).map(c => { const ok = (acc?.rank ?? -1) >= c.min_rank; return <Card key={c.id}><div className="flex items-center justify-between"><div><b className="text-sm">{c.name}</b><div className="text-[10px] text-black/50">Requires {P.PD_RANKS[c.min_rank]}</div></div>
      <Btn tone="blue" disabled={!ok || c.out} onClick={() => run(() => P.pdCheckout(c.id))}>{c.out ? "Issued" : ok ? "Draw keys" : "Rank too low"}</Btn></div></Card>; })}
    {(cars ?? []).some(c => c.out) && <Btn className="w-full" tone="gray" onClick={() => run(P.pdReturn)}>Return the vehicle</Btn>}</div>;
}
function Ranks() {
  const [acc, setAcc] = useState<P.PdAccess | null>(null); const [who, setWho] = useState<any>(null); const [rank, setRank] = useState(1); const [busy, setBusy] = useState(false);
  useEffect(() => { void P.pdAccess().then(setAcc).catch(() => undefined); }, []);
  const go = async () => { if (!who) return; setBusy(true); try { const r = await P.pdPromote(who.id, rank); toast.success(r.message); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); } };
  return <div className="space-y-3"><Card><H>Your rank</H><p className="text-sm">{acc?.member ? <b>{acc.title}</b> : "You are not a police officer."}</p>
    <div className="mt-2 space-y-1">{P.PD_RANKS.map((r, i) => <div key={r} className={"rounded-lg px-2 py-1 text-xs " + (acc && acc.rank === i ? "bg-[#14284a] font-bold text-white" : "bg-white")}>{i}. {r}</div>)}</div></Card>
    {acc && acc.rank >= 3 && <Card><H>Rank administration</H><PlayerPick onPick={setWho} label="Officer username" />{who && <p className="mt-1 text-xs font-bold">{who.name}</p>}
      <select value={rank} onChange={e => setRank(Number(e.target.value))} className="mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm">{P.PD_RANKS.map((r, i) => i < acc.rank ? <option key={r} value={i}>{r}</option> : null)}</select>
      <Btn className="mt-2 w-full" tone="blue" disabled={busy || !who} onClick={() => void go()}>Set rank</Btn><p className="mt-1 text-[10px] text-black/45">You can only appoint ranks below your own. The server enforces this.</p></Card>}</div>;
}
void Inp;
