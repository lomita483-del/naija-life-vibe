import { useState } from "react";
import { serverNow } from "@/lib/serverClock";
import { naira, useRp } from "@/lib/civic";
import { Btn, Card, H, Inp, PlayerPick, Tabs } from "@/components/game/CivicUi";
import { StatusStrip } from "@/components/game/CivicApps";
import { GovAdminPanel } from "@/components/game/GovAdminPanel";

const ago = (d: string) => { const m = Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 60000)); return m < 60 ? m + "m ago" : Math.round(m / 60) + "h ago"; };
const left = (d: string) => { const s = Math.max(0, Math.round((new Date(d).getTime() - serverNow()) / 1000)); return Math.floor(s / 60) + "m " + String(s % 60).padStart(2, "0") + "s"; };

/* ------------------------------------------------------------- GOVERNMENT */
export function GovernmentApp({ startTab = "gov" }: { startTab?: string }) {
  const { data: g, act, busy } = useRp<any>("gov_overview", undefined, 10000);
  const [tab, setTab] = useState(startTab);
  if (!g) return <p className="p-6 text-center text-xs text-black/50">Loading…</p>;
  const mine: string[] = g.my_offices ?? [];
  const isPres = mine.includes("president") || g.is_admin;
  const anyOffice = mine.length > 0 || g.is_admin;
  return <div className="pb-8"><Tabs value={tab} onChange={setTab} tabs={[["gov", "Government"], ["house", "Government House"], ["news", "Announcements"], ...(anyOffice ? [["power", "My powers"] as [string, string]] : [])]} />
    <div className="space-y-3 px-3">
      {tab === "gov" && <>
        <Card className="bg-gradient-to-br from-emerald-800 to-slate-900 text-white"><div className="text-[10px] font-bold uppercase tracking-widest text-white/60">State treasury</div><div className="text-2xl font-black">{naira(g.treasury)}</div>
          <div className="mt-1 text-[10px] text-white/70">Fines ×{g.fine_multiplier}% · Bail ×{g.bail_multiplier}% · Tax {g.tax_rate}%{g.free_health ? " · FREE HEALTH" : ""}{g.free_school ? " · FREE SCHOOL" : ""}</div></Card>
        {(g.offices ?? []).map((o: any) => <Card key={o.code}><div className="flex justify-between"><b className="text-sm">{o.title}</b><span className="text-[10px] font-bold text-black/40">{o.elected ? "Elected" : "Appointed"} · {naira(o.salary)}</span></div>
          {(o.holders ?? []).length === 0 ? <p className="text-[11px] text-black/40">Vacant{o.elected ? " — election pending" : ""}</p> : (o.holders as any[]).map((h: any) => <p key={h.id} className="text-xs">👤 <b>{h.name}</b> {h.party && <span className="rounded bg-black/10 px-1 text-[10px] font-black">{h.party}</span>}</p>)}</Card>)}</>}
      {tab === "house" && <div className="-mx-3"><GovAdminPanel /></div>}
      {tab === "news" && <>{(g.announcements ?? []).length === 0 && <Card className="text-xs text-black/50">No announcements yet.</Card>}
        {(g.announcements ?? []).map((a: any) => <Card key={a.id}><b className="text-sm">📢 {a.title}</b><p className="text-xs">{a.body}</p><p className="mt-1 text-[10px] text-black/40">{a.author_title ?? "Government"} · {ago(a.created_at)}</p></Card>)}</>}
      {tab === "power" && <Powers g={g} isPres={isPres} mine={mine} act={act} busy={busy} />}
    </div></div>;
}

