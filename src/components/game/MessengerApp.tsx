import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Mic, Send, Banknote, Search, UserPlus, X, Reply } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { naira, refreshPlayer } from "@/lib/civic";
import { dmAdd, dmFind, dmList, dmMe, dmPrefs, dmRemove, dmSend, dmSimRegister, dmThread, type DmChat, type DmFound, type DmMe, type DmMsg } from "@/lib/messenger";

/** Calls `fn` the moment any message involving me is inserted/updated (Realtime, filtered by RLS), with a slow poll as a safety net. */
function useLiveMessages(fn: () => void, fallbackMs = 20000) {
  const ref = useRef(fn); ref.current = fn;
  useEffect(() => {
    const ch = supabase.channel("dm-" + Math.random().toString(36).slice(2)).on("postgres_changes", { event: "*", schema: "public", table: "dm_msgs" }, () => ref.current()).subscribe();
    const t = window.setInterval(() => ref.current(), fallbackMs);
    return () => { window.clearInterval(t); void supabase.removeChannel(ch); };
  }, [fallbackMs]);
}
const ago = (iso: string | null) => { if (!iso) return ""; const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000); if (s < 90) return "just now"; if (s < 3600) return Math.round(s / 60) + " min ago"; if (s < 86400) return Math.round(s / 3600) + " h ago"; return Math.round(s / 86400) + " d ago"; };
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
const preview = (m: string | null) => { if (!m) return "No messages yet"; const [k, ...r] = m.split(":"); const b = r.join(":"); return k === "voice" ? "🎤 Voice note" : k === "money" ? "💸 Money" + (b ? " · " + b : "") : b; };
const Tick = ({ s }: { s: DmMsg["status"] }) => s ? <span className={s === "read" ? "text-sky-500" : "text-black/40"}>{s === "sent" ? "✓" : "✓✓"}</span> : null;

export function MessengerApp({ nearby }: { nearby: ReactNode }) {
  const [me, setMe] = useState<DmMe | null>(null);
  const [tab, setTab] = useState<"chats" | "add" | "nearby" | "settings">("chats");
  const [open, setOpen] = useState<DmChat | null>(null);
  const [err, setErr] = useState("");
  const [messageRevision, setMessageRevision] = useState(0);
  const reload = useCallback(() => { void dmMe().then(setMe).catch(e => setErr(e.message)); }, []);
  useEffect(() => { reload(); }, [reload]);
  // Keep one Realtime subscription for this app and let the active screen refresh from it.
  useLiveMessages(() => { reload(); setMessageRevision(n => n + 1); });
  if (err && !me) return <p className="p-6 text-center text-xs text-red-600">{err}</p>;
  if (!me) return <p className="p-6 text-center text-xs text-black/45">Loading…</p>;
  if (!me.number) return <SimCard me={me} onDone={reload} />;
  if (open) return <Thread chat={open} me={me} revision={messageRevision} onBack={() => { setOpen(null); reload(); }} />;
  const tabs: [typeof tab, string][] = [["chats", "Chats"], ["add", "Add"], ["nearby", "Nearby"], ["settings", "Settings"]];
  return <div className="flex min-h-[60vh] flex-col">
    <div className="flex items-center justify-between bg-emerald-700 px-3 py-2 text-white"><b className="text-sm">Messenger</b><span className="text-[10px] opacity-80">{me.number}</span></div>
    <div className="flex bg-emerald-700/90 text-[11px] font-black text-white">{tabs.map(([k, l]) => <button key={k} type="button" onClick={() => setTab(k)} className={"flex-1 border-b-2 py-2 " + (tab === k ? "border-white" : "border-transparent opacity-70")}>{l}{k === "chats" && me.unread > 0 ? " (" + me.unread + ")" : ""}</button>)}</div>
    {tab === "chats" && <Chats revision={messageRevision} onOpen={setOpen} goAdd={() => setTab("add")} />}
    {tab === "add" && <Add onOpen={c => { setOpen(c); }} />}
    {tab === "nearby" && <div>{nearby}</div>}
    {tab === "settings" && <Settings me={me} onSaved={reload} />}
  </div>;
}

