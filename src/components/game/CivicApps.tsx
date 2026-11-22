import { useState } from "react";
import { HospitalPanel } from "@/components/game/HospitalPanel";
import { naira, useRp } from "@/lib/civic";
import { Bar, Btn, Card, H, Inp, PlayerPick, Stars, Tabs } from "@/components/game/CivicUi";

const mins = (s: number) => Math.floor(s / 60) + "m " + String(s % 60).padStart(2, "0") + "s";

/** Shared status strip: health, energy, wanted, jail. */
export function StatusStrip({ s }: { s: any }) {
  if (!s) return null;
  return <Card>
    <div className="flex items-center justify-between"><b className="text-sm">{naira(s.balance)}</b><Stars n={s.wanted} /></div>
    <div className="mt-2 grid grid-cols-3 gap-2 text-[10px] font-bold text-black/50">
      <div>Health {s.health}<Bar v={s.health} color="bg-red-500" /></div>
      <div>Energy {s.energy}<Bar v={s.energy} color="bg-amber-500" /></div>
      <div>Hunger {s.hunger}<Bar v={s.hunger} color="bg-sky-500" /></div>
    </div>
    {s.message && <p className="mt-2 rounded-lg bg-red-50 p-2 text-[11px] font-bold text-red-700">{s.message}</p>}
  </Card>;
}

/* ---------------------------------------------------------------- STREETS */
export function StreetsApp() {
  const { data: s, act, busy } = useRp<any>("rp_status", undefined, 5000);
  const { data: crimes } = useRp<any[]>("crime_catalog");
  const [tab, setTab] = useState("crime");
  const [res, setRes] = useState<any>(null);
  const isCop = s?.role?.role === "police" || s?.is_admin;
  const jailed = (s?.jail_seconds ?? 0) > 0;
  if (!s) return <p className="p-6 text-center text-xs text-black/50">Loading…</p>;
  return <div className="pb-8">
    <Tabs value={tab} onChange={setTab} tabs={[["crime", "Street life"], ...(isCop ? [["police", "Police desk"] as [string, string]] : []), ["report", "Report"]]} />
    <div className="space-y-3 px-3">
      <StatusStrip s={s} />
      {jailed && <Card className="border-2 border-red-500">
        <b className="text-red-600">🚔 You are in jail</b>
        <p className="text-xs text-black/60">Time left {mins(s.jail_seconds)}. Options to get out early:</p>
        <div className="mt-2 grid grid-cols-1 gap-2">
          <Btn tone="blue" disabled={busy} onClick={() => void act("bail_pay", {}, "Bail paid — you are free")}>Pay bail {naira(s.bail)}</Btn>
          <Btn tone="gray" disabled={busy} onClick={() => void act("community_service", {}, "Community service done")}>Do community service (cuts time)</Btn>
          <Btn tone="amber" disabled={busy} onClick={() => void act("crime_bribe", {}, undefined).then(r => r && setRes(r))}>Bribe the guard (risky)</Btn>
        </div>
      </Card>}
      {tab === "crime" && !jailed && <>
        {res && <Card className={res.caught ? "bg-red-50" : "bg-emerald-50"}><b className="text-sm">{res.caught ? "🚨 Busted!" : "✅ Got away"}</b><p className="text-xs">{res.message}</p></Card>}
        <H>Hustle the dark side (wanted: {s.wanted}/5)</H>
        {(crimes ?? []).map((c: any) => <Card key={c.kind}>
          <div className="flex items-start gap-2"><span className="text-2xl">{c.icon}</span>
            <div className="min-w-0 flex-1"><b className="text-sm">{c.label}</b><p className="text-[11px] text-black/55">{c.descr}</p>
              <p className="mt-1 text-[10px] font-bold text-black/45">Reward {naira(c.reward_min)}–{naira(c.reward_max)} · Risk ~{c.risk}% · Fine {naira(c.fine)}{c.need_license ? " · needs " + c.need_license + " licence" : ""}</p></div>
            <Btn tone="red" disabled={busy} onClick={() => void act("crime_commit", { _kind: c.kind }).then(r => r && setRes(r))}>Do it</Btn></div>
        </Card>)}
        <p className="px-1 text-[10px] text-black/40">No weapons here. Crime is street hustle: the higher your wanted level, the more likely police catch you. It cools off with time.</p>
      </>}
      {tab === "police" && isCop && <PoliceDesk />}
      {tab === "report" && <ReportTab />}
    </div>
  </div>;
}

