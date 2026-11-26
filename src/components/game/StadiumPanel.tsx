import { useEffect, useState } from "react";
import { toast } from "sonner";
import { rp, naira, refreshPlayer } from "@/lib/civic";
import { useStadiumFeed, reloadStadium, ticketTier, stadiumLoaded, minuteAt, type SMatch } from "@/lib/stadium";
import { useStadiumMatch, matchClock } from "@/lib/stadiumMatch";
import { serverNow } from "@/lib/serverClock";
import { SEAT, type SeatKind } from "@/components/game/StadiumBowl";

const until = (kickoff: number) => { const s = Math.max(0, Math.round(kickoff - serverNow() / 1000)); return Math.floor(s / 60) + "m " + String(s % 60).padStart(2, "0") + "s"; };

/** Ticket door + match HUD for Michael Stadium. Walking in needs a ticket for a match that has not finished; seats are chosen here. */
export function StadiumPanel({ onExit, sitAt, standUp }: { onExit: () => void; sitAt: (k: SeatKind) => void; standUp: () => void }) {
  const { matches } = useStadiumFeed();
  const sb = useStadiumMatch();
  const [admitted, setAdmitted] = useState(false), [busy, setBusy] = useState(""), [seated, setSeated] = useState(false), [, force] = useState(0), [open, setOpen] = useState(false);
  useEffect(() => { const t = window.setInterval(() => { setSeated(SEAT.on); force(n => n + 1); }, 500); return () => window.clearInterval(t); }, []);
  const tier = ticketTier();
  useEffect(() => { if (tier) setAdmitted(true); }, [tier]);
  const buy = async (m: SMatch, t: "general" | "vip") => {
    setBusy(m.id + t);
    try { await rp("stadium_buy_ticket", { _match: m.id, _tier: t }); toast.success("Ticket bought. Enjoy the match!"); refreshPlayer(); reloadStadium(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(""); }
  };
  const list = matches.filter(m => m.state !== "done" && m.kickoff + m.duration > serverNow() / 1000);

  if (!admitted) return <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/85 p-3 pt-16">
    <div className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl border border-amber-300/30 bg-[#111713] p-4 shadow-2xl">
      <h2 className="text-lg font-black text-amber-200">🎟️ Michael City Stadium</h2>
      {!stadiumLoaded() ? <p className="mt-3 text-sm text-white/70">Checking the schedule…</p> : <>
        <p className="mt-1 text-xs text-white/70">A ticket is needed to watch a match. Matches are played live by NPC teams. Bets are placed in your phone (Bets app) before kick-off and pay out at full time.</p>
        <div className="mt-3 space-y-2">{list.length === 0 && <p className="rounded-lg bg-white/5 p-3 text-xs text-white/60">No match on the schedule right now. Check back in a moment.</p>}
          {list.map(m => <div key={m.id} className="rounded-xl bg-white/5 p-3">
            <div className="flex items-center justify-between text-sm font-black"><span>{m.home}</span><span className="text-amber-300">{m.state === "live" ? "🔴 LIVE" : "vs"}</span><span>{m.away}</span></div>
            <p className="text-center text-[10px] text-white/50">{m.state === "live" ? "In progress" : "Kick-off in " + until(m.kickoff)}</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button disabled={!!busy} onClick={() => void buy(m, "general")} className="rounded-lg bg-emerald-500 px-2 py-2 text-xs font-black text-black disabled:opacity-50">🎟️ Standard {naira(m.ticket_price)}</button>
              <button disabled={!!busy} onClick={() => void buy(m, "vip")} className="rounded-lg bg-amber-400 px-2 py-2 text-xs font-black text-black disabled:opacity-50">⭐ VIP {naira(m.ticket_price * 4)}</button>
            </div></div>)}</div></>}
      <button onClick={onExit} className="mt-3 w-full rounded-xl bg-white/10 py-2 text-xs font-bold">Leave</button>
    </div></div>;

  const live = sb.status === "live" || sb.status === "half" || sb.status === "ft";
  return <>
    <div className="pointer-events-none absolute left-1/2 top-14 z-30 -translate-x-1/2 rounded-xl bg-black/70 px-3 py-1.5 text-center text-[11px] font-black backdrop-blur">
      {live ? <><span className="text-white">{sb.home}</span> <span className="mx-1 text-base text-amber-300">{sb.homeScore} - {sb.awayScore}</span> <span className="text-white">{sb.away}</span> <span className="ml-1 text-emerald-300">{sb.status === "ft" ? "FT" : matchClock(sb)}</span></>
        : <span className="text-white/80">{sb.nextAt ? "Next: " + sb.nextHome + " v " + sb.nextAway + " · " + until(sb.nextAt / 1000) : "No match scheduled"}</span>}
    </div>
    <div className="absolute bottom-24 left-3 z-30">
      {!open ? <button onClick={() => setOpen(true)} className="rounded-full bg-blue-600 px-4 py-2.5 text-xs font-black text-white shadow-lg">🪑 {seated ? "Change seat" : "Watch from the stands"}</button>
        : <div className="w-52 rounded-2xl bg-[#101713]/95 p-2 shadow-2xl">
          <p className="px-1 pb-1 text-[10px] font-bold text-white/60">Pick a seat. Move the stick or tap the ground to stand up.</p>
          {([["main", "Main stand (centre)"], ["west", "West end"], ["east", "East end"]] as [SeatKind, string][]).map(([k, l]) => <button key={k} onClick={() => { sitAt(k); setOpen(false); }} className="mb-1 w-full rounded-lg bg-white/10 px-2 py-2 text-left text-[11px] font-bold">{l}</button>)}
          <button onClick={() => { if (tier === "vip") { sitAt("vip"); setOpen(false); } else toast.error("The VIP box needs a VIP ticket."); }} className="mb-1 w-full rounded-lg bg-amber-400/20 px-2 py-2 text-left text-[11px] font-bold text-amber-200">⭐ VIP box {tier === "vip" ? "" : "(VIP ticket)"}</button>
          {seated && <button onClick={() => { standUp(); setOpen(false); }} className="mb-1 w-full rounded-lg bg-red-500/30 px-2 py-2 text-left text-[11px] font-bold">Stand up</button>}
          <button onClick={() => setOpen(false)} className="w-full rounded-lg bg-white/5 px-2 py-1.5 text-[10px]">Close</button>
        </div>}
    </div>
    {live && <p className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-[10px] text-white/70">Minute {minuteAt(Math.max(0, serverNow() / 1000 - (sb.startedAt ?? 0) / 1000), 5400 / (sb.scale || 1))}'</p>}
  </>;
}
