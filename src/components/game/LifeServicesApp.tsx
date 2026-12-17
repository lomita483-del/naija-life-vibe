import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { rp, naira } from "@/lib/civic";

type Staff = { id: string; role: "driver" | "pilot" | "housekeeper"; name: string; gender: string; wage: number; skill: number; bio: string };
type MineStaff = { id: string; staff_id: string; status: string; owed_days: number };
type StaffState = { auto_pay: boolean; owed: number; balance: number; catalog: Staff[]; mine: MineStaff[] };
type Child = { id: string; name: string; gender: string; status: string; age: number; stage: "baby" | "child" | "teen"; satiety: number; mood: number; grade: number; school: boolean; at_school: boolean; neglect_hours: number; fed_in: number; play_in: number; study_in: number };
type Adoptable = { id: string; name: string; gender: string; age: number; bio: string };
type KidsState = { balance: number; has_home: boolean; children: Child[]; catalog: Adoptable[]; fee: number; tuition: number };

const ROLE: Record<string, { label: string; icon: string; blurb: string }> = {
  driver: { label: "Driver", icon: "🧑‍✈️", blurb: "Drives you in your own car to wherever you mark. Rides tab → My driver." },
  pilot: { label: "Pilot", icon: "🚁", blurb: "Flies you across the city by helicopter (₦15,000 fuel per flight)." },
  housekeeper: { label: "House help", icon: "🧹", blurb: "Cooks and cleans for you (tap Help), and halves how fast your children get hungry or sad." },
};
const useAct = (reload: () => void) => {
  const [busy, setBusy] = useState(false);
  const run = async (fn: string, args: Record<string, unknown> = {}) => {
    setBusy(true);
    try { const r = await rp<{ message?: string }>(fn, args); if (r?.message) toast.success(r.message); window.dispatchEvent(new CustomEvent("lagos-refresh-player")); reload(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong."); }
    finally { setBusy(false); }
  };
  return { busy, run };
};
const Bar = ({ v, color }: { v: number; color: string }) => <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/10"><div className="h-full rounded-full" style={{ width: Math.max(2, Math.min(100, v)) + "%", background: color }} /></div>;
const wait = (m: number) => m > 0 ? ` (${m >= 60 ? Math.ceil(m / 60) + "h" : m + "m"})` : "";

/** Hire app: driver, pilot and house help, with manual or automatic daily pay. */
export function HireApp() {
  const [s, setS] = useState<StaffState | null>(null);
  const load = useCallback(() => { rp<StaffState>("staff_state").then(setS).catch(e => toast.error(e instanceof Error ? e.message : "Could not load staff.")); }, []);
  useEffect(() => { load(); }, [load]);
  const { busy, run } = useAct(load);
  if (!s) return <div className="p-6 text-center text-sm text-black/50">Loading…</div>;
  const mineOf = (id: string) => s.mine.find(m => m.staff_id === id);
  return <div className="space-y-3 p-3">
    <div className="rounded-2xl bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between"><div><div className="text-sm font-black">Payment</div><div className="text-[11px] text-black/50">Wages are daily, taken from your cash wallet.</div></div>
        <button type="button" disabled={busy} onClick={() => void run("household_set_autopay", { _on: !s.auto_pay })} className={"rounded-full px-3 py-1.5 text-xs font-black " + (s.auto_pay ? "bg-emerald-600 text-white" : "bg-black/10")}>{s.auto_pay ? "Automatic ✓" : "Manual"}</button></div>
      <div className="mt-2 flex items-center justify-between rounded-xl bg-black/5 px-3 py-2 text-xs"><span>Owed now: <b>{naira(s.owed)}</b> · Wallet: {naira(s.balance)}</span>
        <button type="button" disabled={busy || s.owed <= 0} onClick={() => void run("household_pay")} className="rounded-lg bg-black px-3 py-1.5 font-black text-white disabled:opacity-40">Pay now</button></div>
      <p className="mt-1 text-[10px] text-black/45">Staff quit if they go unpaid for more than 3 days. School fees are included.</p>
    </div>
    {(["driver", "pilot", "housekeeper"] as const).map(role => <div key={role} className="rounded-2xl bg-white p-3 shadow-sm">
      <div className="text-sm font-black">{ROLE[role]!.icon} {ROLE[role]!.label}</div><div className="mb-2 text-[11px] text-black/50">{ROLE[role]!.blurb}</div>
      <div className="space-y-1.5">{s.catalog.filter(c => c.role === role).map(c => { const m = mineOf(c.id); const active = m?.status === "active";
        return <div key={c.id} className={"flex items-center gap-3 rounded-xl border p-2 " + (active ? "border-emerald-500 bg-emerald-50" : "border-black/10")}>
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black/10 text-lg">{c.gender === "female" ? "👩🏾" : "👨🏾"}</div>
          <div className="min-w-0 flex-1"><div className="truncate text-xs font-black">{c.name} <span className="font-semibold text-black/40">· skill {c.skill}</span></div><div className="truncate text-[10px] text-black/50">{c.bio}</div><div className="text-[11px] font-bold">{naira(c.wage)}/day{active && m!.owed_days > 0 ? <span className="ml-1 text-red-600">· {m!.owed_days} day(s) unpaid</span> : null}{m?.status === "quit" ? <span className="ml-1 text-red-600">· quit (unpaid)</span> : null}</div></div>
          {active ? <div className="flex flex-col gap-1">{role === "housekeeper" && <button type="button" disabled={busy} onClick={() => void run("staff_housekeeper_help")} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-black text-white">Help</button>}<button type="button" disabled={busy} onClick={() => void run("staff_fire", { _staff: c.id })} className="rounded-lg bg-black/10 px-2.5 py-1 text-[11px] font-bold">Let go</button></div>
            : <button type="button" disabled={busy} onClick={() => void run("staff_hire", { _staff: c.id })} className="rounded-lg bg-black px-3 py-1.5 text-[11px] font-black text-white">Hire</button>}
        </div>; })}</div>
    </div>)}
  </div>;
}

const STAGE: Record<string, string> = { baby: "👶 Baby", child: "🧒 Child", teen: "🧑 Teen" };
/** Family app: adopt children, look after them, send them to school and watch them grow up (1 real day = 1 year). */
export function FamilyApp() {
  const [s, setS] = useState<KidsState | null>(null);
  const load = useCallback(() => { rp<KidsState>("children_state").then(setS).catch(e => toast.error(e instanceof Error ? e.message : "Could not load family.")); }, []);
  useEffect(() => { load(); const i = window.setInterval(load, 60000); return () => window.clearInterval(i); }, [load]);
  const { busy, run } = useAct(load);
  if (!s) return <div className="p-6 text-center text-sm text-black/50">Loading…</div>;
  const active = s.children.filter(c => c.status === "active");
  return <div className="space-y-3 p-3">
    <div className="rounded-2xl bg-white p-3 text-[11px] text-black/60 shadow-sm"><b className="text-sm text-black">Your family</b><br />Children grow up in real time: <b>1 real day = 1 year</b>. Feed, play and study with them, send them to school (₦{s.tuition.toLocaleString()}/day), and keep an eye on their mood. At 18 they graduate, and a good report card earns you a bonus and the “Proud Parent” title. Neglect them for 3 days and social services will take them away.</div>
    {s.children.length === 0 && <div className="rounded-2xl bg-white p-4 text-center text-sm text-black/50 shadow-sm">No children yet. Adopt below.</div>}
    {s.children.map(c => <div key={c.id} className="rounded-2xl bg-white p-3 shadow-sm">
      <div className="flex items-center gap-2"><div className="grid h-11 w-11 place-items-center rounded-full bg-black/10 text-xl">{c.stage === "baby" ? "👶🏾" : c.gender === "female" ? "👧🏾" : "👦🏾"}</div>
        <div className="flex-1"><div className="text-sm font-black">{c.name} <span className="text-[11px] font-semibold text-black/45">· {c.age} yrs · {STAGE[c.stage]}</span></div>
          <div className="text-[10px] text-black/50">{c.status === "graduated" ? "🎓 Graduated" : c.school ? (c.at_school ? "At school right now" : "Goes to school") : c.stage === "baby" ? "Too young for school" : "Not in school"}</div></div></div>
      {c.neglect_hours > 0 && c.status === "active" && <div className="mt-1 rounded-lg bg-red-100 px-2 py-1 text-[11px] font-bold text-red-700">⚠ {c.name} is being neglected ({c.neglect_hours}h). Social services step in after 72h.</div>}
      <div className="mt-2 space-y-1 text-[10px] font-bold text-black/60">
        <div className="flex items-center gap-2"><span className="w-12">Fed</span><Bar v={c.satiety} color="#e08a1e" /></div>
        <div className="flex items-center gap-2"><span className="w-12">Mood</span><Bar v={c.mood} color="#2f9e6b" /></div>
        <div className="flex items-center gap-2"><span className="w-12">Grades</span><Bar v={c.grade} color="#3b6fd8" /></div></div>
      {c.status === "active" && <div className="mt-2 grid grid-cols-4 gap-1.5 text-[11px] font-black">
        <button type="button" disabled={busy || c.fed_in > 0} onClick={() => void run("child_care", { _id: c.id, _action: "feed" })} className="rounded-lg bg-amber-500 py-2 text-white disabled:opacity-40">🍲 Feed{wait(c.fed_in)}</button>
        <button type="button" disabled={busy || c.play_in > 0} onClick={() => void run("child_care", { _id: c.id, _action: "play" })} className="rounded-lg bg-emerald-600 py-2 text-white disabled:opacity-40">⚽ Play{wait(c.play_in)}</button>
        <button type="button" disabled={busy || c.study_in > 0 || c.age < 4} onClick={() => void run("child_care", { _id: c.id, _action: "study" })} className="rounded-lg bg-blue-600 py-2 text-white disabled:opacity-40">📚 Study{wait(c.study_in)}</button>
        <button type="button" disabled={busy || c.age < 4} onClick={() => void run("child_school", { _id: c.id, _on: !c.school })} className="rounded-lg bg-black py-2 text-white disabled:opacity-40">{c.school ? "Leave school" : "🏫 Enrol"}</button></div>}
    </div>)}
    {active.length < 3 && <div className="rounded-2xl bg-white p-3 shadow-sm">
      <div className="text-sm font-black">🏠 Children's Home · adoption fee {naira(s.fee)}</div>
      {!s.has_home && <div className="text-[11px] text-red-600">You need a home before you can adopt.</div>}
      <div className="mt-2 space-y-1.5">{s.catalog.map(a => <div key={a.id} className="flex items-center gap-3 rounded-xl border border-black/10 p-2">
        <div className="text-2xl">{a.gender === "female" ? "👧🏾" : "👦🏾"}</div><div className="min-w-0 flex-1"><div className="text-xs font-black">{a.name} <span className="font-semibold text-black/40">· {a.age} yrs</span></div><div className="truncate text-[10px] text-black/50">{a.bio}</div></div>
        <button type="button" disabled={busy || !s.has_home} onClick={() => void run("child_adopt", { _cat: a.id })} className="rounded-lg bg-black px-3 py-1.5 text-[11px] font-black text-white disabled:opacity-40">Adopt</button></div>)}</div></div>}
  </div>;
}
