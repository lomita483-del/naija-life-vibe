import { useEffect, useState } from "react";
import { rp, naira } from "@/lib/civic";
import { toast } from "sonner";
import type { GovAction } from "@/components/game/GovernmentHouse";

const DEPTS: [string, string][] = [["public_service", "Public Service"], ["complaints", "Complaints"], ["finance", "Finance"], ["internal", "Internal Affairs"], ["works", "Works"], ["education", "Education"], ["health", "Health"], ["records", "Records"]];
const PRESETS: [string, string, string][] = [
  ["Executive Council meeting", "The State Executive Council is now in session at Government House.", "🏛️"],
  ["Press briefing", "A press briefing is about to begin at Government House. Journalists and citizens are invited.", "🎙️"],
  ["Town hall", "A citizens' town hall is open in the Town Hall at Government House.", "🧑‍🤝‍🧑"],
  ["Inauguration ceremony", "An inauguration ceremony is under way at Government House.", "🎖️"],
  ["Appointment announced", "New appointments have been made. Congratulations to the appointees.", "📜"],
  ["Election celebration", "The Governor congratulates all citizens on a peaceful election.", "🎉"],
];
const box = "w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-white/40";
const btn = "rounded-xl bg-amber-300 px-3 py-2 text-xs font-black text-[#1d2a24] disabled:opacity-40";