function Powers({ g, isPres, mine, act, busy }: { g: any; isPres: boolean; mine: string[]; act: any; busy: boolean }) {
  const [title, setTitle] = useState(""); const [body, setBody] = useState("");
  const [who, setWho] = useState<any>(null); const [amt, setAmt] = useState("100000"); const [off, setOff] = useState("");
  const [pk, setPk] = useState("tax_rate"); const [pv, setPv] = useState("5");
  const appointable = (g.offices ?? []).filter((o: any) => !o.elected);
  const canPolicy = isPres || mine.includes("minister_finance");
  return <>
    <Card><H>Make an announcement</H><Inp placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} /><Inp className="mt-2" placeholder="Message" value={body} onChange={e => setBody(e.target.value)} />
      <Btn className="mt-2 w-full" tone="blue" disabled={busy || !title || !body} onClick={() => void act("gov_announce", { _title: title, _body: body }, "Announced").then(() => { setTitle(""); setBody(""); })}>Broadcast to the city</Btn></Card>
    {canPolicy && <Card><H>Policy</H><div className="grid grid-cols-2 gap-2"><select className="rounded-xl border border-black/10 bg-white px-2 py-2 text-xs" value={pk} onChange={e => setPk(e.target.value)}><option value="tax_rate">Tax rate % (0–15)</option><option value="fine_multiplier">Fines % (50–200)</option><option value="bail_multiplier">Bail % (50–200)</option></select><Inp inputMode="numeric" value={pv} onChange={e => setPv(e.target.value.replace(/\D/g, ""))} /></div>
      <Btn className="mt-2 w-full" disabled={busy} onClick={() => void act("pres_set_policy", { _key: pk, _val: Number(pv) }, "Policy updated")}>Set policy</Btn></Card>}
    {isPres && <>
      <Card><H>Presidential powers</H><PlayerPick onPick={setWho} label="Pick a citizen" />{who && <p className="mt-1 text-xs font-bold">Selected: {who.name}</p>}
        <Inp className="mt-2" inputMode="numeric" value={amt} onChange={e => setAmt(e.target.value.replace(/\D/g, ""))} placeholder="Amount ₦" />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Btn tone="amber" disabled={busy || !who} onClick={() => void act("pres_pardon", { _target: who.id }, "Pardon granted")}>Pardon</Btn>
          <Btn disabled={busy || !who || !Number(amt)} onClick={() => void act("pres_grant", { _target: who.id, _amt: Number(amt), _note: "Presidential grant" }, "Grant sent")}>Grant funds</Btn>
          <Btn tone="blue" className="col-span-2" disabled={busy || !Number(amt)} onClick={() => void act("pres_palliative", { _each: Number(amt) }, "Palliative shared to everyone")}>Share palliative ({naira(Number(amt))} each, from treasury)</Btn></div></Card>
      <Card><H>Appoint officials</H><select className="w-full rounded-xl border border-black/10 bg-white px-2 py-2 text-xs" value={off} onChange={e => setOff(e.target.value)}><option value="">Choose office…</option>{appointable.map((o: any) => <option key={o.code} value={o.code}>{o.title}</option>)}</select>
        <Btn className="mt-2 w-full" tone="blue" disabled={busy || !who || !off} onClick={() => void act("pres_appoint", { _office: off, _target: who.id }, "Appointed")}>Appoint {who ? who.name : "selected citizen"}</Btn></Card></>}
    {(mine.includes("minister_health") || mine.includes("minister_education") || mine.includes("minister_police") || g.is_admin) && <Card><H>Ministerial actions</H><div className="grid gap-2">
      <Btn disabled={busy} onClick={() => void act("minister_action", { _kind: "health_free_hour" }, "Free healthcare for 1 hour")}>🏥 Free healthcare hour</Btn>
      <Btn disabled={busy} onClick={() => void act("minister_action", { _kind: "education_free_hour" }, "Free school for 1 hour")}>🎓 Free school hour</Btn>
      <Btn tone="amber" disabled={busy} onClick={() => void act("minister_action", { _kind: "police_amnesty" }, "Minor offenders cleared")}>🕊️ Police amnesty</Btn></div></Card>}
    {g.is_admin && <AdminGov g={g} act={act} busy={busy} />}
    {mine.filter(c => c !== "president").length > 0 && <Card><H>Resign</H>{mine.map(c => <Btn key={c} className="mr-2" tone="gray" onClick={() => void act("gov_resign", { _office: c }, "Resigned")}>Resign {c.replace(/_/g, " ")}</Btn>)}</Card>}
  </>;
}
function AdminGov({ g, act, busy }: { g: any; act: any; busy: boolean }) {
  const [who, setWho] = useState<any>(null); const [off, setOff] = useState(""); const [amt, setAmt] = useState("1000000");
  return <Card className="border-2 border-indigo-400"><H>Admin: government control</H>
    <PlayerPick onPick={setWho} label="Player" />{who && <p className="mt-1 text-xs font-bold">Selected: {who.name}</p>}
    <select className="mt-2 w-full rounded-xl border border-black/10 bg-white px-2 py-2 text-xs" value={off} onChange={e => setOff(e.target.value)}><option value="">Office…</option>{(g.offices ?? []).map((o: any) => <option key={o.code} value={o.code}>{o.title}</option>)}</select>
    <Btn className="mt-2 w-full" tone="blue" disabled={busy || !who || !off} onClick={() => void act("admin_gov_set", { _office: off, _player: who.id }, "Office assigned")}>Install in office</Btn>
    <div className="mt-2 flex gap-2"><Inp inputMode="numeric" value={amt} onChange={e => setAmt(e.target.value.replace(/\D/g, ""))} /><Btn disabled={busy || !Number(amt)} onClick={() => void act("admin_treasury_add", { _amt: Number(amt) }, "Treasury topped up")}>Add to treasury</Btn></div>
    <div className="mt-2 grid grid-cols-3 gap-2">{["president", "mayor", "senator"].map(o => <Btn key={o} tone="gray" disabled={busy} onClick={() => void act("election_open", { _office: o, _reg_min: 5, _vote_min: 10 }, "Election opened: " + o)}>Open {o}</Btn>)}</div>
    <p className="mt-1 text-[10px] text-black/45">Opens a 5-min candidate window, then 10-min voting. Registered voters vote at their polling unit.</p></Card>;
}