function ReportTab() {
  const { act, busy } = useRp<any>("rp_status");
  const [who, setWho] = useState<any>(null); const [d, setD] = useState("");
  return <Card><H>Report a crime to the police</H>
    <PlayerPick onPick={setWho} label="Suspect username" />
    {who && <p className="mt-1 text-xs font-bold">Suspect: {who.name}</p>}
    <Inp className="mt-2" placeholder="What happened?" value={d} onChange={e => setD(e.target.value)} />
    <Btn className="mt-2 w-full" tone="blue" disabled={busy || !who} onClick={() => void act("police_report", { _target: who.id, _desc: d }, "Report filed").then(() => setD(""))}>File report</Btn>
    <p className="mt-1 text-[10px] text-black/40">False reports waste officers' time — only report real incidents.</p></Card>;
}

function PoliceDesk() {
  const { data: wanted, act, busy, load } = useRp<any[]>("police_wanted_list", undefined, 8000);
  const { data: here } = useRp<any[]>("rp_players_here", undefined, 8000);
  const [fine, setFine] = useState("20000"); const [jail, setJail] = useState("10");
  return <div className="space-y-3">
    <Card><H>Patrol</H><Btn className="w-full" tone="blue" disabled={busy} onClick={() => void act("police_patrol", {}).then(r => r?.message && alert(r.message))}>Go on patrol (earn pay + points)</Btn></Card>
    <Card><H>Wanted list</H>
      {(wanted ?? []).length === 0 && <p className="text-xs text-black/40">Nobody is wanted right now.</p>}
      {(wanted ?? []).map((w: any) => <div key={w.id} className="flex items-center justify-between border-b border-black/5 py-1.5 text-xs last:border-0"><div><b>{w.name}</b><div className="text-[10px] text-black/45">{w.location}{w.same_place ? " · HERE" : ""}</div></div><Stars n={w.wanted} /></div>)}
      <button className="mt-1 text-[10px] font-bold text-indigo-600" onClick={load}>Refresh</button></Card>
    <Card><H>People here with you</H>
      <div className="mb-2 grid grid-cols-2 gap-2"><Inp inputMode="numeric" value={fine} onChange={e => setFine(e.target.value.replace(/\D/g, ""))} placeholder="Fine ₦" /><Inp inputMode="numeric" value={jail} onChange={e => setJail(e.target.value.replace(/\D/g, ""))} placeholder="Jail minutes" /></div>
      {(here ?? []).length === 0 && <p className="text-xs text-black/40">No one else is in this place.</p>}
      {(here ?? []).map((p: any) => <div key={p.id} className="border-b border-black/5 py-2 text-xs last:border-0"><div className="flex justify-between"><b>{p.name}{p.role ? " · " + p.role : ""}</b><Stars n={p.wanted} /></div>
        <div className="mt-1 flex gap-2"><Btn tone="amber" disabled={busy} onClick={() => void act("police_fine", { _target: p.id, _amount: Number(fine), _reason: "Police fine" }, "Fine issued")}>Fine</Btn>
          <Btn tone="red" disabled={busy} onClick={() => void act("police_arrest", { _target: p.id, _minutes: Number(jail), _reason: "Arrested" }, "Arrested")}>Arrest</Btn>
          {p.jailed && <Btn tone="gray" disabled={busy} onClick={() => void act("police_release", { _target: p.id }, "Released")}>Release</Btn>}</div></div>)}
    </Card>
  </div>;
}

