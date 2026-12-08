import { useCallback, useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { naira, refreshPlayer } from "@/lib/civic";
import { efccCharge, efccInvestigate, efccWatchlist, facApply, facDuty, facFeed, facOverview, facPost, facRoster, facSalary, type EfccTarget, type FacCode, type FacInfo, type FacMember, type FacOverview, type FacPost } from "@/lib/factions";

const META: Record<FacCode, { name: string; icon: string; blurb: string; app?: string; appLabel?: string; how: string }> = {
  police: { name: "Nigeria Police Force", icon: "🚓", blurb: "Patrol the streets, file and close reports, arrest and fine offenders, use the police fleet and HQ.", app: "streets", appLabel: "Open Streets & Police", how: "Apply here (starts as Police Cadet)." },
  court: { name: "Courts & Justice", icon: "⚖️", blurb: "Judges, prosecutors, lawyers and court staff run hearings, warrants and appeals.", app: "courts", appLabel: "Open Courts", how: "Apply here as a Law Clerk, or be appointed as a judge or prosecutor." },
  hospital: { name: "Hospital & Medical", icon: "🏥", blurb: "Triage, consultations, wards, pharmacy and ambulances at the General Hospital.", app: "health", appLabel: "Open Health", how: "Apply here as a Medical Intern, or apply at the hospital HR desk." },
  government: { name: "Government", icon: "🏛️", blurb: "Elected offices, ministries and civil servants who run the state.", app: "gov", appLabel: "Open Government", how: "Apply for a position through the Government app, or win an election." },
  efcc: { name: "EFCC", icon: "🕵️", blurb: "Economic and Financial Crimes Commission: investigate unexplained wealth, open cases and charge suspects.", how: "Apply here (starts as EFCC Trainee Agent)." },
};
const tm = (iso: string) => new Date(iso).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });

export function FactionsApp({ openApp }: { openApp: (id: string) => void }) {
  const [ov, setOv] = useState<FacOverview | null>(null), [sel, setSel] = useState<FacCode | null>(null), [err, setErr] = useState("");
  const load = useCallback(() => { void facOverview().then(setOv).catch(e => setErr(e.message)); }, []);
  useEffect(() => { load(); }, [load]);
  if (err && !ov) return <p className="p-6 text-center text-xs text-red-600">{err}</p>;
  if (!ov) return <p className="p-6 text-center text-xs text-black/45">Loading…</p>;
  const info = sel ? ov.factions.find(f => f.code === sel) : null;
  if (sel && info) return <Detail info={info} admin={ov.admin} onBack={() => { setSel(null); load(); }} openApp={openApp} reload={load} />;
  return <div className="space-y-2 p-3">
    <p className="text-[11px] text-black/55">Join a faction, go on duty, talk to your colleagues and use its tools.</p>
    {ov.factions.map(f => { const m = META[f.code]; return <button type="button" key={f.code} onClick={() => setSel(f.code)} className="flex w-full items-center gap-3 rounded-xl bg-white p-3 text-left shadow-sm">
      <span className="text-3xl">{m.icon}</span>
      <span className="min-w-0 flex-1"><b className="block truncate text-sm">{m.name}</b><span className="block truncate text-[11px] text-black/55">{f.member ? (f.title ?? "Member") + (f.on_duty ? " · on duty" : "") : "Not a member"}</span></span>
      <span className="text-right text-[10px] text-black/45">{f.on_duty_count} on duty</span></button>; })}
  </div>;
}