/* --------------------------------------------------------------- POLITICS */
export function PoliticsApp() {
  const [tab, setTab] = useState("vote");
  return <div className="pb-8"><Tabs value={tab} onChange={setTab} tabs={[["vote", "Elections"], ["party", "Parties"], ["units", "Polling units"]]} />
    <div className="space-y-3 px-3">{tab === "vote" && <Elections />}{tab === "party" && <Parties />}{tab === "units" && <Units />}</div></div>;
}
function Units() {
  const { data: u, act, busy } = useRp<any>("polling_units_list", undefined, 8000);
  if (!u) return <p className="p-6 text-center text-xs text-black/50">Loading…</p>;
  return <>
    <Card className={u.mine ? "bg-emerald-50" : "bg-amber-50"}>{u.mine ? <><b className="text-sm">🗳️ Registered voter</b><p className="text-xs">Card {u.mine.voter_no} · {u.mine.unit}. You must stand at this place to vote.</p></> : <p className="text-xs font-bold">You are not registered. Go to a polling unit (below) and register there.</p>}</Card>
    {(u.units ?? []).map((p: any) => <Card key={p.id}><div className="flex items-center justify-between"><div><b className="text-sm">{p.name}</b><p className="text-[11px] text-black/55">{p.ward} · at {p.location} · {p.registered} voters</p></div>
      {!u.mine && <Btn disabled={busy || u.here !== p.slug} onClick={() => void act("voter_register", { _unit: p.id }, "Registered!")}>{u.here === p.slug ? "Register" : "Not here"}</Btn>}</div></Card>)}</>;
}
function Elections() {
  const { data: e, act, busy } = useRp<any>("election_list", undefined, 5000);
  const sch = useRp<any>("election_schedule", undefined, 30000).data;   // hook must run before the early return below (changing hook count crashed the app)
  if (!e) return <p className="p-6 text-center text-xs text-black/50">Loading…</p>;
  const when = (d: string) => new Date(d).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return <>{!e.registered && <Card className="bg-amber-50 text-xs font-bold">Register as a voter in “Polling units” first.</Card>}
    {sch && <Card><H>How to run for office</H><p className="text-xs">1. Register as a voter. 2. When an election opens, press <b>Run</b> within the {sch.reg_days}-day sign-up window. 3. Voting then runs for {sch.vote_days} days. 4. Winners serve {sch.term_days} days. A new election opens automatically {sch.lead_days} days before a term ends (or straight away if the seat is vacant).</p>
      <div className="mt-2 space-y-1">{(sch.offices ?? []).map((o: any) => <div key={o.office} className="rounded-xl bg-black/5 px-2 py-1.5 text-[11px]"><b>{o.title}</b> · {o.election ? (o.election.status === "registration" ? "sign-up open until " + when(o.election.reg_ends) : "voting until " + when(o.election.vote_ends)) : o.next_open ? "next election opens " + when(o.next_open) : "—"}{(o.holders ?? []).length > 0 && <span className="text-black/50"> · term ends {when(o.holders[0].until)}</span>}</div>)}</div></Card>}
    {(e.elections ?? []).length === 0 && <Card className="text-xs text-black/50">No election is running. The administration (or INEC) opens elections for President, Mayor and Senators.</Card>}
    {(e.elections ?? []).map((x: any) => <Card key={x.id}>
      <div className="flex justify-between"><b className="text-sm">{x.title}</b><span className="rounded-full bg-black px-2 py-0.5 text-[10px] font-black uppercase text-white">{x.status}</span></div>
      {x.status === "registration" && <p className="text-[11px] text-black/55">Candidate sign-up closes in {left(x.reg_ends)}. Fee {naira(e.fees[x.office] ?? 0)}.</p>}
      {x.status === "voting" && <p className="text-[11px] text-black/55">Voting closes in {left(x.vote_ends)}. {x.voted ? "✅ You have voted." : "Vote at your polling unit."}</p>}
      {x.result && <p className="text-xs font-bold text-emerald-700">🏆 {x.result}</p>}
      {x.status === "registration" && !x.i_am_candidate && <div className="mt-2 flex gap-2"><Btn disabled={busy} onClick={() => void act("candidate_register", { _election: x.id, _use_party: true }, "You are a candidate")}>Run (with my party)</Btn><Btn tone="gray" disabled={busy} onClick={() => void act("candidate_register", { _election: x.id, _use_party: false }, "You are a candidate")}>Run independent</Btn></div>}
      <div className="mt-2 space-y-1">{(x.candidates ?? []).map((c: any) => <div key={c.id} className="flex items-center justify-between rounded-xl bg-black/5 px-2 py-1.5 text-xs"><span><i className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: c.color ?? "#999" }} /><b>{c.name}</b> {c.party && <span className="text-black/45">({c.party})</span>}</span>
        <span className="flex items-center gap-2"><b>{c.votes}</b>{x.status === "voting" && !x.voted && e.registered && <Btn disabled={busy} onClick={() => void act("election_vote", { _election: x.id, _candidate: c.id }, "Vote cast")}>Vote</Btn>}</span></div>)}</div>
    </Card>)}</>;
}
function Parties() {
  const { data: p, act, busy } = useRp<any>("party_list", undefined, 10000);
  const [f, setF] = useState({ name: "", acr: "", color: "#1f8a5b", slogan: "" }); const [open, setOpen] = useState<string | null>(null);
  const { data: members, load: reload } = useRp<any[]>("party_members_list", open ? { _id: open } : { _id: "00000000-0000-0000-0000-000000000000" });
  const [who, setWho] = useState<any>(null); const [amt, setAmt] = useState("50000");
  if (!p) return <p className="p-6 text-center text-xs text-black/50">Loading…</p>;
  const myId = p.mine?.party_id, myRole = p.mine?.role;
  return <>
    {p.mine && <Card><H>My party</H><p className="text-xs">Role: <b className="capitalize">{myRole}</b></p>
      <div className="mt-2 flex gap-2"><Inp inputMode="numeric" value={amt} onChange={e => setAmt(e.target.value.replace(/\D/g, ""))} /><Btn disabled={busy} onClick={() => void act("party_donate", { _amt: Number(amt) }, "Donated to party fund")}>Donate</Btn></div>
      {myRole === "chairman" && <div className="mt-2"><PlayerPick onPick={setWho} label="Member to pay / promote" />{who && <p className="mt-1 text-xs font-bold">{who.name}</p>}
        <div className="mt-1 flex flex-wrap gap-2"><Btn tone="blue" disabled={!who || busy} onClick={() => void act("party_pay", { _target: who.id, _amt: Number(amt) }, "Paid from party fund")}>Pay from fund</Btn><Btn tone="amber" disabled={!who || busy} onClick={() => void act("party_set_role", { _target: who.id, _role: "exco" }, "Made Exco")}>Make Exco</Btn><Btn tone="red" disabled={!who || busy} onClick={() => void act("party_kick", { _target: who.id }, "Removed")}>Expel</Btn></div></div>}
      <Btn className="mt-2" tone="gray" disabled={busy} onClick={() => void act("party_leave", {}, "You left the party")}>Leave party</Btn></Card>}
    <H>Political parties</H>
    {(p.parties ?? []).map((x: any) => <Card key={x.id}><div className="flex items-center justify-between"><div className="min-w-0"><b className="text-sm"><i className="mr-1.5 inline-block h-3 w-3 rounded-full align-middle" style={{ background: x.color }} />{x.name} ({x.acronym})</b><p className="text-[11px] italic text-black/50">“{x.slogan}”</p><p className="text-[10px] text-black/45">Chairman {x.chairman ?? "—"} · {x.members} members · {x.offices} offices · fund {naira(x.fund)}</p></div>
      {!myId && <Btn disabled={busy} onClick={() => void act("party_join", { _id: x.id }, "Joined " + x.acronym)}>Join</Btn>}</div>
      <button className="mt-1 text-[10px] font-bold text-indigo-600" onClick={() => { setOpen(open === x.id ? null : x.id); reload(); }}>{open === x.id ? "Hide members" : "Show members"}</button>
      {open === x.id && (members ?? []).map((m: any) => <p key={m.id} className="text-[11px]">• {m.name} <span className="text-black/45">{m.title ?? m.role}</span></p>)}</Card>)}
    {!myId && <Card><H>Found a party ({naira(p.create_fee)})</H><Inp placeholder="Party name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
      <div className="mt-2 grid grid-cols-2 gap-2"><Inp placeholder="Acronym" maxLength={6} value={f.acr} onChange={e => setF({ ...f, acr: e.target.value.toUpperCase() })} /><input type="color" className="h-11 w-full rounded-xl" value={f.color} onChange={e => setF({ ...f, color: e.target.value })} /></div>
      <Inp className="mt-2" placeholder="Slogan" value={f.slogan} onChange={e => setF({ ...f, slogan: e.target.value })} />
      <Btn className="mt-2 w-full" disabled={busy || !f.name || !f.acr} onClick={() => void act("party_create", { _name: f.name, _acr: f.acr, _color: f.color, _slogan: f.slogan }, "Party founded")}>Found party</Btn></Card>}</>;
}