/* ----------------------------------------------------------------- HEALTH */
export function HealthApp() {
  const { data: s, act: actS } = useRp<any>("rp_status", undefined, 6000);
  const { data: menu, act } = useRp<any>("hospital_menu");
  const { data: here } = useRp<any[]>("rp_players_here", undefined, 8000);
  const [tab, setTab] = useState("mch");
  const isDoc = s?.role?.role === "medical" && s?.role?.rank >= 1;
  const run = async (f: string, a: any, ok: string) => { await act(f, a, ok); await actS("rp_status"); };
  if (!s || !menu) return <p className="p-6 text-center text-xs text-black/50">Loading…</p>;
  return <div className="pb-8"><Tabs value={tab} onChange={setTab} tabs={[["mch", "City Health"], ["me", "Hospital"], ["pharm", "Pharmacy"], ...(isDoc ? [["doc", "Doctor desk"] as [string, string]] : [])]} />
    <div className="space-y-3 px-3"><StatusStrip s={s} />
      {tab === "mch" && <HospitalPanel embedded />}
      {tab === "me" && <>
        {menu.free && <Card className="bg-emerald-50 text-xs font-bold text-emerald-700">🎉 Free healthcare is active — all hospital services are free!</Card>}
        <p className="px-1 text-[10px] text-black/45">You must be at Michael Hospital to be treated.</p>
        {menu.items.map((i: any) => <Card key={i.id}><div className="flex items-center justify-between"><div><b className="text-sm">{i.name}</b><p className="text-[11px] text-black/55">{i.desc}</p></div><Btn disabled={s.health >= 100 && i.id === "checkup"} onClick={() => void run("hospital_treat", { _service: i.id }, i.name + " done")}>{naira(i.price)}</Btn></div></Card>)}
        <Card><div className="flex items-center justify-between"><div><b className="text-sm">Health insurance</b><p className="text-[11px] text-black/55">{menu.insured ? "Active — 50% off treatment" : "Half-price treatment for a week"}</p></div><Btn tone="blue" disabled={menu.insured} onClick={() => void run("hospital_insure", {}, "Insured")}>{naira(menu.insurance_price)}</Btn></div></Card>
        <Card><b className="text-sm">🚑 Emergency</b><p className="text-[11px] text-black/55">Collapsed? Get emergency care anywhere (billed after).</p><Btn className="mt-2" tone="red" onClick={() => void run("hospital_emergency", {}, "Emergency care given")}>Call ambulance</Btn></Card>
      </>}
      {tab === "pharm" && <>
        <p className="px-1 text-[10px] text-black/45">You must be at the Pharmacy to buy.</p>
        {[["paracetamol", "Paracetamol", "+5 health", 1200], ["malaria", "Malaria treatment", "+20 health", 5500], ["firstaid", "First-aid kit", "+10 health", 2500], ["vitamins", "Vitamins", "+10 energy", 3000], ["energy", "Energy drink", "+25 energy", 4000]].map(([id, n, d, p]) =>
          <Card key={id as string}><div className="flex items-center justify-between"><div><b className="text-sm">{n}</b><p className="text-[11px] text-black/55">{d}</p></div><Btn onClick={() => void run("pharmacy_buy", { _item: id }, "Bought " + n)}>{naira(p as number)}</Btn></div></Card>)}
      </>}
      {tab === "doc" && <Card><H>Treat patients here with you</H>
        {(here ?? []).length === 0 && <p className="text-xs text-black/40">No patients here.</p>}
        {(here ?? []).map((p: any) => <div key={p.id} className="border-b border-black/5 py-2 text-xs last:border-0"><b>{p.name}</b> <span className="text-black/45">health {p.health}</span>
          <div className="mt-1 flex gap-2">{[["checkup", "Check-up"], ["treatment", "Treat"], ["surgery", "Surgery"]].map(([id, l]) => <Btn key={id} tone="blue" onClick={() => void run("doctor_treat", { _target: p.id, _service: id }, "Treated " + p.name)}>{l}</Btn>)}</div></div>)}</Card>}
    </div></div>;
}

