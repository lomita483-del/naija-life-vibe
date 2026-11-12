import { logSpend } from "@/lib/spendLog";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { X } from "lucide-react";
import { adminClubPlay, adminClubRemove, adminClubUpload, clubBottles, clubBuyDrink, clubChallenge, clubOrderBottle, clubRespond, clubSpray, clubVote, type Bottle, type ClubFeed } from "@/lib/club";
import { useClubAudio } from "@/lib/club";
import { tierTitle } from "@/components/game/ClubFX";
import { useGameAdmin } from "@/lib/adminTools";

type G = { key: string; name: string; x: number; z: number };
type Audio = ReturnType<typeof useClubAudio>;
const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
const TIER_BG = ["", "from-emerald-500 to-emerald-700", "from-emerald-400 to-yellow-500", "from-yellow-400 to-orange-500", "from-fuchsia-500 to-orange-500", "from-red-500 to-yellow-400", "from-white to-yellow-300"];
type Tab = "spray" | "bottle" | "drink" | "showdown" | "music";

/** Floating hype banner (current + queue) that every player in the club sees. */
const RAIN: Record<string, string[]> = { spray: ["💸", "💵", "💰", "🤑"], bottle: ["🍾", "✨", "🥂", "🎉"], drink: ["🥂", "🍹", "✨"], showdown: ["⚔️", "🔥", "⭐"] };
/** DOM particle rain + colour flash so hype moments are visible even without the 3D effects. */
function ClubRain({ kind, tier }: { kind: string; tier: number }) {
  const icons = RAIN[kind] ?? RAIN["spray"] ?? ["✨"];
  const n = Math.min(46, 10 + tier * 6);
  const bits = Array.from({ length: n }, (_, i) => ({ i, left: (i * 37 + (i % 5) * 11) % 100, delay: (i % 9) * 0.18, dur: 2.2 + (i % 6) * 0.35, size: 18 + (i % 4) * 8, icon: icons[i % icons.length] ?? "✨" }));
  const flash = ["#ff2bd6", "#ffd400", "#00e5ff", "#7cff3a"][tier % 4];
  return <div className="pointer-events-none fixed inset-0 z-[138] overflow-hidden">
    <div className="absolute inset-0" style={{ background: flash, animation: "clubflash .6s ease-in-out infinite" }} />
    {bits.map(b => <span key={b.i} className="absolute top-0" style={{ left: b.left + "%", fontSize: b.size, animation: `clubfall ${b.dur}s linear ${b.delay}s infinite` }}>{b.icon}</span>)}
  </div>;
}