/* ----------------------------------------------------------------- SOCIAL */
export function SocialApp() {
  const [tab, setTab] = useState("love");
  const { data: inbox, act: actI } = useRp<any[]>("rp_inbox", undefined, 8000);
  return <div className="pb-8"><Tabs value={tab} onChange={setTab} tabs={[["love", "Love 💕"], ["pay", "Money P2P"], ["fight", "Fist fights"], ["inbox", "Inbox" + ((inbox ?? []).length ? " (" + inbox!.length + ")" : "")], ["top", "Leaderboard"]]} />
    <div className="space-y-3 px-3">{tab === "love" && <Love />}{tab === "pay" && <P2P />}{tab === "fight" && <Fights />}
      {tab === "inbox" && <>{(inbox ?? []).length === 0 && <Card className="text-xs text-black/50">No notifications.</Card>}
        {(inbox ?? []).map((n: any) => <Card key={n.id}><b className="text-sm">{n.title}</b><p className="text-xs">{n.body}</p><p className="text-[10px] text-black/40">{ago(n.at)}</p></Card>)}
        {(inbox ?? []).length > 0 && <Btn tone="gray" onClick={() => void actI("rp_inbox_clear", {})}>Clear all</Btn>}</>}
      {tab === "top" && <Board />}</div></div>;
}
function Love() {
  const { data: l, act, busy } = useRp<any>("love_overview", undefined, 6000);
  const [who, setWho] = useState<any>(null);
  if (!l) return <p className="p-6 text-center text-xs text-black/50">Loading…</p>;
  return <>
    {(l.incoming ?? []).map((r: any) => <Card key={r.id} className="bg-pink-50"><b className="text-sm">💌 {r.from} sent a “{r.kind}” request</b><div className="mt-2 flex gap-2"><Btn disabled={busy} onClick={() => void act("love_respond", { _id: r.id, _accept: true }, "Accepted 💕")}>Accept</Btn><Btn tone="gray" disabled={busy} onClick={() => void act("love_respond", { _id: r.id, _accept: false }, "Declined")}>Decline</Btn></div></Card>)}
    {l.partner ? <Card className="bg-gradient-to-br from-pink-500 to-rose-600 text-white"><div className="text-[10px] font-bold uppercase tracking-widest text-white/70">{l.status}</div><div className="text-xl font-black">💞 {l.partner.name}</div>
      <div className="mt-1 text-xs">Affection {l.affection}/1000</div>
      <div className="mt-3 grid grid-cols-2 gap-2"><Btn tone="gray" disabled={busy} onClick={() => void act("love_activity", { _kind: "dinner" }, "Lovely dinner 🍽️")}>Dinner · ₦30k</Btn><Btn tone="gray" disabled={busy} onClick={() => void act("love_activity", { _kind: "gift" }, "Gift sent 🎁")}>Gift · ₦50k</Btn><Btn tone="gray" disabled={busy} onClick={() => void act("love_activity", { _kind: "casino_night" }, "Fun night 🎰")}>Casino night · ₦80k</Btn>
        {l.status === "dating" && <Btn tone="amber" disabled={busy} onClick={() => void act("love_request", { _target: l.partner.id, _kind: "engage" }, "Proposal sent 💍")}>Propose 💍</Btn>}
        {l.status === "engaged" && <Btn tone="amber" disabled={busy} onClick={() => void act("love_request", { _target: l.partner.id, _kind: "marry" }, "Wedding request sent")}>Marry (City Hall, ₦200k)</Btn>}</div>
      <Btn className="mt-2" tone="red" disabled={busy} onClick={() => confirm("End the relationship?") && void act("love_end", {}, "Relationship ended")}>{l.status === "married" ? "Divorce (₦500k)" : "Break up"}</Btn>
      <p className="mt-2 text-[10px] text-white/70">Dinner needs the Social Grounds, casino night needs the Casino. Weddings need both of you at City Hall.</p></Card>
      : <Card><H>Find someone</H><PlayerPick onPick={setWho} label="Search username" />{who && <><p className="mt-1 text-xs font-bold">{who.name}</p><Btn className="mt-2 w-full" disabled={busy} onClick={() => void act("love_request", { _target: who.id, _kind: "date" }, "Date request sent 💌")}>Ask {who.name} out</Btn></>}</Card>}
    {(l.outgoing ?? []).map((r: any) => <p key={r.id} className="px-1 text-[11px] text-black/50">⏳ Waiting for {r.to} to answer your “{r.kind}” request</p>)}</>;
}
function P2P() {
  const { data: i, act, busy } = useRp<any>("p2p_inbox", undefined, 6000);
  const [who, setWho] = useState<any>(null); const [amt, setAmt] = useState(""); const [note, setNote] = useState("");
  return <><Card><H>Send or request money</H><PlayerPick onPick={setWho} label="Search username" />{who && <p className="mt-1 text-xs font-bold">{who.name}</p>}
    <Inp className="mt-2" inputMode="numeric" placeholder="Amount ₦" value={amt} onChange={e => setAmt(e.target.value.replace(/\D/g, ""))} /><Inp className="mt-2" placeholder="Note (optional)" value={note} onChange={e => setNote(e.target.value)} />
    <div className="mt-2 grid grid-cols-2 gap-2"><Btn disabled={busy || !who || !Number(amt)} onClick={() => void act("p2p_send", { _target: who.id, _amt: Number(amt), _note: note }, "Sent " + naira(Number(amt))).then(() => setAmt(""))}>Send</Btn><Btn tone="blue" disabled={busy || !who || !Number(amt)} onClick={() => void act("p2p_request", { _target: who.id, _amt: Number(amt), _note: note }, "Request sent").then(() => setAmt(""))}>Request</Btn></div></Card>
    {(i?.incoming ?? []).map((r: any) => <Card key={r.id}><b className="text-sm">{r.from} requests {naira(r.amount)}</b>{r.note && <p className="text-[11px] text-black/55">{r.note}</p>}<div className="mt-2 flex gap-2"><Btn disabled={busy} onClick={() => void act("p2p_respond", { _id: r.id, _accept: true }, "Paid")}>Pay</Btn><Btn tone="gray" disabled={busy} onClick={() => void act("p2p_respond", { _id: r.id, _accept: false }, "Declined")}>Decline</Btn></div></Card>)}
    {(i?.outgoing ?? []).length > 0 && <Card><H>My requests</H>{i.outgoing.map((r: any) => <p key={r.id} className="text-xs">{r.to}: {naira(r.amount)} — <b>{r.status}</b></p>)}</Card>}</>;
}
function Fights() {
  const { data: d, act, busy } = useRp<any>("duel_inbox", undefined, 6000);
  const [who, setWho] = useState<any>(null); const [stake, setStake] = useState("0");
  return <><Card><H>Challenge to a fist fight</H><p className="mb-2 text-[11px] text-black/50">Bare fists only. You must be in the same place. Winner takes the stake; both get hurt and challengers get wanted for brawling.</p>
    <PlayerPick onPick={setWho} label="Opponent username" />{who && <p className="mt-1 text-xs font-bold">{who.name}</p>}
    <Inp className="mt-2" inputMode="numeric" placeholder="Stake ₦ (0 for pride)" value={stake} onChange={e => setStake(e.target.value.replace(/\D/g, ""))} />
    <Btn className="mt-2 w-full" tone="red" disabled={busy || !who} onClick={() => void act("duel_challenge", { _target: who.id, _stake: Number(stake) }, "Challenge sent 🥊")}>Challenge</Btn></Card>
    {(d?.incoming ?? []).map((r: any) => <Card key={r.id} className="bg-red-50"><b className="text-sm">🥊 {r.from} challenges you ({naira(r.stake)})</b><div className="mt-2 flex gap-2"><Btn tone="red" disabled={busy} onClick={() => void act("duel_respond", { _id: r.id, _accept: true }).then((x: any) => x && alert(x.log))}>Fight!</Btn><Btn tone="gray" disabled={busy} onClick={() => void act("duel_respond", { _id: r.id, _accept: false }, "Declined")}>Walk away</Btn></div></Card>)}
    {(d?.recent ?? []).length > 0 && <Card><H>Recent fights</H>{d.recent.map((r: any) => <p key={r.id} className="text-xs">{r.won ? "🏆" : "🤕"} {r.log}</p>)}</Card>}</>;
}
function Board() {
  const { data: b } = useRp<any>("rp_leaderboard", undefined, 15000);
  if (!b) return <p className="p-6 text-center text-xs text-black/50">Loading…</p>;
  const List = ({ t, rows, money }: { t: string; rows: any[]; money?: boolean }) => <Card><H>{t}</H>{rows.length === 0 && <p className="text-xs text-black/40">Nobody yet.</p>}{rows.map((r, i) => <div key={i} className="flex justify-between border-b border-black/5 py-1 text-xs last:border-0"><span>{["🥇", "🥈", "🥉"][i] ?? i + 1 + "."} <b>{r.name}</b></span><span>{money ? naira(r.v) : r.v}</span></div>)}</Card>;
  return <><List t="Richest" rows={b.rich} money /><List t="Most famous (clout)" rows={b.clout} /><List t="Most wanted ★" rows={b.wanted} /></>;
}