function Detail({ info, admin, onBack, openApp, reload }: { info: FacInfo; admin: boolean; onBack: () => void; openApp: (id: string) => void; reload: () => void }) {
  const m = META[info.code], access = info.member || admin;
  const tabs: [string, string][] = access ? [["home", "Overview"], ["roster", "Roster"], ["chat", "Channel"], ...(info.code === "efcc" ? [["cases", "Cases"] as [string, string]] : [])] : [["home", "Overview"]];
  const [tab, setTab] = useState("home"), [busy, setBusy] = useState(false);
  const act = async (fn: () => Promise<{ ok?: boolean; message?: string; paid?: number }>, ok?: string) => { setBusy(true); try { const r = await fn(); if (r.ok === false) toast.error(r.message ?? "Failed"); else { toast.success(r.message ?? ok ?? "Done"); refreshPlayer(); reload(); } } catch (e: any) { toast.error(e.message); } setBusy(false); };
  return <div className="flex min-h-[60vh] flex-col">
    <div className="flex items-center gap-2 bg-slate-800 px-2 py-2 text-white"><button type="button" onClick={onBack}><ArrowLeft size={20} /></button><span className="text-xl">{m.icon}</span><b className="text-sm">{m.name}</b></div>
    <div className="flex bg-slate-800 text-[11px] font-black text-white">{tabs.map(([k, l]) => <button key={k} type="button" onClick={() => setTab(k)} className={"flex-1 border-b-2 py-2 " + (tab === k ? "border-amber-300" : "border-transparent opacity-65")}>{l}</button>)}</div>
    {tab === "home" && <div className="space-y-3 p-3">
      <p className="text-xs text-black/70">{m.blurb}</p>
      {access ? <div className="space-y-2 rounded-xl bg-white p-3 text-xs shadow-sm">
        <div><b>{info.title ?? "Administrator access"}</b>{info.rank >= 0 && <span className="text-black/50"> · rank {info.rank}</span>}</div>
        <div className="flex gap-2"><button type="button" disabled={busy} onClick={() => void act(() => facDuty(info.code, !info.on_duty))} className={"flex-1 rounded-lg py-2 font-black text-white disabled:opacity-50 " + (info.on_duty ? "bg-red-600" : "bg-emerald-600")}>{info.on_duty ? "Go off duty" : "Go on duty"}</button>
          {info.code !== "government" && info.code !== "hospital" && <button type="button" disabled={busy} onClick={() => void act(async () => { const r = await facSalary(); return { ...r, message: r.message ?? (r.paid ? "Salary received: " + naira(r.paid) : "Nothing to collect yet.") }; })} className="flex-1 rounded-lg bg-amber-500 py-2 font-black text-black disabled:opacity-50">Collect salary</button>}</div>
        {m.app && <button type="button" onClick={() => openApp(m.app!)} className="w-full rounded-lg bg-slate-200 py-2 font-black">{m.appLabel}</button>}
      </div> : <div className="space-y-2 rounded-xl bg-white p-3 text-xs shadow-sm">
        <p>{m.how}</p>
        {info.can_apply && info.apply_role && <button type="button" disabled={busy} onClick={() => void act(() => facApply(info.apply_role!), "Application accepted")} className="w-full rounded-lg bg-emerald-600 py-2.5 font-black text-white disabled:opacity-50">Join {m.name}</button>}
        {m.app && <button type="button" onClick={() => openApp(m.app!)} className="w-full rounded-lg bg-slate-200 py-2 font-black">{m.appLabel}</button>}
      </div>}
    </div>}
    {tab === "roster" && access && <Roster code={info.code} />}
    {tab === "chat" && access && <Channel code={info.code} />}
    {tab === "cases" && access && <Cases />}
  </div>;
}

function Roster({ code }: { code: FacCode }) {
  const [rows, setRows] = useState<FacMember[] | null>(null);
  useEffect(() => { void facRoster(code).then(setRows).catch(e => toast.error(e.message)); }, [code]);
  if (!rows) return <p className="p-6 text-center text-xs text-black/45">Loading…</p>;
  if (!rows.length) return <p className="p-6 text-center text-xs text-black/50">No members yet.</p>;
  return <div className="space-y-1.5 p-3">{rows.map(r => <div key={r.id} className="flex items-center gap-3 rounded-xl bg-white p-2.5 shadow-sm"><i className={"h-2.5 w-2.5 rounded-full " + (r.on_duty ? "bg-emerald-500" : "bg-slate-300")} /><span className="min-w-0 flex-1"><b className="block truncate text-sm">{r.name}</b><span className="text-[11px] text-black/50">{r.title ?? "Member"}</span></span><span className="text-[10px] text-black/40">{r.on_duty ? "on duty" : "off"}</span></div>)}</div>;
}