/* ----------------------------------------------------------------- COURTS */
export function CourtsApp() {
  const { data: s } = useRp<any>("rp_status", undefined, 10000);
  const { data: cases, act, busy } = useRp<any[]>("case_mine", undefined, 8000);
  const { data: lawyers } = useRp<any[]>("lawyers_list");
  const [tab, setTab] = useState("mine");
  const isJudge = s?.role?.role === "judge" || s?.offices?.some((o: any) => o.code === "chief_judge") || s?.is_admin;
  return <div className="pb-8"><Tabs value={tab} onChange={setTab} tabs={[["mine", "My cases"], ["law", "Lawyers"], ...(isJudge ? [["bench", "Judge's bench"] as [string, string]] : [])]} />
    <div className="space-y-3 px-3">
      {tab === "mine" && <>{(cases ?? []).length === 0 && <Card className="text-xs text-black/50">You have no court cases. Stay out of trouble! ⚖️</Card>}
        {(cases ?? []).map((c: any) => <Card key={c.id}><div className="flex justify-between"><b className="text-sm">{c.title}</b><span className="rounded-full bg-black/10 px-2 text-[10px] font-black uppercase">{c.status}</span></div>
          <p className="text-[11px] text-black/55">Fine {naira(c.fine)} · Jail {c.jail_minutes} min{c.lawyer ? " · Lawyer " + c.lawyer : ""}</p>{c.verdict && <p className="text-[11px] font-bold">Verdict: {c.verdict}</p>}
          {["open", "hearing"].includes(c.status) && <div className="mt-2 flex flex-wrap gap-2">
            <Btn disabled={busy} onClick={() => void act("case_pay", { _id: c.id }, "Fine paid")}>Pay fine</Btn>
            <Btn tone="blue" disabled={busy} onClick={() => void act("case_plea", { _id: c.id }, "Plea entered")}>Plead guilty (reduced)</Btn></div>}</Card>)}</>}
      {tab === "law" && <>{(lawyers ?? []).length === 0 && <Card className="text-xs text-black/50">No lawyers available yet. Players can join the legal profession in City Services.</Card>}
        {(lawyers ?? []).map((l: any) => <Card key={l.id}><div className="flex items-center justify-between"><div><b className="text-sm">{l.name}</b><p className="text-[11px] text-black/50">{l.title} · fee {naira(l.fee)}</p></div></div>
          {(cases ?? []).filter((c: any) => ["open", "hearing"].includes(c.status) && !c.lawyer).map((c: any) => <Btn key={c.id} className="mt-2 mr-2" tone="blue" disabled={busy} onClick={() => void act("case_hire_lawyer", { _id: c.id, _lawyer: l.id }, "Lawyer hired")}>Hire for “{c.title}”</Btn>)}</Card>)}</>}
      {tab === "bench" && isJudge && <Bench />}
    </div></div>;
}
function Bench() {
  const { data: docket, act, busy } = useRp<any[]>("judge_cases", undefined, 8000);
  const [fine, setFine] = useState("50000"); const [jail, setJail] = useState("10");
  return <><Card><H>Sentence settings</H><div className="grid grid-cols-2 gap-2"><Inp inputMode="numeric" value={fine} onChange={e => setFine(e.target.value.replace(/\D/g, ""))} placeholder="Fine ₦" /><Inp inputMode="numeric" value={jail} onChange={e => setJail(e.target.value.replace(/\D/g, ""))} placeholder="Jail min" /></div></Card>
    {(docket ?? []).length === 0 && <Card className="text-xs text-black/50">The docket is empty.</Card>}
    {(docket ?? []).map((c: any) => <Card key={c.id}><b className="text-sm">{c.title}</b><p className="text-[11px] text-black/55">Defendant {c.defendant}{c.lawyer ? " · counsel " + c.lawyer : ""}</p>
      <div className="mt-2 flex gap-2"><Btn tone="red" disabled={busy} onClick={() => void act("judge_rule", { _id: c.id, _verdict: "convict", _fine: Number(fine), _jail: Number(jail) }, "Convicted")}>Convict</Btn><Btn tone="green" disabled={busy} onClick={() => void act("judge_rule", { _id: c.id, _verdict: "dismiss", _fine: 0, _jail: 0 }, "Dismissed")}>Dismiss</Btn></div></Card>)}</>;
}