function SimCard({ me, onDone }: { me: DmMe; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const go = async () => { setBusy(true); try { const r = await dmSimRegister(); if (r.ok) { toast.success(r.message ?? "SIM registered"); refreshPlayer(); onDone(); } else toast.error(r.message ?? "Could not register"); } catch (e: any) { toast.error(e.message); } setBusy(false); };
  return <div className="space-y-3 p-4 text-center">
    <div className="text-4xl">📱</div><div className="text-sm font-black">Get your in-game number</div>
    <p className="text-xs text-black/60">You need a registered SIM card before you can add people, text, send voice notes or send money. Registration is done in person at Government House.</p>
    <div className="rounded-xl bg-white p-3 text-xs shadow-sm">SIM registration fee <b>{naira(me.sim_fee)}</b><br />Your balance <b>{naira(me.balance)}</b></div>
    {me.at_gov ? <button type="button" disabled={busy} onClick={() => void go()} className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-black text-white disabled:opacity-50">Register SIM · {naira(me.sim_fee)}</button>
      : <p className="rounded-xl bg-amber-100 p-3 text-xs font-bold text-amber-900">Go to Government House (Oasis City) and open this app there to register.</p>}
  </div>;
}

function Chats({ onOpen, goAdd, revision }: { onOpen: (c: DmChat) => void; goAdd: () => void; revision: number }) {
  const [rows, setRows] = useState<DmChat[] | null>(null);
  const fetchRows = useCallback(() => { void dmList().then(setRows).catch(() => {}); }, []);
  useEffect(() => { fetchRows(); }, [fetchRows, revision]);
  if (!rows) return <p className="p-6 text-center text-xs text-black/45">Loading…</p>;
  if (!rows.length) return <div className="p-6 text-center text-xs text-black/50">No chats yet.<br /><button type="button" onClick={goAdd} className="mt-2 rounded-full bg-emerald-600 px-4 py-2 font-black text-white">Add a contact</button></div>;
  return <div className="space-y-1.5 p-3">{rows.map(c => <button type="button" key={c.id} onClick={() => onOpen(c)} className="flex w-full items-center gap-3 rounded-xl bg-white p-3 text-left shadow-sm">
    <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-400 font-black text-white">{c.name.slice(0, 1).toUpperCase()}{c.online && <i className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />}</span>
    <span className="min-w-0 flex-1"><b className="block truncate text-sm">{c.name}</b><span className="block truncate text-[11px] text-black/55">{preview(c.last_msg)}</span></span>
    <span className="text-right text-[10px] text-black/45">{c.last_at ? ago(c.last_at) : ""}{c.unread > 0 && <b className="mt-0.5 block rounded-full bg-emerald-600 px-1.5 py-0.5 text-white">{c.unread}</b>}</span>
  </button>)}</div>;
}

function Add({ onOpen }: { onOpen: (c: DmChat) => void }) {
  const [q, setQ] = useState(""), [res, setRes] = useState<DmFound | null>(null), [busy, setBusy] = useState(false);
  const search = async () => { setBusy(true); setRes(null); try { setRes(await dmFind(q)); } catch (e: any) { toast.error(e.message); } setBusy(false); };
  const asChat = (r: DmFound): DmChat => ({ id: r.id!, name: r.name!, username: r.username!, number: r.number!, online: false, last_seen: null, location: null, last_msg: null, last_at: null, unread: 0 });
  return <div className="space-y-3 p-3">
    <div className="flex gap-2"><input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === "Enter") void search(); }} placeholder="Phone number or @username" className="min-w-0 flex-1 rounded-xl border border-black/10 bg-white px-3 py-2 text-sm" /><button type="button" disabled={busy || !q.trim()} onClick={() => void search()} className="rounded-xl bg-emerald-600 px-3 text-white disabled:opacity-50"><Search size={16} /></button></div>
    {res && (res.ok ? <div className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm"><span className="grid h-10 w-10 place-items-center rounded-full bg-slate-400 font-black text-white">{(res.name ?? "?").slice(0, 1).toUpperCase()}</span>
      <div className="min-w-0 flex-1"><b className="block truncate text-sm">{res.name}</b><span className="text-[11px] text-black/50">@{res.username} · {res.number}</span></div>
      {!res.added && <button type="button" onClick={() => void dmAdd(res.id!).then(r => { toast.success(r.message ?? "Added"); setRes({ ...res, added: true }); }).catch(e => toast.error(e.message))} className="rounded-full bg-slate-200 p-2"><UserPlus size={16} /></button>}
      <button type="button" onClick={() => onOpen(asChat(res))} className="rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-black text-white">Chat</button></div>
      : <p className="rounded-xl bg-white p-3 text-xs text-black/60">{res.message}</p>)}
  </div>;
}