export function ClubBanner({ feed, offset, audio }: { feed: ClubFeed | null; offset: number; audio: Audio }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = window.setInterval(() => tick(n => n + 1), 500); return () => window.clearInterval(t); }, []);
  const now = Date.now() + offset;
  const active = feed?.events.filter(e => new Date(e.show_at).getTime() <= now && new Date(e.ends_at).getTime() > now) ?? [];
  const queued = feed?.events.filter(e => new Date(e.show_at).getTime() > now) ?? [];
  const [local, setLocal] = useState<{ id: number; kind: string; tier: number } | null>(null);
  useEffect(() => {
    const on = (ev: Event) => { const d = (ev as CustomEvent).detail as { kind: string; tier: number }; const id = Date.now(); setLocal({ id, ...d }); window.setTimeout(() => setLocal(l => (l?.id === id ? null : l)), 6000); };
    window.addEventListener("club-local-hype", on); return () => window.removeEventListener("club-local-hype", on);
  }, []);
  const e = active[0];
  const sd = feed?.showdown;
  return createPortal(<>
    <style>{`@keyframes clubpulse{from{transform:translateX(-50%) scale(1)}to{transform:translateX(-50%) scale(1.05)}}@keyframes clubfall{0%{transform:translateY(-12vh) rotate(0deg);opacity:0}10%{opacity:1}100%{transform:translateY(110vh) rotate(540deg);opacity:.9}}@keyframes clubflash{0%,100%{opacity:0}50%{opacity:.28}}`}</style>
    {e ? <ClubRain key={e.id} kind={e.kind} tier={e.tier} /> : local && <ClubRain key={"l" + local.id} kind={local.kind} tier={local.tier} />}
    {e && <div className={"pointer-events-none fixed left-1/2 top-24 z-[140] w-[min(92vw,420px)] -translate-x-1/2 rounded-2xl bg-gradient-to-r p-3 text-center text-black shadow-2xl " + TIER_BG[Math.min(6, e.tier)]} style={{ animation: "clubpulse .7s ease-in-out infinite alternate" }}>
      <div className="text-[10px] font-black tracking-widest">{tierTitle(e.kind, e.tier)}</div>
      <div className="text-lg font-black leading-tight">{e.player_name}</div>
      <div className="text-xs font-bold">{e.kind === "spray" ? `sprayed ${naira(e.amount)}${e.target_name ? " on " + e.target_name : ""} 💸` : e.kind === "bottle" ? `ordered ${e.item} 🍾 (${naira(e.amount)})` : e.kind === "drink" ? `bought ${e.target_name} a drink 🥂` : e.item}</div>
      {queued.length > 0 && <div className="mt-1 text-[10px] font-bold opacity-70">Up next: {queued.slice(0, 3).map(q => q.player_name).join(" · ")}{queued.length > 3 ? ` +${queued.length - 3}` : ""}</div>}
    </div>}
    {sd?.status === "active" && <div className="pointer-events-none fixed left-1/2 top-[11.5rem] z-[139] w-[min(92vw,380px)] -translate-x-1/2 rounded-2xl bg-black/80 p-2 text-center text-xs font-black text-white">⚔️ SHOWDOWN: {sd.challenger} <span className="text-emerald-300">{sd.votes_c}</span> vs <span className="text-amber-300">{sd.votes_o}</span> {sd.opponent}</div>}
    <div className="fixed bottom-[5.5rem] left-1/2 z-[139] flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/70 px-3 py-1.5 text-[10px] font-bold text-white">
      <span className="max-w-[40vw] truncate">🎵 {audio.nowTitle ?? "No music yet"}</span>
      {audio.blocked && <button type="button" onClick={audio.start} className="rounded-full bg-emerald-400 px-2 py-0.5 text-black">Tap to hear</button>}
      <button type="button" onClick={() => audio.setMuted(!audio.muted)} className="rounded-full bg-white/15 px-2 py-0.5">{audio.muted ? "🔇" : "🔊"}</button>
    </div>
  </>, document.body);
}