export function GovernmentPanel({ action, dept, onClose, onLift }: { action: GovAction; dept?: string; onClose: () => void; onLift?: () => void }) {
  const [d, setD] = useState(dept && DEPTS.some(x => x[0] === dept) ? dept : "public_service");
  const [title, setTitle] = useState(""), [body, setBody] = useState(""), [busy, setBusy] = useState(false);
  const [list, setList] = useState<any[]>([]), [roles, setRoles] = useState<any[]>([]), [mine, setMine] = useState<string | null>(null);
  const run = async (fn: string, args: Record<string, unknown>, ok: string) => {
    setBusy(true);
    try { const r = await rp(fn, args); toast.success(ok); return r ?? true; } catch (e) { toast.error((e as Error).message); return null; } finally { setBusy(false); }
  };
  const load = () => { if (action === "petition" || action === "inbox") void rp<any[]>("gov_petitions_list", { _dept: d }).then(setList).catch(() => setList([])); };
  useEffect(load, [action, d]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (action !== "jobs") return;
    void rp<any[]>("role_defs").then(r => setRoles((r ?? []).filter((x: any) => x.min_points === 0))).catch(() => setRoles([]));
    void rp<any>("gov_my_access").then(a => setMine(a?.role ?? null)).catch(() => undefined);
  }, [action]);
  const heading = action === "petition" ? "Petitions & complaints" : action === "inbox" ? "Department inbox" : action === "jobs" ? "Government jobs" : action === "announce" ? "Address the citizens" : action === "meeting" ? "Call a meeting" : "Audience";
  return <div className="interior-action-panel absolute inset-x-0 bottom-0 z-40 max-h-[75%] overflow-y-auto rounded-t-3xl border-t border-amber-300/30 bg-[#0e1d16]/97 p-4 shadow-2xl backdrop-blur-xl">
    <div className="mb-3 flex items-center justify-between"><div className="min-w-0 text-sm font-black text-amber-200">Government House · {heading}{dept ? " · " + (DEPTS.find(([key]) => key === dept)?.[1] ?? dept.replaceAll("_", " ")) : ""}</div><button onClick={onClose} className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white">Close</button></div>
    {(action === "petition" || action === "inbox") && <>
      <div className="mb-2 flex flex-wrap gap-1">{DEPTS.map(([k, n]) => <button key={k} onClick={() => setD(k)} className={"rounded-full px-2.5 py-1 text-[10px] font-bold " + (d === k ? "bg-amber-300 text-black" : "bg-white/10 text-white/80")}>{n}</button>)}</div>
      {action === "petition" && <div className="space-y-2">
        <input className={box} placeholder="Petition title" value={title} maxLength={80} onChange={e => setTitle(e.target.value)} />
        <textarea className={box} rows={3} placeholder="Explain your request or complaint" value={body} maxLength={500} onChange={e => setBody(e.target.value)} />
        <button className={btn + " w-full"} disabled={busy || title.trim().length < 3 || body.trim().length < 5} onClick={() => void run("gov_petition_submit", { _dept: d, _title: title, _body: body }, "Petition submitted").then(r => { if (r) { setTitle(""); setBody(""); load(); } })}>Submit to {DEPTS.find(x => x[0] === d)![1]}</button></div>}
      <div className="mt-3 space-y-2">{list.length === 0 && <p className="text-xs text-white/50">{action === "inbox" ? "No petitions for this department (or you are not an authorised official here)." : "You have no petitions yet."}</p>}
        {list.map(p => <div key={p.id} className="rounded-xl bg-white/8 p-2.5 text-xs">
          <div className="flex justify-between gap-2"><b className="text-white">{p.title}</b><span className="rounded bg-white/10 px-1.5 text-[9px] font-black uppercase text-amber-200">{p.status}</span></div>
          <p className="mt-1 text-white/70">{p.body}</p><p className="mt-1 text-[10px] text-white/40">{DEPTS.find(x => x[0] === p.dept)?.[1]} · {p.mine ? "yours" : p.who}</p>
          {p.reply && <p className="mt-1 rounded bg-emerald-400/10 p-1.5 text-emerald-100">Reply: {p.reply}</p>}
          {!p.mine && action === "inbox" && p.status !== "resolved" && <div className="mt-2 flex gap-2">
            <button className={btn} disabled={busy} onClick={() => void run("gov_petition_resolve", { _id: p.id, _status: "resolved", _reply: "Your petition has been approved and acted on." }, "Marked resolved").then(load)}>Resolve</button>
            <button className="rounded-xl bg-white/15 px-3 py-2 text-xs font-black text-white" disabled={busy} onClick={() => void run("gov_petition_resolve", { _id: p.id, _status: "rejected", _reply: "Your petition could not be granted at this time." }, "Rejected").then(load)}>Reject</button></div>}
        </div>)}</div></>}
    {action === "jobs" && <div className="space-y-2">
      <p className="text-[11px] text-white/60">Open public-service positions. You can hold one job at a time{mine ? " — you currently work as " + mine + "." : "."}</p>
      {roles.length === 0 && <p className="text-xs text-white/50">No openings right now.</p>}
      {roles.map(r => <div key={r.role} className="flex items-center justify-between rounded-xl bg-white/8 p-2.5"><div><b className="text-sm text-white">{r.title}</b><div className="text-[10px] text-white/50">Salary {naira(r.salary)} per shift · {r.role}</div></div>
        <button className={btn} disabled={busy || !!mine} onClick={() => void run("role_apply", { _role: r.role }, "Application accepted: you are hired").then(x => x && setMine(r.role))}>Apply</button></div>)}</div>}
    {(action === "announce" || action === "meeting") && <div className="space-y-2">
      <p className="text-[11px] text-white/60">Only office holders can broadcast. The message reaches every player in the city.</p>
      <div className="grid grid-cols-2 gap-1.5">{PRESETS.filter((_, i) => action === "meeting" ? i < 1 : true).map(([t, b, ic]) => <button key={t} className="rounded-xl bg-white/10 px-2 py-2 text-left text-[11px] font-bold text-white" onClick={() => { setTitle(t); setBody(b); }}>{ic} {t}</button>)}</div>
      <input className={box} placeholder="Title" value={title} maxLength={80} onChange={e => setTitle(e.target.value)} />
      <textarea className={box} rows={3} placeholder="Message to the citizens" value={body} maxLength={300} onChange={e => setBody(e.target.value)} />
      <button className={btn + " w-full"} disabled={busy || title.trim().length < 3 || body.trim().length < 3} onClick={() => void run("gov_announce", { _title: title, _body: body }, "Broadcast to the city").then(r => { if (r) { setTitle(""); setBody(""); } })}>📢 Broadcast</button></div>}
    {action === "audience" && <div className="space-y-2"><p className="text-xs text-white/70">The Governor's aide logs your request and tells everyone in the building you are waiting. A petition to the Governor can also be filed at the Public Service Office.</p></div>}
    {action === "lift" && onLift && <button className={btn} onClick={onLift}>Press button</button>}
  </div>;
}