/* ----------------------------------------------------------- BETS & CASINO */
export function BetsApp() {
  const { data: s } = useRp<any>("rp_status", undefined, 6000);
  const [tab, setTab] = useState("match");
  return <div className="pb-8"><Tabs value={tab} onChange={setTab} tabs={[["match", "Stadium ⚽"], ["casino", "Casino 🎰"]]} />
    <div className="space-y-3 px-3"><StatusStrip s={s} />{tab === "match" ? <Matches /> : <Casino here={s?.location} />}</div></div>;
}
export function Matches() {
  const { data: o, act, busy } = useRp<any>("stadium_overview", undefined, 4000);
  const [stake, setStake] = useState("5000");
  if (!o) return <p className="p-6 text-center text-xs text-black/50">Loading…</p>;
  return <>
    <Card className="text-xs">Prize pool in play: <b>{naira(o.pool)}</b>. Matches are played live by NPC teams every 10 minutes. Buy a ticket, walk into the stadium and watch from the stands; bets close at kick-off and pay out at full time.</Card>
    <Inp inputMode="numeric" placeholder="Stake ₦" value={stake} onChange={e => setStake(e.target.value.replace(/\D/g, ""))} />
    {(o.matches ?? []).map((m: any) => { const upcoming = m.state === "upcoming", live = m.state === "live", done = m.state === "done";
      const shown = Math.min(90, Math.floor((m.elapsed ?? 0) / (m.duration || 360) * 90));
      return <Card key={m.id}>
        <div className="flex items-center justify-between text-sm"><b>{m.home}</b><b className="text-lg">{upcoming ? "vs" : m.hg + " - " + m.ag}</b><b>{m.away}</b></div>
        <p className="text-center text-[10px] font-bold uppercase text-black/40">{upcoming ? "Kick-off in " + left(new Date(m.kickoff * 1000).toISOString()) : live ? "🔴 LIVE · " + shown + "'" : "Full time"} · 📣 {m.cheer_home} / {m.cheer_away}</p>
        {(m.goals ?? []).length > 0 && <p className="mt-1 text-center text-[10px] text-black/60">⚽ {(m.goals as any[]).map(g => Math.max(1, Math.round(g.t / (m.duration || 360) * 90)) + "' " + (g.team === "home" ? m.home : m.away)).join(" · ")}</p>}
        {upcoming && !m.my_bet && <div className="mt-2 grid grid-cols-3 gap-2">{[["home", m.oh], ["draw", m.od], ["away", m.oa]].map(([p, od]) => <Btn key={p as string} tone="blue" disabled={busy || Number(stake) < 1000} onClick={() => void act("stadium_bet", { _match: m.id, _pick: p, _stake: Number(stake) }, "Bet placed")}><span className="block text-[9px] uppercase opacity-70">{p as string}</span>×{od}</Btn>)}</div>}
        {m.my_bet && <p className="mt-2 rounded-lg bg-black/5 p-2 text-center text-xs font-bold">Your bet: {m.my_bet.pick} · {naira(m.my_bet.stake)}{m.my_bet.payout != null ? (m.my_bet.payout > 0 ? " → won " + naira(m.my_bet.payout) : " → lost") : " (pending)"}</p>}
        {!done && (m.ticket
          ? <p className="mt-2 rounded-lg bg-emerald-50 p-2 text-center text-xs font-bold">🎟️ You have a {m.ticket} ticket — go to Oasis Stadium to watch{o.at_stadium ? " (you are here!)" : ""}.</p>
          : <div className="mt-2 grid grid-cols-2 gap-2"><Btn tone="green" disabled={busy} onClick={() => void act("stadium_buy_ticket", { _match: m.id, _tier: "general" }, "Ticket bought")}>🎟️ Ticket {naira(m.ticket_price)}</Btn><Btn tone="amber" disabled={busy} onClick={() => void act("stadium_buy_ticket", { _match: m.id, _tier: "vip" }, "VIP ticket bought")}>⭐ VIP {naira(m.ticket_price * 4)}</Btn></div>)}
        {!done && m.ticket && o.at_stadium && <div className="mt-2 grid grid-cols-2 gap-2"><Btn tone="amber" disabled={busy} onClick={() => void act("stadium_cheer", { _match: m.id, _team: "home" }, "📣 " + m.home)}>Cheer {m.home}</Btn><Btn tone="amber" disabled={busy} onClick={() => void act("stadium_cheer", { _match: m.id, _team: "away" }, "📣 " + m.away)}>Cheer {m.away}</Btn></div>}
      </Card>; })}</>;
}
const GAME_ART: Record<string, { icon: string; title: string; blurb: string; bg: string }> = {
  slots: { icon: "🎰", title: "Lucky Slots", blurb: "Match the reels. Pays up to ×20.", bg: "from-fuchsia-900 to-purple-950" },
  roulette: { icon: "🎡", title: "Grand Roulette", blurb: "Red or black ×1.95, green ×14.", bg: "from-emerald-900 to-green-950" },
  dice: { icon: "🎲", title: "High-Roller Dice", blurb: "Pick the number. Pays ×5.5.", bg: "from-rose-900 to-red-950" },
  coin: { icon: "🪙", title: "Gold Coin Flip", blurb: "Heads or tails ×1.95.", bg: "from-amber-800 to-yellow-950" },
};
/** `only` shows one game on its own panel (one per machine / table); without it the old four-game panel is shown. */
export function Casino({ here, start, only }: { here?: string; start?: string; only?: string }) {
  const { act, busy } = useRp<any>("rp_status");
  const [game, setGame] = useState(start ?? "coin"); const [pick, setPick] = useState(start === "dice" ? "1" : start === "roulette" ? "red" : start === "slots" ? "spin" : "heads"); const [bet, setBet] = useState("10000"); const [res, setRes] = useState<any>(null);
  const picks: Record<string, string[]> = { coin: ["heads", "tails"], dice: ["1", "2", "3", "4", "5", "6"], roulette: ["red", "black", "green"], slots: ["spin"] };
  const pickGame = (g: string) => { const firstPick = picks[g]?.[0]; if (!firstPick) return; setGame(g); setPick(firstPick); setRes(null); };
  const currentPicks = picks[game] ?? picks["coin"] ?? [];
  const gameOptions: readonly [string, string][] = [["coin", "🪙 Coin"], ["dice", "🎲 Dice"], ["roulette", "🔴 Roulette"], ["slots", "🍒 Slots"]];
  const art = only ? GAME_ART[only] : undefined;
  return <>{art ? <div className={"rounded-2xl bg-gradient-to-br p-4 text-center text-white " + art.bg}><div className={"text-5xl " + (busy ? "animate-spin" : "")}>{art.icon}</div><div className="mt-1 text-base font-black text-[#f0cf72]">{art.title}</div><div className="text-[11px] text-white/70">{art.blurb}</div></div>
    : <Card className={here === "michael-casino" ? "bg-emerald-50" : "bg-amber-50"}><p className="text-xs font-bold">{here === "michael-casino" ? "🎰 Welcome to the casino floor!" : "You must be at Oasis Casino to play."}</p></Card>}
    {!art && <div className="flex gap-1">{gameOptions.map(([g, l]) => <button key={g} type="button" onClick={() => pickGame(g)} className={"flex-1 rounded-xl py-2 text-[11px] font-black " + (game === g ? "bg-black text-white" : "bg-white")}>{l}</button>)}</div>}
    <Card>{(!art || currentPicks.length > 1) && <div className="flex flex-wrap gap-2">{currentPicks.map(p => <button key={p} type="button" onClick={() => setPick(p)} className={"rounded-xl border px-3 py-2 text-xs font-black capitalize " + (pick === p ? "border-black bg-black text-white" : "border-black/10")}>{p}</button>)}</div>}
      <div className="mt-2 flex gap-1">{[1000, 5000, 10000, 50000, 100000].map(v => <button key={v} type="button" onClick={() => setBet(String(v))} className={"flex-1 rounded-lg py-1 text-[10px] font-black " + (Number(bet) === v ? "bg-[#d9b04c] text-black" : "bg-black/5")}>{v >= 1000 ? v / 1000 + "k" : v}</button>)}</div>
      <Inp className="mt-2" inputMode="numeric" value={bet} onChange={e => setBet(e.target.value.replace(/\D/g, ""))} placeholder="Bet ₦1,000 – ₦2,000,000" />
      <Btn className="mt-2 w-full" tone="red" disabled={busy || Number(bet) < 1000} onClick={() => void act("casino_play", { _game: game, _bet: Number(bet), _pick: pick }).then(r => setRes(r))}>Play {naira(Number(bet))}</Btn>
      <p className="mt-1 text-[10px] text-black/40">Pays: coin ×1.95 · dice ×5.5 · red/black ×1.95 · green ×14 · slots up to ×20. Gamble responsibly.</p></Card>
    {res && <Card className={"text-center " + (res.won ? "bg-emerald-50" : "bg-red-50")}><div className="text-3xl">{res.result}</div><b className="text-sm">{res.won ? "You won " + naira(res.payout) + "! 🎉" : "You lost " + naira(res.bet)}</b></Card>}</>;
}
