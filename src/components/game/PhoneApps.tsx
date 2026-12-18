import { SpendHistory } from "./SpendHistory";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { COMPANY_INDUSTRIES, achievementsList, affinityLabel, bankOverview, bankSavingsMove, companyCash, companyCollect, companyFound, companyHire, companyLeaveOrFire, companyRespondInvite, companyStatus, companyUpgrade, gameState, gameSubmit, loadSettings, relEnd, relHangout, relList, relRequest, relRespond, saveSettings, storeCatalog, type Achievement, type BankOverview, type CompanyStatus, type GameState, type PhoneSettings, type Relationship, type StoreItem } from "@/lib/phoneApps";
import { supabase } from "@/integrations/supabase/client";
import { clearGuest } from "@/lib/guest";
import { buyLagosItem } from "@/lib/lagosHustle";

const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
const card = "rounded-2xl bg-white p-3 shadow-sm";
const primary = "rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-black text-white disabled:opacity-40";
const soft = "rounded-xl bg-black/5 px-3 py-2.5 text-xs font-bold disabled:opacity-40";
const input = "w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500";
const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
const Section = ({ title, children }: { title: string; children: ReactNode }) => <section className="space-y-2"><h3 className="px-1 text-[10px] font-black uppercase tracking-wider text-black/45">{title}</h3>{children}</section>;

/* ============================== GAMES ============================== */
const TRIVIA = [
  { q: "Which city was Nigeria's capital before Abuja?", o: ["Kano", "Lagos", "Ibadan", "Enugu"], a: 1 },
  { q: "What is the Nigerian currency called?", o: ["Cedi", "Rand", "Naira", "Shilling"], a: 2 },
  { q: "Jollof rice is mainly cooked with tomato, pepper and…", o: ["Rice stock only", "Palm wine", "Yam flour", "Plantain"], a: 0 },
  { q: "Which river meets the Benue at Lokoja?", o: ["Niger", "Congo", "Nile", "Volta"], a: 0 },
  { q: "How many states does Nigeria have?", o: ["30", "36", "40", "24"], a: 1 },
  { q: "Which animal appears on Nigeria's coat of arms?", o: ["Lion", "Elephant", "Horse", "Leopard"], a: 2 },
  { q: "The Lagos–Ibadan rail line is a…", o: ["Standard-gauge railway", "Cable car", "Tram", "Monorail"], a: 0 },
  { q: "In what year did Nigeria gain independence?", o: ["1957", "1960", "1963", "1966"], a: 1 },
];
const EMOJI = ["🍛", "🚕", "⚽", "🎧", "🌴", "📱"];
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j]!, b[i]!]; } return b; };