/* ---------------------------------------------------------- CITY SERVICES */
export function CityServicesApp() {
  const { data: s, act, busy } = useRp<any>("rp_status", undefined, 6000);
  const { data: defs } = useRp<any[]>("role_defs");
  const [tab, setTab] = useState("id");
  if (!s) return <p className="p-6 text-center text-xs text-black/50">Loading…</p>;
  const roles = Array.from(new Set((defs ?? []).map((d: any) => d.role)));
  const first = (r: string) => (defs ?? []).filter((d: any) => d.role === r).sort((a: any, b: any) => a.rank_level - b.rank_level)[0];
  const lic = (k: string) => (s.licenses ?? []).includes(k);
  return <div className="pb-8"><Tabs value={tab} onChange={setTab} tabs={[["id", "ID & licences"], ["jobs", "Careers"], ["school", "School"]]} />
    <div className="space-y-3 px-3"><StatusStrip s={s} />
      {tab === "id" && <>
        <Card className="bg-gradient-to-br from-emerald-700 to-emerald-900 text-white"><div className="text-[10px] font-bold uppercase tracking-widest text-white/60">Federal Republic · Michael City</div><div className="mt-1 text-lg font-black">NATIONAL ID</div><div className="mt-2 font-mono text-sm tracking-widest">{s.national_id}</div>
          <div className="mt-2 text-[10px] text-white/70">Licences: {(s.licenses ?? []).join(", ") || "none"}</div></Card>
        <p className="px-1 text-[10px] text-black/45">Visit the License Center in town to buy licences.</p>
        {[["driver", "Driver's licence", 25000, "Legal street racing & driving"], ["business", "Business permit", 75000, "Required to run a company"], ["hawker", "Hawker permit", 5000, "Sell on the road legally"], ["voter_card", "Voter's card", 0, "Free — required to vote"]].map(([k, n, p, d]) =>
          <Card key={k as string}><div className="flex items-center justify-between"><div><b className="text-sm">{n}</b><p className="text-[11px] text-black/55">{d}</p></div>{lic(k as string) ? <span className="text-xs font-black text-emerald-600">✓ Owned</span> : <Btn disabled={busy} onClick={() => void act("license_buy", { _kind: k }, n + " issued")}>{(p as number) ? naira(p as number) : "Free"}</Btn>}</div></Card>)}</>}
      {tab === "jobs" && <>
        {s.role ? <Card><b className="text-sm">{s.role.title}</b><p className="text-[11px] text-black/55 capitalize">{s.role.role} · rank {s.role.rank} · {s.role.points} points{s.role.next_points ? " / " + s.role.next_points + " for promotion" : ""}</p><p className="text-xs font-bold">Salary {naira(s.role.salary)} every 30 min</p>
          <Btn className="mt-2" tone="gray" onClick={() => void act("role_quit", {}, "You resigned")}>Quit this career</Btn></Card> : <p className="px-1 text-[11px] text-black/50">You have no career yet. Pick one — you earn points by doing the job and get promoted automatically.</p>}
        <Card><div className="flex items-center justify-between"><div><b className="text-sm">Salary</b><p className="text-[11px] text-black/55">Unclaimed pay from your career & government offices</p></div><Btn disabled={busy || !s.claimable} onClick={() => void act("role_claim_salary", {}, "Salary claimed")}>{naira(s.claimable)}</Btn></div></Card>
        {(s.offices ?? []).map((o: any) => <Card key={o.code}><b className="text-sm">🏛️ {o.title}</b><p className="text-[11px] text-black/55">Salary {naira(o.salary)}</p></Card>)}
        {roles.map(r => { const d = first(r as string); if (!d || ["judge", "inec"].includes(r as string)) return null; return <Card key={r as string}><div className="flex items-center justify-between"><div><b className="text-sm capitalize">{r as string}</b><p className="text-[11px] text-black/55">Start as {d.title} · {naira(d.salary)}</p></div><Btn tone="blue" disabled={busy || s.role?.role === r} onClick={() => void act("role_apply", { _role: r }, "You are now " + d.title)}>Join</Btn></div></Card>; })}
        <p className="px-1 text-[10px] text-black/40">Judges and INEC officers are appointed by the government.</p></>}
      {tab === "school" && <>
        <p className="px-1 text-[10px] text-black/45">Go to Michael University to attend. Level {s.school_level} · {s.school_points} study points.</p>
        {[["class", "Attend class", "+corporate skill"], ["library", "Library study", "+tech skill"], ["sports", "Sports day", "+health, +clout"], ["debate", "Debate club", "+hustle & clout"], ["exam", "Sit exam (needs 10 points)", "Level up, certificate"]].map(([k, n, d]) =>
          <Card key={k}><div className="flex items-center justify-between"><div><b className="text-sm">{n}</b><p className="text-[11px] text-black/55">{d}</p></div><Btn disabled={busy} onClick={() => void act("school_do", { _kind: k }, n + " done")}>Go</Btn></div></Card>)}</>}
    </div></div>;
}