function Settings({ me, onSaved }: { me: DmMe; onSaved: () => void }) {
  const [p, setP] = useState({ share_location: me.share_location, read_receipts: me.read_receipts, show_last_seen: me.show_last_seen, show_online: me.show_online });
  const set = (k: keyof typeof p) => { const n = { ...p, [k]: !p[k] }; setP(n); void dmPrefs(n).then(onSaved).catch(e => toast.error(e.message)); };
  const rows: [keyof typeof p, string, string][] = [["share_location", "Share my location", "Contacts can see where you are while online"], ["read_receipts", "Read receipts", "Blue ticks when you read messages (turning off hides theirs too)"], ["show_last_seen", "Last seen", "Show when you were last online"], ["show_online", "Online status", "Show the green dot when you are online"]];
  return <div className="space-y-2 p-3"><div className="rounded-xl bg-white p-3 text-xs shadow-sm">My number <b>{me.number}</b></div>
    {rows.map(([k, t, d]) => <button type="button" key={k} onClick={() => set(k)} className="flex w-full items-center justify-between rounded-xl bg-white p-3 text-left shadow-sm"><span><b className="block text-sm">{t}</b><span className="text-[10px] text-black/50">{d}</span></span><span className={"h-6 w-11 rounded-full p-0.5 " + (p[k] ? "bg-emerald-500" : "bg-slate-300")}><i className={"block h-5 w-5 rounded-full bg-white transition " + (p[k] ? "translate-x-5" : "")} /></span></button>)}</div>;
}

