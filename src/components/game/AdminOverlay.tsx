import { useEffect, useRef, useState } from "react";
import { fetchMarks, findPlayers, setBoost, startBoostPolling, teleportTo, useGameAdmin, type Boost, type MapMark } from "@/lib/adminTools";
import { playerPos } from "@/components/world/playerPos";
import { toast } from "sonner";
import { AdminHelpCentre } from "@/components/game/AdminHelpCentre";

type Target = { id: string; name: string } | null;

/** Mounted for everyone: applies boosts set by admins. Admin-only UI (teleport popup, side buttons) shows for admins. */
export function AdminOverlay({ myPlayerId, myLocationId }: { myPlayerId: string; myLocationId?: string }) {
  const admin = useGameAdmin();
  useEffect(() => startBoostPolling(), []);
  return <>{admin && <AdminTools myPlayerId={myPlayerId} />}<AdminHelpCentre myLocationId={myLocationId} /></>;
}

function AdminTools({ myPlayerId }: { myPlayerId: string }) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<Target>(null);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<{ id: string; name: string; username: string }[]>([]);
  const [boost, setB] = useState<Boost>({ fly: false, levitate: false, speed: 1 });
  const [eagle, setEagle] = useState(0);
  useEffect(() => { playerPos.eagle = eagle; return () => { playerPos.eagle = 0; }; }, [eagle]);
  const [mark, setMark] = useState<MapMark | null>(null);
  const [left, setLeft] = useState(5);
  const since = useRef(new Date().toISOString());
  const queue = useRef<MapMark[]>([]);

  // poll for spots other players marked on the map
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const rows = await fetchMarks(since.current);
        if (!alive || !rows.length) return;
        since.current = rows[rows.length - 1]!.created_at;
        queue.current.push(...rows);
        setMark(m => m ?? queue.current.shift() ?? null);
      } catch { /* ignore */ }
    };
    const t = window.setInterval(tick, 3000);
    return () => { alive = false; window.clearInterval(t); };
  }, []);

  // 5 second countdown then instant teleport
  useEffect(() => {
    if (!mark) return;
    setLeft(5);
    const t = window.setInterval(() => setLeft(l => l - 1), 1000);
    return () => window.clearInterval(t);
  }, [mark]);
  useEffect(() => {
    if (!mark || left > 0) return;
    if (mark.city_id !== playerPos.city) toast.message(`${mark.player_name}'s spot is in another city.`);
    else { teleportTo(mark.map_x, mark.map_y); toast.success(`Teleported to ${mark.label}`); }
    setMark(queue.current.shift() ?? null);
  }, [left, mark]);

  useEffect(() => {
    if (!open || q.trim().length < 2) { setFound([]); return; }
    const t = window.setTimeout(() => { void findPlayers(q.trim()).then(setFound).catch(() => setFound([])); }, 250);
    return () => window.clearTimeout(t);
  }, [q, open]);

  const apply = async (next: Boost) => {
    setB(next);
    try {
      await setBoost(target?.id ?? myPlayerId, next);
      if (!target || target.id === myPlayerId) Object.assign(playerPos.boost, next);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not apply"); }
  };
  const btn = (on: boolean) => "rounded-xl px-3 py-2 text-xs font-black " + (on ? "bg-amber-400 text-black" : "bg-white/15 text-white");

  return <>
    <button type="button" onClick={() => setOpen(o => !o)} aria-label="Admin tools" style={{ right: "calc(12px + var(--mm,156px) + 96px)", top: "calc(12px + env(safe-area-inset-top))" }} className="fixed z-[150] grid h-10 w-10 place-items-center rounded-full bg-amber-400 text-lg shadow-lg">🛡️</button>
    {open && <div style={{ right: "calc(18px + var(--mm,156px) + 98px)", top: "calc(126px + env(safe-area-inset-top))" }} className="fixed z-[150] flex w-44 flex-col gap-2 rounded-2xl bg-black/80 p-2 backdrop-blur">
      <div className="text-[10px] font-bold text-amber-300">Target: {target ? target.name : "Me"}</div>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Find player…" className="rounded-lg bg-white/10 px-2 py-1.5 text-xs text-white outline-none placeholder:text-white/40" />
      {found.length > 0 && <div className="max-h-28 overflow-y-auto">{found.map(p => <button key={p.id} type="button" onClick={() => { setTarget({ id: p.id, name: p.name }); setQ(""); setFound([]); }} className="block w-full truncate rounded px-2 py-1 text-left text-xs text-white hover:bg-white/10">{p.name} @{p.username}</button>)}</div>}
      {target && <button type="button" onClick={() => setTarget(null)} className="text-left text-[10px] text-white/60 underline">Back to me</button>}
      <button type="button" className={btn(boost.fly)} onClick={() => void apply({ ...boost, fly: !boost.fly })}>🕊️ Fly</button>
      <button type="button" className={btn(boost.levitate)} onClick={() => void apply({ ...boost, levitate: !boost.levitate })}>🎈 Levitate</button>
      {boost.fly && !target && <div className="flex items-center gap-1"><button type="button" className={btn(eagle > 0)} onClick={() => setEagle(e => e > 0 ? 0 : 60)}>🦅 Eagle eyes</button>
        {eagle > 0 && <><button type="button" className={btn(false)} onClick={() => setEagle(e => Math.max(15, e * 0.75))}>＋</button><button type="button" className={btn(false)} onClick={() => setEagle(e => Math.min(400, e * 1.35))}>－</button></>}</div>}
      <button type="button" className={btn(boost.speed > 1)} onClick={() => void apply({ ...boost, speed: boost.speed >= 4 ? 1 : boost.speed + 1 })}>⚡ Speed ×{boost.speed}</button>
    </div>}
    {mark && <div className="fixed left-1/2 top-24 z-[260] w-[min(320px,92vw)] -translate-x-1/2 rounded-2xl border border-amber-300/40 bg-black/90 p-4 text-center text-white shadow-2xl">
      <div className="text-xs text-amber-300">{mark.player_name} marked a spot</div>
      <div className="mt-1 text-sm font-bold">{mark.label}</div>
      <div className="my-2 text-4xl font-black text-amber-400">{Math.max(0, left)}</div>
      <div className="text-[11px] text-white/60">Teleporting automatically…</div>
      <button type="button" onClick={() => setMark(queue.current.shift() ?? null)} className="mt-2 rounded-lg bg-white/15 px-4 py-1.5 text-xs font-bold">Cancel</button>
    </div>}
  </>;
}