export function ClubPanel({ slug, meId, position, guests, feed, refresh, audio }: { slug: string; meId: string; position: [number, number]; guests: G[]; feed: ClubFeed | null; refresh: () => Promise<void>; audio: Audio }) {
  const admin = useGameAdmin();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("spray");
  const [target, setTarget] = useState<string>("");
  const [amount, setAmount] = useState("50000");
  const [bottles, setBottles] = useState<Bottle[]>([]);
  const [busy, setBusy] = useState(false);
  const [cd, setCd] = useState(0);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { const h = () => setOpen(true); window.addEventListener("club-open-vip", h); return () => window.removeEventListener("club-open-vip", h); }, []);
  useEffect(() => { void clubBottles().then(setBottles).catch(() => undefined); }, []);
  useEffect(() => { setCd(feed?.cooldown ?? 0); }, [feed?.cooldown]);
  useEffect(() => { if (cd <= 0) return; const t = window.setTimeout(() => setCd(c => c - 1), 1000); return () => window.clearTimeout(t); }, [cd]);

  const tg = guests.find(g => g.key === target) ?? null;
  const spot = (): [number, number] => tg ? [tg.x, tg.z] : position;
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try { await fn(); toast.success(ok); logSpend(ok); window.dispatchEvent(new CustomEvent("club-local-hype", { detail: { kind: tab === "music" ? "spray" : tab, tier: tab === "bottle" ? 4 : 3 } })); setCd(30); await refresh(); } catch (e) { toast.error((e as Error).message); await refresh(); } finally { setBusy(false); }
  };
  const targetSel = <select value={target} onChange={e => setTarget(e.target.value)} className="w-full rounded-lg bg-white/10 px-3 py-2 text-xs text-white outline-none">
    <option value="" className="text-black">Nobody in particular (the whole club)</option>
    {guests.map(g => <option key={g.key} value={g.key} className="text-black">{g.name}</option>)}
  </select>;
  const cool = cd > 0 ? ` · wait ${cd}s` : "";
  const sd = feed?.showdown;
  const myChallenge = sd && sd.status === "pending" && sd.opponent_id === meId;
  const tabBtn = (t: Tab, l: string) => <button key={t} type="button" onClick={() => setTab(t)} className={"shrink-0 rounded-full px-3 py-1.5 text-[11px] font-black " + (tab === t ? "bg-fuchsia-400 text-black" : "bg-white/10 text-white/70")}>{l}</button>;

  return <>
    <button type="button" onClick={() => setOpen(true)} className="fixed bottom-[13.5rem] right-3 z-[150] rounded-full bg-gradient-to-r from-fuchsia-500 to-amber-400 px-4 py-3 text-xs font-black text-black shadow-xl">🍾 VIP · Spray</button>
    {myChallenge && sd && createPortal(<div className="fixed left-1/2 top-40 z-[280] w-[min(340px,92vw)] -translate-x-1/2 rounded-2xl border border-fuchsia-300/40 bg-black/90 p-4 text-center text-white shadow-2xl">
      <div className="text-sm font-black">⚔️ {sd.challenger} challenges you to a dance showdown!</div>
      <div className="mt-3 grid grid-cols-2 gap-2"><button type="button" onClick={() => void clubRespond(sd.id, true).then(refresh)} className="rounded-lg bg-emerald-400 py-2 text-xs font-black text-black">Accept</button><button type="button" onClick={() => void clubRespond(sd.id, false).then(refresh)} className="rounded-lg bg-white/15 py-2 text-xs font-black">Decline</button></div>
    </div>, document.body)}
    {open && createPortal(<div className="fixed inset-0 z-[260] flex items-end justify-center bg-black/60 p-3 sm:items-center" onClick={() => setOpen(false)}>
      <div className="max-h-[86vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-fuchsia-300/30 bg-[#150d1a] p-4 text-white shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between"><h2 className="text-sm font-black text-fuchsia-200">🍾 VIP Club Service</h2><button onClick={() => setOpen(false)} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full bg-white/10"><X size={16} /></button></div>
        <div className="mt-3 flex gap-1.5 overflow-x-auto">{tabBtn("spray", "💸 Spray")}{tabBtn("bottle", "🍾 Bottles")}{tabBtn("drink", "🥂 Drinks")}{tabBtn("showdown", "⚔️ Showdown")}{admin && tabBtn("music", "🎵 Playlist")}</div>
        <p className="mt-2 text-[10px] text-white/50">Everyone's hype is queued and shown one after another. You can hype once every 30 seconds.</p>

        {tab === "spray" && <div className="mt-3 space-y-3">
          <div className="grid grid-cols-5 gap-1.5">{[5000, 50000, 500000, 5000000, 50000000].map(v => <button key={v} onClick={() => setAmount(String(v))} className={"rounded-lg py-2 text-[10px] font-black " + (Number(amount) === v ? "bg-emerald-400 text-black" : "bg-white/10")}>{v >= 1e6 ? v / 1e6 + "M" : v / 1e3 + "k"}</button>)}</div>
          <input inputMode="numeric" value={amount} onChange={e => setAmount(e.target.value.replace(/[^0-9]/g, ""))} className="w-full rounded-lg bg-white/10 px-3 py-2 text-sm outline-none" />
          <div className="text-[10px] text-white/50">Spray on someone: the money goes straight to them. Spray on the club: you get the hype.</div>
          {targetSel}
          <button disabled={busy || cd > 0 || Number(amount) < 1000} onClick={() => run(() => clubSpray(slug, Number(amount), target || null, ...spot()), "💸 Money rain!")} className="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-yellow-300 py-3 text-sm font-black text-black disabled:opacity-40">Spray {naira(Number(amount) || 0)}{cool}</button>
        </div>}

        {tab === "bottle" && <div className="mt-3 space-y-2">
          <div className="text-[10px] text-white/50">A waitress brings the bottle with sparklers to exactly where {tg ? tg.name + " is" : "you are"} standing.</div>
          {targetSel}
          {bottles.map(b => <div key={b.id} className="flex items-center justify-between rounded-xl bg-white/5 p-2.5">
            <div><div className="text-sm font-black">{b.icon} {b.name}</div><div className="text-[10px] text-fuchsia-200">{tierTitle("bottle", b.tier)}</div></div>
            <button disabled={busy || cd > 0} onClick={() => run(() => clubOrderBottle(slug, b.id, target || null, ...spot()), "🍾 Bottle on the way!")} className="rounded-lg bg-amber-300 px-3 py-2 text-[11px] font-black text-black disabled:opacity-40">{naira(b.price)}</button>
          </div>)}
        </div>}

        {tab === "drink" && <div className="mt-3 space-y-3">
          <div className="text-xs text-white/70">Buy someone a cold drink for {naira(15000)}.</div>
          {targetSel}
          <button disabled={busy || cd > 0 || !target} onClick={() => run(() => clubBuyDrink(slug, target, ...spot()), "🥂 Drink sent!")} className="w-full rounded-xl bg-sky-300 py-3 text-sm font-black text-black disabled:opacity-40">{target ? "Buy a drink" : "Pick someone first"}{cool}</button>
        </div>}

        {tab === "showdown" && <div className="mt-3 space-y-3">
          {!sd && <><div className="text-xs text-white/70">Challenge another player to a 30-second dance showdown. Everyone else votes.</div>{targetSel}
            <button disabled={busy || !target} onClick={() => run(() => clubChallenge(slug, target), "⚔️ Challenge sent")} className="w-full rounded-xl bg-fuchsia-400 py-3 text-sm font-black text-black disabled:opacity-40">{target ? "Challenge to a showdown" : "Pick someone first"}</button></>}
          {sd?.status === "pending" && <div className="rounded-xl bg-white/5 p-3 text-xs">Waiting for {sd.opponent} to accept {sd.challenger}'s challenge…</div>}
          {sd?.status === "active" && <div className="space-y-2">
            <div className="text-center text-sm font-black">{sd.challenger} <span className="text-emerald-300">{sd.votes_c}</span> — <span className="text-amber-300">{sd.votes_o}</span> {sd.opponent}</div>
            {sd.challenger_id === meId || sd.opponent_id === meId ? <div className="text-center text-xs text-white/60">You are dancing. Give it everything!</div> : <div className="grid grid-cols-2 gap-2">
              <button onClick={() => void clubVote(sd.id, "c").then(refresh).catch(e => toast.error((e as Error).message))} className="rounded-lg bg-emerald-400 py-2 text-xs font-black text-black">Vote {sd.challenger}</button>
              <button onClick={() => void clubVote(sd.id, "o").then(refresh).catch(e => toast.error((e as Error).message))} className="rounded-lg bg-amber-300 py-2 text-xs font-black text-black">Vote {sd.opponent}</button></div>}
          </div>}
        </div>}

        {tab === "music" && admin && <div className="mt-3 space-y-2">
          <input ref={file} type="file" accept="audio/*" className="hidden" onChange={async e => {
            const f = e.target.files?.[0]; if (!f) return;
            setBusy(true);
            try { await adminClubUpload(f); toast.success("Added to the club playlist"); await audio.reload(); } catch (er) { toast.error((er as Error).message); } finally { setBusy(false); if (file.current) file.current.value = ""; }
          }} />
          <button disabled={busy} onClick={() => file.current?.click()} className="w-full rounded-xl bg-amber-300 py-3 text-sm font-black text-black disabled:opacity-50">{busy ? "Uploading…" : "＋ Add music from file"}</button>
          <div className="text-[10px] text-white/50">Every player inside the club hears the playlist, in sync.</div>
          {audio.pl?.tracks.map(t => <div key={t.id} className={"flex items-center justify-between gap-2 rounded-xl p-2.5 " + (audio.pl?.now.track_id === t.id ? "bg-fuchsia-400/20" : "bg-white/5")}>
            <div className="min-w-0 truncate text-xs font-bold">{audio.pl?.now.track_id === t.id ? "▶ " : ""}{t.title}</div>
            <div className="flex shrink-0 gap-1.5"><button onClick={() => void adminClubPlay(t.id).then(audio.reload)} className="rounded-lg bg-white/15 px-2 py-1 text-[10px] font-black">Play</button><button onClick={() => void adminClubRemove(t.id).then(audio.reload)} className="rounded-lg bg-red-400/30 px-2 py-1 text-[10px] font-black">Remove</button></div>
          </div>)}
          {audio.pl && audio.pl.tracks.length === 0 && <div className="text-xs text-white/50">No tracks yet. Add your first song.</div>}
        </div>}
      </div>
    </div>, document.body)}
  </>;
}