function Thread({ chat, me, onBack, revision }: { chat: DmChat; me: DmMe; onBack: () => void; revision: number }) {
  const [msgs, setMsgs] = useState<DmMsg[]>([]), [text, setText] = useState(""), [reply, setReply] = useState<DmMsg | null>(null), [pay, setPay] = useState(false), [amt, setAmt] = useState(""), [rec, setRec] = useState(false), [info, setInfo] = useState<DmChat>(chat);
  const end = useRef<HTMLDivElement>(null), mr = useRef<MediaRecorder | null>(null), chunks = useRef<Blob[]>([]), stopT = useRef(0);
  const load = useCallback(() => { void dmThread(chat.id).then(m => setMsgs(m)).catch(() => {}); void dmList().then(l => { const f = l.find(x => x.id === chat.id); if (f) setInfo(f); }).catch(() => {}); }, [chat.id]);
  useEffect(() => { load(); }, [load, revision]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs.length]);
  const send = async (kind: "text" | "voice" | "money", body: string, amount?: number) => {
    try { const r = await dmSend(chat.id, kind, body, reply?.id, amount); if (!r.ok) { toast.error(r.message ?? "Not sent"); return false; } setReply(null); load(); if (kind === "money") refreshPlayer(); return true; } catch (e: any) { toast.error(e.message); return false; }
  };
  const startRec = async () => {
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true }); const r = new MediaRecorder(st); chunks.current = [];
      r.ondataavailable = e => { if (e.data.size) chunks.current.push(e.data); };
      r.onstop = () => { st.getTracks().forEach(t => t.stop()); const blob = new Blob(chunks.current, { type: r.mimeType || "audio/webm" }); const fr = new FileReader(); fr.onload = () => { void send("voice", String(fr.result)); }; fr.readAsDataURL(blob); };
      r.start(); mr.current = r; setRec(true); stopT.current = window.setTimeout(() => stopRec(), 30000);
    } catch { toast.error("Microphone not available."); }
  };
  const stopRec = () => { window.clearTimeout(stopT.current); if (mr.current && mr.current.state !== "inactive") mr.current.stop(); setRec(false); };
  const status = info.online ? "online" : info.last_seen ? "last seen " + ago(info.last_seen) : "offline";
  return <div className="flex h-[68vh] flex-col bg-[#ece5dd]">
    <div className="flex items-center gap-2 bg-emerald-700 px-2 py-2 text-white"><button type="button" onClick={onBack}><ArrowLeft size={20} /></button>
      <span className="grid h-8 w-8 place-items-center rounded-full bg-white/25 text-sm font-black">{info.name.slice(0, 1).toUpperCase()}</span>
      <div className="min-w-0 flex-1"><b className="block truncate text-sm">{info.name}</b><span className="block truncate text-[10px] opacity-85">{status}{info.location ? " · 📍 " + info.location : ""}</span></div>
      <button type="button" aria-label="Remove contact" onClick={() => void dmRemove(chat.id).then(() => toast.message("Removed from contacts"))} className="text-[10px] opacity-70">Remove</button></div>
    <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
      {msgs.map(m => <div key={m.id} className={"flex " + (m.mine ? "justify-end" : "justify-start")}><div onClick={() => setReply(m)} className={"max-w-[80%] rounded-lg px-2.5 py-1.5 text-sm shadow-sm " + (m.mine ? "bg-[#d9fdd3]" : "bg-white")}>
        {m.reply_text && <div className="mb-1 truncate rounded border-l-4 border-emerald-500 bg-black/5 px-1.5 py-0.5 text-[10px] text-black/60">{preview(m.reply_text)}</div>}
        {m.kind === "text" && <span className="whitespace-pre-wrap break-words">{m.body}</span>}
        {m.kind === "voice" && <audio controls src={m.body} className="h-8 w-48" onClick={e => e.stopPropagation()} />}
        {m.kind === "money" && <div className="font-black text-emerald-700">💸 {m.mine ? "You sent" : "You received"} {naira(m.amount ?? 0)}{m.body && <span className="block text-xs font-normal text-black/60">{m.body}</span>}</div>}
        <div className="mt-0.5 text-right text-[9px] text-black/40">{clock(m.created_at)} {m.mine && <Tick s={m.status} />}</div></div></div>)}
      <div ref={end} />
    </div>
    {reply && <div className="flex items-center gap-2 bg-white/90 px-3 py-1 text-[11px]"><Reply size={14} /><span className="min-w-0 flex-1 truncate">{preview(reply.kind + ":" + reply.body)}</span><button type="button" onClick={() => setReply(null)}><X size={14} /></button></div>}
    {pay && <div className="flex items-center gap-2 bg-white px-3 py-2"><input type="number" inputMode="numeric" value={amt} onChange={e => setAmt(e.target.value)} placeholder={"Amount (balance " + naira(me.balance) + ")"} className="min-w-0 flex-1 rounded-lg border border-black/10 px-2 py-1.5 text-sm" /><button type="button" onClick={() => { const a = Math.floor(Number(amt)); if (a > 0) void send("money", text.trim(), a).then(ok => { if (ok) { setPay(false); setAmt(""); setText(""); } }); }} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-black text-white">Send</button></div>}
    <div className="flex items-center gap-1.5 bg-[#f0f0f0] p-2">
      <button type="button" aria-label="Send money" onClick={() => setPay(v => !v)} className="rounded-full bg-white p-2 text-emerald-700"><Banknote size={18} /></button>
      <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && text.trim()) { const t = text; setText(""); void send("text", t); } }} placeholder={rec ? "Recording… tap ■ to send" : "Message"} disabled={rec} className="min-w-0 flex-1 rounded-full border-0 bg-white px-3 py-2 text-sm" />
      {text.trim() ? <button type="button" aria-label="Send" onClick={() => { const t = text; setText(""); void send("text", t); }} className="rounded-full bg-emerald-600 p-2 text-white"><Send size={18} /></button>
        : <button type="button" aria-label={rec ? "Stop and send" : "Record voice note"} onClick={() => rec ? stopRec() : void startRec()} className={"rounded-full p-2 text-white " + (rec ? "animate-pulse bg-red-600" : "bg-emerald-600")}>{rec ? "■" : <Mic size={18} />}</button>}
    </div>
  </div>;
}