function Reaction({ done }: { done: (score: number) => void }) {
  const [phase, setPhase] = useState<"wait" | "go" | "early">("wait");
  const t0 = useRef(0), timer = useRef<number | undefined>(undefined);
  useEffect(() => { timer.current = window.setTimeout(() => { t0.current = performance.now(); setPhase("go"); }, 1500 + Math.random() * 2500); return () => window.clearTimeout(timer.current); }, []);
  const tap = () => {
    if (phase === "wait") { window.clearTimeout(timer.current); setPhase("early"); done(0); return; }
    if (phase === "go") { const ms = performance.now() - t0.current; done(Math.max(0, Math.min(100, 100 - (ms - 200) / 5))); }
  };
  return <button onClick={tap} className={"grid h-64 w-full place-items-center rounded-3xl text-2xl font-black text-white " + (phase === "go" ? "bg-emerald-500" : phase === "early" ? "bg-red-500" : "bg-slate-700")}>{phase === "wait" ? "Wait for green…" : phase === "go" ? "TAP NOW!" : "Too early!"}</button>;
}
function Memory({ done }: { done: (score: number) => void }) {
  const [deck] = useState(() => shuffle([...EMOJI, ...EMOJI]));
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const flip = (i: number) => {
    if (open.length === 2 || open.includes(i) || matched.includes(i)) return;
    const next = [...open, i]; setOpen(next);
    if (next.length === 2) {
      setMoves(m => m + 1);
      window.setTimeout(() => {
        if (deck[next[0]!] === deck[next[1]!]) { const m = [...matched, ...next]; setMatched(m); if (m.length === deck.length) done(Math.max(0, 100 - (moves + 1 - 6) * 9)); }
        setOpen([]);
      }, 650);
    }
  };
  return <div><p className="mb-2 text-center text-xs text-black/50">Moves: {moves}. Fewer moves, bigger reward.</p><div className="grid grid-cols-4 gap-2">{deck.map((e, i) => <button key={i} onClick={() => flip(i)} className={"grid aspect-square place-items-center rounded-xl text-2xl " + (open.includes(i) || matched.includes(i) ? "bg-white shadow" : "bg-emerald-600")}>{open.includes(i) || matched.includes(i) ? e : ""}</button>)}</div></div>;
}
function Trivia({ done }: { done: (score: number) => void }) {
  const [qs] = useState(() => shuffle(TRIVIA).slice(0, 5));
  const [i, setI] = useState(0), [right, setRight] = useState(0), [picked, setPicked] = useState<number | null>(null);
  const pick = (o: number) => {
    if (picked !== null) return;
    setPicked(o); const ok = o === qs[i]!.a, r = right + (ok ? 1 : 0); if (ok) setRight(r);
    window.setTimeout(() => { if (i === 4) done(r * 20); else { setI(i + 1); setPicked(null); } }, 700);
  };
  const q = qs[i]!;
  return <div className="space-y-2"><p className="text-[11px] font-bold text-black/50">Question {i + 1} of 5</p><p className="text-sm font-black">{q.q}</p>{q.o.map((o, k) => <button key={k} onClick={() => pick(k)} className={"w-full rounded-xl px-3 py-2.5 text-left text-xs font-bold " + (picked === null ? "bg-white shadow-sm" : k === q.a ? "bg-emerald-500 text-white" : k === picked ? "bg-red-500 text-white" : "bg-white/60")}>{o}</button>)}</div>;
}
function QuickMath({ done }: { done: (score: number) => void }) {
  const mk = () => { const a = 6 + Math.floor(Math.random() * 40), b = 3 + Math.floor(Math.random() * 12), op = Math.random() < .5 ? "+" : Math.random() < .5 ? "−" : "×"; return { t: `${a} ${op} ${b}`, a: op === "+" ? a + b : op === "−" ? a - b : a * b }; };
  const [qs] = useState(() => Array.from({ length: 5 }, mk));
  const [i, setI] = useState(0), [right, setRight] = useState(0), [val, setVal] = useState(""), [left, setLeft] = useState(40);
  const fin = useRef(false);
  useEffect(() => { const t = window.setInterval(() => setLeft(l => l - 1), 1000); return () => window.clearInterval(t); }, []);
  useEffect(() => { if (left <= 0 && !fin.current) { fin.current = true; done((right / 5) * 100); } }, [left, right, done]);
  const submit = () => {
    const ok = Number(val) === qs[i]!.a, r = right + (ok ? 1 : 0); setRight(r); setVal("");
    if (i === 4) { fin.current = true; done((r / 5) * 100); } else setI(i + 1);
  };
  return <div className="space-y-3 text-center"><p className="text-[11px] font-bold text-black/50">{left}s left · {i + 1}/5</p><p className="text-4xl font-black">{qs[i]!.t}</p><input autoFocus inputMode="numeric" value={val} onChange={e => setVal(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && val !== "") submit(); }} className={input + " text-center text-xl"} placeholder="Answer" /><button disabled={val === ""} onClick={submit} className={primary + " w-full"}>Submit</button></div>;
}
const GAME_LIST = [
  { id: "reaction", name: "Reaction Tap", icon: "⚡", blurb: "Tap the instant it turns green.", max: 800 },
  { id: "memory", name: "Match Pairs", icon: "🃏", blurb: "Find all six pairs in few moves.", max: 1200 },
  { id: "trivia", name: "Naija Trivia", icon: "🇳🇬", blurb: "Five questions about Nigeria.", max: 1500 },
  { id: "math", name: "Quick Math", icon: "➗", blurb: "Five sums in 40 seconds.", max: 1000 },
] as const;

export function GamesApp({ onChanged }: { onChanged?: () => void }) {
  const [st, setSt] = useState<GameState | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<{ score: number; reward?: number; error?: string; capped?: boolean } | null>(null);
  const refresh = useCallback(() => { void gameState().then(setSt).catch(e => toast.error(errMsg(e))); }, []);
  useEffect(refresh, [refresh]);
  const finish = useCallback(async (score: number) => {
    const g = playing!; setPlaying(null);
    try { const r = await gameSubmit(g, score); setOutcome({ score, reward: r.reward, capped: r.capped }); onChanged?.(); } catch (e) { setOutcome({ score, error: errMsg(e) }); }
    refresh();
  }, [playing, onChanged, refresh]);
  if (outcome) return <div className="space-y-3 p-4 text-center"><div className="text-5xl">{outcome.error ? "⏳" : (outcome.reward ?? 0) > 0 ? "🎉" : "😅"}</div><b className="block text-lg">Score {Math.round(outcome.score)}/100</b>{outcome.error ? <p className="text-xs text-red-600">{outcome.error}</p> : <p className="text-sm font-black text-emerald-700">+{naira(outcome.reward ?? 0)}{outcome.capped ? " (daily cap reached)" : ""}</p>}<button className={primary + " w-full"} onClick={() => setOutcome(null)}>Back to games</button></div>;
  if (playing) {
    const g = GAME_LIST.find(x => x.id === playing)!;
    return <div className="space-y-3 p-4"><div className="flex items-center justify-between"><b>{g.icon} {g.name}</b><button className="text-xs font-bold text-black/50" onClick={() => setPlaying(null)}>Quit</button></div>
      {playing === "reaction" && <Reaction done={finish} />}{playing === "memory" && <Memory done={finish} />}{playing === "trivia" && <Trivia done={finish} />}{playing === "math" && <QuickMath done={finish} />}</div>;
  }
  return <div className="space-y-3 p-3">
    <div className={card + " flex items-center justify-between text-xs"}><span>Earned today</span><b className="text-emerald-700">{naira(st?.today ?? 0)} / {naira(st?.daily_cap ?? 15000)}</b></div>
    {GAME_LIST.map(g => { const s = st?.games.find(x => x.game === g.id); return <button key={g.id} onClick={() => setPlaying(g.id)} className={card + " flex w-full items-center gap-3 text-left"}>
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-100 text-2xl">{g.icon}</span>
      <span className="min-w-0 flex-1"><b className="block text-sm">{g.name}</b><span className="text-[11px] text-black/50">{g.blurb}</span><span className="block text-[10px] text-black/40">Up to {naira(g.max)} · {s ? `${s.plays} plays · best ${s.best}` : "not played yet"}</span></span></button>; })}
    <p className="px-1 text-[10px] text-black/40">Each game has a 90-second cooldown and rewards stop at the daily cap.</p>
  </div>;
}

