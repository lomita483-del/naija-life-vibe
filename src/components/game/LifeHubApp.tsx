import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { rp, naira } from "@/lib/civic";
import { CITY_EVENTS, cityEventsNow, fmtHour } from "@/lib/cityEvents";

type Mile = { key: string; label: string; have: number; need: number; reward: number };
type Goal = { ambition: string | null; claimed: string[]; milestones: Mile[] | null; ambitions: { id: string; icon: string; label: string; blurb: string }[] };
type Party = { host: string; name: string; title: string; mins_left: number; mine: boolean; guests: number; joined: boolean };

/** "Life" app: life goals with milestones, home parties, and the city event calendar with rewards. */
export function LifeHubApp() {
  const [tab, setTab] = useState<"goals" | "parties" | "events">("goals");
  const [goal, setGoal] = useState<Goal | null>(null);
  const [parties, setParties] = useState<Party[]>([]);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [, tick] = useState(0);
  const load = useCallback(() => {
    rp<Goal>("goal_state").then(setGoal).catch(e => toast.error(e instanceof Error ? e.message : "Could not load goals."));
    rp<Party[]>("home_parties").then(setParties).catch(() => undefined);
  }, []);
  useEffect(() => { load(); const t = window.setInterval(() => tick(x => x + 1), 30000); return () => window.clearInterval(t); }, [load]);
  const run = async (fn: string, args: Record<string, unknown> = {}) => {
    setBusy(true);
    try { const r = await rp<{ message?: string }>(fn, args); if (r?.message) toast.success(r.message); window.dispatchEvent(new CustomEvent("lagos-refresh-player")); load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong."); }
    finally { setBusy(false); }
  };
  const { live, next } = cityEventsNow();
  const Tab = ({ id, label }: { id: typeof tab; label: string }) => <button onClick={() => setTab(id)} className={"flex-1 rounded-full py-1.5 " + (tab === id ? "bg-white shadow" : "text-black/50")}>{label}</button>;
  return <div className="space-y-3 p-3">
    <div className="flex gap-1 rounded-full bg-black/5 p-1 text-xs font-bold"><Tab id="goals" label="Life goals" /><Tab id="parties" label="Parties" /><Tab id="events" label="City events" /></div>
    {tab === "goals" && (!goal ? <div className="p-6 text-center text-sm text-black/50">Loading…</div> : <>
      <div className="rounded-2xl bg-white p-3 shadow-sm"><div className="mb-2 text-sm font-black">{goal.ambition ? "Your ambition" : "Choose your ambition"}</div>
        <div className="grid grid-cols-2 gap-2">{goal.ambitions.map(a => <button key={a.id} disabled={busy} onClick={() => void run("goal_choose", { _a: a.id })} className={"rounded-xl p-2 text-left text-xs " + (goal.ambition === a.id ? "bg-emerald-100 ring-2 ring-emerald-500" : "bg-black/5")}><div className="font-black">{a.icon} {a.label}</div><div className="text-black/55">{a.blurb}</div></button>)}</div></div>
      {goal.milestones && <div className="space-y-2">{goal.milestones.map(m => { const done = goal.claimed.includes(m.key), ready = m.have >= m.need && !done;
        return <div key={m.key} className="rounded-2xl bg-white p-3 shadow-sm"><div className="flex items-center justify-between gap-2"><div className="text-xs font-bold">{m.label}</div><div className="shrink-0 text-[11px] font-black text-emerald-700">+{naira(m.reward)}</div></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/10"><div className="h-full rounded-full bg-emerald-500" style={{ width: Math.max(2, Math.min(100, (m.have / m.need) * 100)) + "%" }} /></div>
          <button disabled={busy || !ready} onClick={() => void run("goal_claim", { _key: m.key })} className="mt-2 w-full rounded-xl bg-emerald-600 py-1.5 text-xs font-bold text-white disabled:opacity-40">{done ? "Claimed ✓" : ready ? "Claim reward" : "In progress"}</button></div>; })}</div>}
    </>)}
    {tab === "parties" && <>
      <div className="rounded-2xl bg-white p-3 shadow-sm"><div className="text-sm font-black">Host a party 🎉</div><div className="text-[11px] text-black/50">₦5,000 for food and drinks. Lasts an hour. Each guest tips you ₦1,000 (first 10) and everyone gets fun and social.</div>
        <input value={title} maxLength={40} onChange={e => setTitle(e.target.value)} placeholder="Party name" className="mt-2 w-full rounded-xl border border-black/10 px-3 py-2 text-sm" />
        <button disabled={busy} onClick={() => void run("home_party_start", { _title: title })} className="mt-2 w-full rounded-xl bg-violet-600 py-2 text-sm font-bold text-white disabled:opacity-40">Start party</button></div>
      <div className="space-y-2">{parties.length === 0 && <div className="rounded-2xl bg-white p-4 text-center text-sm text-black/50">No parties on right now.</div>}
        {parties.map(p => <div key={p.host} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm"><div className="min-w-0 flex-1"><div className="truncate text-sm font-black">🎉 {p.title || p.name + "'s party"}</div><div className="text-[11px] text-black/50">{p.name} · {p.guests} guest{p.guests === 1 ? "" : "s"} · {p.mins_left}m left</div></div>
          <button disabled={busy || p.mine || p.joined} onClick={() => void run("home_party_join", { _host: p.host })} className="rounded-full bg-violet-100 px-3 py-1.5 text-xs font-bold text-violet-700 disabled:opacity-40">{p.mine ? "Yours" : p.joined ? "Joined" : "Join"}</button></div>)}</div>
    </>}
    {tab === "events" && <div className="space-y-2">
      <div className="text-[11px] text-black/50">Join an event while it is on (Lagos time) for fun, social and ₦2,000. Once per event per day.</div>
      {CITY_EVENTS.map(e => { const on = live.some(l => l.id === e.id); const days = e.days.length === 7 ? "Daily" : e.days.map(d => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d]).join("/");
        return <div key={e.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm"><div className="text-2xl">{e.icon}</div><div className="min-w-0 flex-1"><div className="text-sm font-black">{e.title}</div><div className="text-[11px] text-black/50">{e.where} · {days} {fmtHour(e.from)}–{fmtHour(e.to)}</div></div>
          <button disabled={busy || !on} onClick={() => void run("city_event_join", { _event: e.id })} className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-800 disabled:opacity-40">{on ? "Join now" : "Not on"}</button></div>; })}
      {next && <div className="text-center text-[11px] text-black/50">Next up: {next.ev.icon} {next.ev.title} · {next.when}</div>}
    </div>}
  </div>;
}