function Channel({ code }: { code: FacCode }) {
  const [posts, setPosts] = useState<FacPost[]>([]), [text, setText] = useState(""), [ann, setAnn] = useState(false);
  const load = useCallback(() => { void facFeed(code).then(setPosts).catch(() => {}); }, [code]);
  useEffect(() => { load(); const t = window.setInterval(load, 5000); return () => window.clearInterval(t); }, [load]);
  const send = async () => { const b = text.trim(); if (!b) return; setText(""); try { const r = await facPost(code, b, ann ? "announce" : "chat"); if (!r.ok) { toast.error(r.message ?? "Not sent"); setText(b); } else load(); } catch (e: any) { toast.error(e.message); setText(b); } };
  return <div className="flex h-[52vh] flex-col bg-[#ece5dd]">
    <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">{posts.map(p => <div key={p.id} className={"flex " + (p.mine ? "justify-end" : "justify-start")}><div className={"max-w-[82%] rounded-lg px-2.5 py-1.5 text-sm shadow-sm " + (p.kind === "announce" ? "border border-amber-400 bg-amber-50" : p.mine ? "bg-[#d9fdd3]" : "bg-white")}>
      {!p.mine && <b className="block text-[11px] text-emerald-800">{p.who}{p.title ? " · " + p.title : ""}</b>}{p.kind === "announce" && <b className="block text-[10px] text-amber-700">📢 ANNOUNCEMENT</b>}
      <span className="whitespace-pre-wrap break-words">{p.body}</span><div className="text-right text-[9px] text-black/40">{tm(p.created_at)}</div></div></div>)}</div>
    <div className="flex items-center gap-1.5 bg-[#f0f0f0] p-2"><button type="button" onClick={() => setAnn(v => !v)} title="Post as announcement (senior members)" className={"rounded-full px-2 py-1.5 text-xs " + (ann ? "bg-amber-400" : "bg-white")}>📢</button>
      <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === "Enter") void send(); }} placeholder="Message your faction" className="min-w-0 flex-1 rounded-full bg-white px-3 py-2 text-sm" />
      <button type="button" onClick={() => void send()} className="rounded-full bg-emerald-600 px-3 py-2 text-xs font-black text-white">Send</button></div>
  </div>;
}

function Cases() {
  const [rows, setRows] = useState<EfccTarget[] | null>(null), [busy, setBusy] = useState(""), [reason, setReason] = useState("");
  const load = useCallback(() => { void efccWatchlist().then(setRows).catch(e => toast.error(e.message)); }, []);
  useEffect(() => { load(); }, [load]);
  const run = async (id: string, fn: () => Promise<{ ok?: boolean; message?: string }>) => { setBusy(id); try { const r = await fn(); if (r.ok === false) toast.error(r.message ?? "Failed"); else { toast.success(r.message ?? "Done"); refreshPlayer(); } load(); } catch (e: any) { toast.error(e.message); } setBusy(""); };
  if (!rows) return <p className="p-6 text-center text-xs text-black/45">Loading…</p>;
  return <div className="space-y-2 p-3"><p className="text-[11px] text-black/55">Players whose spending or crimes raised red flags. Investigators (rank 1+) open cases; senior investigators (rank 2+) charge.</p>
    <input value={reason} onChange={e => setReason(e.target.value)} placeholder="Charge reason (optional)" className="w-full rounded-lg border border-black/10 bg-white px-2 py-1.5 text-xs" />
    {!rows.length && <p className="p-4 text-center text-xs text-black/50">The watchlist is empty.</p>}
    {rows.map(r => <div key={r.id} className="flex items-center gap-2 rounded-xl bg-white p-2.5 shadow-sm"><span className="min-w-0 flex-1"><b className="block truncate text-sm">{r.name}</b><span className="text-[11px] text-black/50">Risk {r.risk}%{r.has_case ? " · case open" : ""}</span></span>
      {!r.has_case ? <button type="button" disabled={busy === r.id} onClick={() => void run(r.id, () => efccInvestigate(r.id))} className="rounded-lg bg-slate-700 px-2.5 py-1.5 text-[11px] font-black text-white disabled:opacity-50">Investigate</button>
        : <button type="button" disabled={busy === r.id} onClick={() => void run(r.id, () => efccCharge(r.id, reason))} className="rounded-lg bg-red-600 px-2.5 py-1.5 text-[11px] font-black text-white disabled:opacity-50">Charge</button>}</div>)}
  </div>;
}