/* ============================== ACHIEVEMENTS ============================== */
export function AchievementsApp({ onChanged }: { onChanged?: () => void }) {
  const [list, setList] = useState<Achievement[] | null>(null);
  useEffect(() => { void achievementsList().then(l => { setList(l); onChanged?.(); }).catch(e => toast.error(errMsg(e))); }, [onChanged]);
  if (!list) return <p className="p-6 text-center text-xs text-black/40">Loading…</p>;
  const earned = list.filter(a => a.earned).length;
  return <div className="space-y-2 p-3"><div className={card + " text-center"}><b className="text-2xl">{earned}/{list.length}</b><p className="text-[11px] text-black/50">Achievements earned. Rewards are paid automatically when you earn them.</p></div>
    {list.map(a => <div key={a.key} className={card + " flex items-center gap-3 " + (a.earned ? "" : "opacity-60")}><span className="grid h-10 w-10 place-items-center rounded-full bg-amber-100 text-xl">{a.earned ? "🏆" : "🔒"}</span><div className="min-w-0 flex-1"><b className="block text-sm">{a.title}</b><span className="text-[11px] text-black/50">{a.description}</span></div><b className="text-xs text-emerald-700">{naira(a.reward)}</b></div>)}</div>;
}

/* ============================== RELATIONSHIPS ============================== */
export function RelationshipsApp({ onChanged }: { onChanged?: () => void }) {
  const [list, setList] = useState<Relationship[] | null>(null);
  const [user, setUser] = useState(""), [kind, setKind] = useState<"friend" | "dating">("friend"), [busy, setBusy] = useState(false);
  const refresh = useCallback(() => { void relList().then(setList).catch(e => toast.error(errMsg(e))); }, []);
  useEffect(refresh, [refresh]);
  const act = async (fn: () => Promise<unknown>, ok?: string) => { setBusy(true); try { const r = await fn() as any; toast.success(ok ?? r?.message ?? "Done"); onChanged?.(); refresh(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  const incoming = list?.filter(r => r.status === "pending" && r.incoming) ?? [], outgoing = list?.filter(r => r.status === "pending" && !r.incoming) ?? [], active = list?.filter(r => r.status === "active") ?? [];
  const partner = active.find(r => r.kind === "dating");
  return <div className="space-y-4 p-3">
    {partner && <div className="rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 p-4 text-white shadow"><div className="text-[10px] font-black uppercase tracking-wider text-white/70">In a relationship</div><b className="text-lg">❤️ {partner.other_name}</b><div className="text-[11px] text-white/80">{affinityLabel(partner.affinity)} · {partner.affinity} love points</div></div>}
    <Section title="Add someone"><div className={card + " space-y-2"}>
      <input className={input} placeholder="Their username" value={user} onChange={e => setUser(e.target.value)} />
      <div className="grid grid-cols-2 gap-2">{(["friend", "dating"] as const).map(k => <button key={k} onClick={() => setKind(k)} className={"rounded-xl px-3 py-2 text-xs font-black " + (kind === k ? "bg-emerald-600 text-white" : "bg-black/5")}>{k === "friend" ? "🤝 Friend" : "💕 Dating"}</button>)}</div>
      <button disabled={busy || !user.trim()} className={primary + " w-full"} onClick={() => act(async () => { const r = await relRequest(user, kind); setUser(""); return r; })}>Send request</button></div></Section>
    {incoming.length > 0 && <Section title="Requests for you">{incoming.map(r => <div key={r.id} className={card + " flex items-center gap-2"}><div className="min-w-0 flex-1"><b className="block truncate text-sm">{r.other_name}</b><span className="text-[11px] text-black/50">wants to be your {r.kind === "dating" ? "partner 💕" : "friend 🤝"}</span></div><button disabled={busy} className={primary} onClick={() => act(() => relRespond(r.id, true), "Accepted")}>Accept</button><button disabled={busy} className={soft} onClick={() => act(() => relRespond(r.id, false), "Declined")}>No</button></div>)}</Section>}
    <Section title="Friends & partners">{active.length === 0 && <p className="px-1 text-xs text-black/40">Nobody yet. Send a request above.</p>}
      {active.map(r => <div key={r.id} className={card + " space-y-2"}><div className="flex items-center gap-2"><span className="grid h-10 w-10 place-items-center rounded-full bg-emerald-100 text-lg">{r.kind === "dating" ? "💕" : "🤝"}</span><div className="min-w-0 flex-1"><b className="block truncate text-sm">{r.other_name}</b><span className="text-[11px] text-black/50">@{r.other_username} · {affinityLabel(r.affinity)} ({r.affinity})</span></div></div>
        <div className="grid grid-cols-2 gap-2"><button disabled={busy || !r.can_hangout} className={primary} onClick={() => act(() => relHangout(r.id))}>{r.can_hangout ? (r.kind === "dating" ? "Date night · ₦3,000" : "Hang out · ₦1,000") : `Again in ${Math.ceil(r.hangout_in / 60)} min`}</button><button disabled={busy} className={soft} onClick={() => { if (window.confirm("End this " + (r.kind === "dating" ? "relationship" : "friendship") + "?")) void act(() => relEnd(r.id), "Ended"); }}>{r.kind === "dating" ? "Break up" : "Unfriend"}</button></div></div>)}</Section>
    {outgoing.length > 0 && <Section title="Waiting for reply">{outgoing.map(r => <div key={r.id} className={card + " flex items-center gap-2 text-xs"}><span className="flex-1">{r.kind === "dating" ? "💕" : "🤝"} {r.other_name}</span><button disabled={busy} className={soft} onClick={() => act(() => relEnd(r.id), "Cancelled")}>Cancel</button></div>)}</Section>}
  </div>;
}

/* ============================== COMPANIES ============================== */
const fmtCountdown = (s: number) => s <= 0 ? "Ready" : s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m` : `${Math.max(1, Math.ceil(s / 60))}m`;
export function CompaniesApp({ onChanged }: { onChanged?: () => void }) {
  const [st, setSt] = useState<CompanyStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState(""), [industry, setIndustry] = useState(COMPANY_INDUSTRIES[0]!);
  const [amt, setAmt] = useState(""), [hireUser, setHireUser] = useState(""), [salary, setSalary] = useState("5000"), [role, setRole] = useState("Staff");
  const refresh = useCallback(() => { void companyStatus().then(setSt).catch(e => toast.error(errMsg(e))); }, []);
  useEffect(refresh, [refresh]);
  const act = async (fn: () => Promise<unknown>, ok?: (r: any) => string) => { setBusy(true); try { const r = await fn(); const m = ok?.(r) ?? (r as any)?.message; if (m) toast.success(m); onChanged?.(); refresh(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  if (!st) return <p className="p-6 text-center text-xs text-black/40">Loading…</p>;
  if (!st.has_company) return <div className="space-y-3 p-3">
    {st.invites.map(i => <div key={i.company_id} className={card + " flex items-center gap-2"}><div className="min-w-0 flex-1"><b className="block truncate text-sm">{i.name}</b><span className="text-[11px] text-black/50">Job offer: {i.role} · {naira(i.salary)} per payroll</span></div><button disabled={busy} className={primary} onClick={() => act(() => companyRespondInvite(i.company_id, true), () => "You joined the company")}>Join</button><button disabled={busy} className={soft} onClick={() => act(() => companyRespondInvite(i.company_id, false))}>No</button></div>)}
    <div className={card + " space-y-2"}><b className="text-sm">Start your own company</b><p className="text-[11px] text-black/50">Founding costs {naira(st.founding_cost ?? 50000)}. Collect revenue every 6 hours, hire other players, and upgrade as you grow. Accounting graduates pay less tax.</p>
      <input className={input} placeholder="Company name (3–24 characters)" maxLength={24} value={name} onChange={e => setName(e.target.value)} />
      <select className={input} value={industry} onChange={e => setIndustry(e.target.value)}>{COMPANY_INDUSTRIES.map(i => <option key={i}>{i}</option>)}</select>
      <button disabled={busy || name.trim().length < 3} className={primary + " w-full"} onClick={() => act(() => companyFound(name, industry), () => "Company founded!")}>Found company</button></div></div>;
  const owner = !!st.is_owner;
  return <div className="space-y-3 p-3">
    <div className="rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950 p-4 text-white shadow"><div className="text-[10px] font-black uppercase tracking-wider text-white/60">{st.industry} · Level {st.level}/5</div><b className="text-xl">{st.name}</b><div className="mt-1 text-[11px] text-white/70">Owner: {st.owner_name}</div><div className="mt-3 text-[10px] text-white/60">Company funds</div><div className="text-2xl font-black text-emerald-300">{naira(st.funds ?? 0)}</div></div>
    {owner && <div className={card + " space-y-2"}><div className="flex justify-between text-xs"><span>Next revenue</span><b>{fmtCountdown(st.collect_in ?? 0)}</b></div><div className="flex justify-between text-[11px] text-black/50"><span>Projected after {Math.round((st.tax_rate ?? .1) * 100)}% tax</span><span>{naira(st.projected_net ?? 0)}</span></div>
      <button disabled={busy || (st.collect_in ?? 1) > 0} className={primary + " w-full"} onClick={() => act(() => companyCollect(), (r: any) => `Collected ${naira(r.net)} (tax ${naira(r.tax)}, salaries ${naira(r.salaries_paid)})`)}>Collect revenue & pay staff</button>
      {st.upgrade_cost != null && <button disabled={busy} className={soft + " w-full"} onClick={() => act(() => companyUpgrade(), () => "Company upgraded!")}>Upgrade to level {(st.level ?? 1) + 1} · {naira(st.upgrade_cost)} from funds</button>}</div>}
    {owner && <div className={card + " space-y-2"}><b className="text-sm">Funds</b><input className={input} inputMode="numeric" placeholder="Amount" value={amt} onChange={e => setAmt(e.target.value.replace(/\D/g, ""))} /><div className="grid grid-cols-2 gap-2"><button disabled={busy || !amt} className={primary} onClick={() => act(() => companyCash(Number(amt), true), () => "Deposited")}>Deposit</button><button disabled={busy || !amt} className={soft} onClick={() => act(() => companyCash(Number(amt), false), () => "Withdrawn")}>Withdraw</button></div></div>}
    <Section title={`Team (${st.members?.filter(m => m.status === "active").length ?? 0}/${st.max_members})`}>
      {(st.members ?? []).map(m => <div key={m.player_id} className={card + " flex items-center gap-2"}><div className="min-w-0 flex-1"><b className="block truncate text-sm">{m.name}</b><span className="text-[11px] text-black/50">{m.role} · {naira(m.salary)} per payroll{m.status === "pending" ? " · invited" : ""}</span></div>{owner && <button disabled={busy} className={soft} onClick={() => act(() => companyLeaveOrFire(m.player_id), () => "Removed")}>Remove</button>}</div>)}
      {!owner && <button disabled={busy} className={soft + " w-full"} onClick={() => { if (window.confirm("Leave this company?")) void act(() => companyLeaveOrFire(), () => "You left the company"); }}>Leave company</button>}
      {owner && <div className={card + " space-y-2"}><b className="text-sm">Hire a player</b><input className={input} placeholder="Their username" value={hireUser} onChange={e => setHireUser(e.target.value)} /><div className="grid grid-cols-2 gap-2"><input className={input} placeholder="Role" maxLength={20} value={role} onChange={e => setRole(e.target.value)} /><input className={input} inputMode="numeric" placeholder="Salary" value={salary} onChange={e => setSalary(e.target.value.replace(/\D/g, ""))} /></div><button disabled={busy || !hireUser.trim()} className={primary + " w-full"} onClick={() => act(() => companyHire(hireUser, Number(salary || 0), role).then(r => { setHireUser(""); return r; }))}>Send job offer</button><p className="text-[10px] text-black/40">Salaries (max ₦20,000) are paid from company funds at each payroll.</p></div>}
    </Section>
  </div>;
}

/* ============================== STORES ============================== */
export function StoresApp({ balance, onChanged }: { balance: number; onChanged?: () => void }) {
  const [items, setItems] = useState<StoreItem[] | null>(null);
  const [q, setQ] = useState(""), [busy, setBusy] = useState("");
  useEffect(() => { void storeCatalog().then(setItems).catch(e => { toast.error(errMsg(e)); setItems([]); }); }, []);
  const buy = async (i: StoreItem) => { setBusy(i.item_id); try { await buyLagosItem(i.item_id, 0); toast.success(i.item_name + " bought. Check your inventory."); onChanged?.(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(""); } };
  const shown = (items ?? []).filter(i => (i.item_name + " " + (i.description ?? "")).toLowerCase().includes(q.toLowerCase()));
  return <div className="space-y-2 p-3"><div className="flex items-center justify-between px-1 text-[11px] text-black/50"><span>Balogun / Computer Village online</span><b className="text-emerald-700">{naira(balance)}</b></div>
    <input className={input} placeholder="Search items" value={q} onChange={e => setQ(e.target.value)} />
    {items === null && <p className="p-6 text-center text-xs text-black/40">Loading…</p>}
    {items && shown.length === 0 && <p className="p-6 text-center text-xs text-black/40">No items found.</p>}
    {shown.map(i => <div key={i.item_id} className={card + " flex items-center gap-3"}><div className="min-w-0 flex-1"><b className="block text-sm">{i.item_name}</b><span className="text-[11px] text-black/50">{i.description}</span></div><div className="text-right"><b className="block text-xs text-emerald-700">{naira(i.price)}</b><button disabled={!!busy || i.price > balance} className={primary + " mt-1"} onClick={() => buy(i)}>{busy === i.item_id ? "…" : i.price > balance ? "Too pricey" : "Buy"}</button></div></div>)}
    <p className="px-1 text-[10px] text-black/40">Visit the market in person to haggle for a discount.</p></div>;
}

/* ============================== SETTINGS ============================== */
type HudLayout = { identityX:number; identityY:number; walletX:number; walletY:number; quickX:number; quickY:number; joystickX:number; joystickY:number; actionsX:number; actionsY:number; mapX:number; mapY:number; locationX:number; locationY:number };
const HUD_LAYOUT_KEY = "oasis-city-hud-layout-v1";
const HUD_DEFAULT:HudLayout = {identityX:0,identityY:0,walletX:0,walletY:0,quickX:0,quickY:0,joystickX:0,joystickY:0,actionsX:0,actionsY:0,mapX:0,mapY:0,locationX:0,locationY:0};
function readHudLayout():HudLayout { try { const v=JSON.parse(localStorage.getItem(HUD_LAYOUT_KEY)||"{}"); return Object.fromEntries(Object.keys(HUD_DEFAULT).map(k=>[k,Math.max(-1000,Math.min(1000,Number(v[k]??0)||0))])) as HudLayout; } catch { return HUD_DEFAULT; } }
function writeHudLayout(v:HudLayout) { try { localStorage.setItem(HUD_LAYOUT_KEY,JSON.stringify(v)); window.dispatchEvent(new CustomEvent("oasis-hud-layout-changed",{detail:v})); } catch {/* device storage unavailable */} }

export function SettingsApp() {
  const [s, setS] = useState<PhoneSettings>(() => loadSettings());
  const [hud,setHud] = useState<HudLayout>(() => readHudLayout());
  const [hudEditor,setHudEditor] = useState(false);
  const setHudValues=(patch:Partial<HudLayout>)=>{const next={...hud,...patch};setHud(next);writeHudLayout(next);};
  const setHudValue=(key:keyof HudLayout,value:number)=>setHudValues({[key]:value});
  useEffect(()=>{
    if(!hudEditor)return;
    const groups=[
      {id:"identity",label:"Player profile",selector:".oasis-identity"},
      {id:"wallet",label:"Wallet & shortcuts",selector:".oasis-wallet"},
      {id:"quick",label:"Phone & bag",selector:".game-bottom-nav"},
      {id:"joystick",label:"Movement joystick",selector:".game-world-joystick"},
      {id:"actions",label:"Action buttons",selector:".game-world-actions"},
      {id:"map",label:"Minimap",selector:".game-minimap"},
      {id:"location",label:"Location label",selector:".game-location-sheet"},
    ];
    const cleanups:Array<()=>void>=[];
    const active=new Map<string,{pointer:number;x:number;y:number;startX:number;startY:number;target:HTMLElement}>();
    let current=readHudLayout();
    const apply=(id:string,x:number,y:number)=>{
      const nx=Math.round(Math.max(-window.innerWidth*.45,Math.min(window.innerWidth*.45,x)));
      const ny=Math.round(Math.max(-window.innerHeight*.45,Math.min(window.innerHeight*.45,y)));
      const next={...current,[id+"X"]:nx,[id+"Y"]:ny} as HudLayout;current=next;
      document.documentElement.style.setProperty("--hud-"+id+"-x",nx+"px");
      document.documentElement.style.setProperty("--hud-"+id+"-y",ny+"px");
      setHud(next);
    };
    document.body.classList.add("oasis-hud-editing");
    groups.forEach(group=>{
      document.querySelectorAll<HTMLElement>(group.selector).forEach(target=>{
        target.dataset.hudEditLabel=group.label;
        target.classList.add("oasis-hud-draggable");
        const down=(event:PointerEvent)=>{
          if(event.button!==0&&event.pointerType!=="touch")return;
          event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
          const id=group.id,old=active.get(id);
          if(old)return;
          const rect=target.getBoundingClientRect();
          active.set(id,{pointer:event.pointerId,x:event.clientX,y:event.clientY,startX:current[(id+"X") as keyof HudLayout] as number,startY:current[(id+"Y") as keyof HudLayout] as number,target});
          try{target.setPointerCapture(event.pointerId);}catch{}
          target.classList.add("oasis-hud-dragging");
        };
        const move=(event:PointerEvent)=>{
          const drag=active.get(group.id);if(!drag||drag.pointer!==event.pointerId)return;
          event.preventDefault();event.stopPropagation();
          apply(group.id,drag.startX+event.clientX-drag.x,drag.startY+event.clientY-drag.y);
        };
        const up=(event:PointerEvent)=>{
          const drag=active.get(group.id);if(!drag||drag.pointer!==event.pointerId)return;
          event.preventDefault();event.stopPropagation();active.delete(group.id);
          drag.target.classList.remove("oasis-hud-dragging");
          writeHudLayout(current);
        };
        target.addEventListener("pointerdown",down,true);
        target.addEventListener("pointermove",move,true);
        target.addEventListener("pointerup",up,true);
        target.addEventListener("pointercancel",up,true);
        cleanups.push(()=>{target.removeEventListener("pointerdown",down,true);target.removeEventListener("pointermove",move,true);target.removeEventListener("pointerup",up,true);target.removeEventListener("pointercancel",up,true);target.classList.remove("oasis-hud-draggable","oasis-hud-dragging");delete target.dataset.hudEditLabel;});
      });
    });
    return()=>{cleanups.forEach(fn=>fn());document.body.classList.remove("oasis-hud-editing");};
  },[hudEditor]);

  const set = (patch: Partial<PhoneSettings>) => { const n = { ...s, ...patch }; setS(n); saveSettings(n); };
  const Seg = <T extends string>({ value, options, onPick }: { value: T; options: { id: T; label: string }[]; onPick: (v: T) => void }) => <div className="flex gap-1 rounded-xl bg-black/5 p-1">{options.map(o => <button key={o.id} onClick={() => onPick(o.id)} className={"flex-1 rounded-lg px-2 py-1.5 text-[11px] font-black " + (value === o.id ? "bg-white shadow text-emerald-700" : "text-black/50")}>{o.label}</button>)}</div>;
  return <div className="space-y-4 p-3">
    <Section title="Graphics"><div className={card + " space-y-2"}><Seg value={s.graphics} options={[{ id: "auto", label: "Auto" }, { id: "lite", label: "Lite (faster)" }, { id: "high", label: "High" }]} onPick={v => set({ graphics: v })} /><p className="text-[10px] text-black/45">Lite turns off shadows and some detail for slower phones. Reopen the map to apply it.</p></div></Section>
    <Section title="Controls"><div className={card + " space-y-3"}><div><div className="mb-1 text-xs font-bold">Joystick size</div><Seg value={s.joystick} options={[{ id: "small", label: "Small" }, { id: "medium", label: "Medium" }, { id: "large", label: "Large" }]} onPick={v => set({ joystick: v })} /></div><div><div className="mb-1 text-xs font-bold">Camera inside buildings</div><Seg value={s.interiorView} options={[{ id: "third", label: "Third person" }, { id: "overview", label: "Overview" }]} onPick={v => set({ interiorView: v })} /></div></div></Section>
    <Section title="HUD layout"><div className={card+" space-y-3"}>
      <div className="rounded-xl bg-emerald-50 p-3"><b className="block text-xs text-emerald-900">Drag your HUD like Call of Duty</b><p className="mt-1 text-[10px] leading-relaxed text-emerald-900/70">Open the layout editor to see your real gameplay HUD. Touch and hold any highlighted control, drag it anywhere on screen, then release to save its position.</p></div>
      <button type="button" onClick={()=>setHudEditor(true)} className="w-full rounded-xl bg-emerald-600 py-3 text-xs font-black text-white shadow-lg shadow-emerald-600/20">Open HUD layout editor</button>
      <div className="flex items-center justify-between text-[10px] text-black/45"><span>Saved on this device</span><button type="button" onClick={()=>{setHud(HUD_DEFAULT);writeHudLayout(HUD_DEFAULT);}} className="font-bold text-emerald-700">Reset all positions</button></div>
    </div></Section>
    {hudEditor&&typeof document!=="undefined"&&createPortal(<div className="oasis-hud-editor fixed inset-0 z-[9999]" role="dialog" aria-modal="true" aria-label="HUD layout editor">
      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 bg-[#07130f]/95 px-4 py-3 text-white shadow-xl backdrop-blur-xl">
        <div><b className="block text-sm">HUD Layout Editor</b><span className="text-[10px] text-white/65">Touch, hold and drag any highlighted control</span></div>
        <button type="button" onClick={()=>setHudEditor(false)} className="rounded-full bg-emerald-500 px-4 py-2 text-xs font-black text-white">Done</button>
      </div>
      <div className="absolute bottom-0 inset-x-0 bg-[#07130f]/95 px-4 py-3 text-center text-[10px] text-white/75 backdrop-blur-xl">Drag the actual HUD elements. Your changes save when you release. Tap Done when finished.</div>
      <div className="pointer-events-none absolute inset-0 border-2 border-emerald-400/25"/>
    </div>,document.body)}
    <Section title="Season"><div className={card + " text-xs font-bold"}>🌬️ Harmattan season: dry, dusty and windy across Oasis City.</div></Section>
    <Section title="Camera"><div className={card + " space-y-2"}><div className="flex items-center justify-between text-xs font-bold"><span>View</span><div className="flex gap-1">{(["third", "first"] as const).map(v => <button key={v} onClick={() => set({ view: v })} className={"rounded-lg px-3 py-1 " + (s.view === v ? "bg-emerald-600 text-white" : "bg-black/10")}>{v === "third" ? "Third person" : "First person"}</button>)}</div></div><div className="flex items-center justify-between text-xs font-bold"><span>Third-person camera distance</span><span className="text-black/50">{s.cameraDistance <= .65 ? "Close" : s.cameraDistance >= 1.2 ? "Far" : "Medium"}</span></div><input type="range" min={0.5} max={1.6} step={0.05} value={s.cameraDistance} onChange={e => set({ cameraDistance: Number(e.target.value) })} className="w-full accent-emerald-600" /><p className="text-[10px] text-black/45">Slide left to bring the camera closer to your character, right to see more around you. You can still pinch to zoom in the game.</p></div></Section>
    <Section title="Phone"><div className={card + " flex items-center justify-between"}><span className="text-xs font-bold">24-hour clock</span><button onClick={() => set({ clock24: !s.clock24 })} className={"h-7 w-12 rounded-full p-0.5 transition " + (s.clock24 ? "bg-emerald-600" : "bg-black/20")}><span className={"block h-6 w-6 rounded-full bg-white shadow transition " + (s.clock24 ? "translate-x-5" : "")} /></button></div></Section>
    <Section title="Account"><div className={card}><button type="button" onClick={async () => { try { clearGuest(); await supabase.auth.signOut(); } catch { /* ignore */ } window.location.href = "/login"; }} className="w-full rounded-xl bg-red-500 py-3 text-sm font-black text-white">Log out</button></div></Section>
    <p className="px-1 text-[10px] text-black/40">Settings are saved on this device. Day and night follow Lagos time (WAT).</p>
  </div>;
}

/* ============================== BANK extras ============================== */
const KIND_LABEL: Record<string, string> = { university_tuition: "University tuition", campus_bukka: "Campus bukka", game_reward: "Game reward", achievement_reward: "Achievement reward", company_founding: "Company founding", company_deposit: "Company deposit", company_withdraw: "Company withdrawal", company_salary: "Company salary", savings_deposit: "To savings", savings_withdrawal: "From savings", relationship_hangout: "Hangout" };
export function BankExtras({ onChanged }: { onChanged?: () => void }) {
  const [o, setO] = useState<BankOverview | null>(null);
  const [amt, setAmt] = useState(""), [busy, setBusy] = useState(false);
  const refresh = useCallback(() => { void bankOverview().then(setO).catch(() => {}); }, []);
  useEffect(refresh, [refresh]);
  const move = async (dep: boolean) => { setBusy(true); try { setO(await bankSavingsMove(Number(amt), dep)); setAmt(""); onChanged?.(); toast.success(dep ? "Moved to savings" : "Moved to cash"); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  if (!o) return null;
  return <div className="space-y-3 px-3 pb-6">
    <div className={card + " space-y-2"}><div className="flex items-center justify-between"><b className="text-sm">Savings</b><b className="text-emerald-700">{naira(o.savings)}</b></div><p className="text-[10px] text-black/45">Earns {(o.rate_per_day * 100).toFixed(1)}% per day (max ₦5,000 interest at a time). Cap {naira(o.savings_cap)}.</p>
      <input className={input} inputMode="numeric" placeholder="Amount" value={amt} onChange={e => setAmt(e.target.value.replace(/\D/g, ""))} /><div className="grid grid-cols-2 gap-2"><button disabled={busy || !amt} className={primary} onClick={() => move(true)}>Save</button><button disabled={busy || !amt} className={soft} onClick={() => move(false)}>Withdraw</button></div></div>
    <Section title="Recent activity"><SpendHistory />{o.history.length === 0 && <p className="px-1 text-xs text-black/40">No transactions yet.</p>}
      {o.history.map((h, i) => <div key={i} className={card + " flex items-center justify-between text-xs"}><div><b className="block">{KIND_LABEL[h.kind] ?? h.kind.replace(/_/g, " ")}</b><span className="text-[10px] text-black/40">{new Date(h.at).toLocaleString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span></div><b className={h.amount < 0 ? "text-red-600" : "text-emerald-700"}>{h.amount < 0 ? "−" : "+"}{naira(Math.abs(h.amount))}</b></div>)}</Section>
  </div>;
}
