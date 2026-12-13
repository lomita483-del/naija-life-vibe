import { useEffect, useState } from "react";
import { NC_OCCASIONS, ncOverview, type NcOverview } from "@/lib/nightclub";

const left = (iso: string) => { const m = Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 60000)); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };

/** Phone app: digital Oasis Night Club ticket, lounge VIP status and bookings. */
export function NcTicketsApp() {
  const [ov, setOv] = useState<NcOverview | null>(null), [err, setErr] = useState("");
  useEffect(() => { void ncOverview().then(setOv).catch(e => setErr((e as Error).message)); }, []);
  if (err) return <p className="p-4 text-xs text-rose-500">{err}</p>;
  if (!ov) return <p className="p-4 text-xs text-slate-400">Loading…</p>;
  return <div className="space-y-3 p-3 text-slate-900">
    <h2 className="text-sm font-black">🎟 My tickets</h2>
    {ov.ticket ? <div className="rounded-2xl bg-gradient-to-br from-fuchsia-600 to-amber-400 p-4 text-center text-white shadow-lg"><div className="text-[9px] tracking-[.3em] opacity-80">OASIS NIGHT CLUB · FLOOR 3</div><div className="mt-1 text-xl font-black">{ov.ticket.name}{ov.ticket.vip && " 👑"}</div><div className="mt-1 text-xs">Valid · {left(ov.ticket.expires_at)} left</div><div className="mt-2 font-mono text-[10px] opacity-80">{ov.ticket.id.slice(0, 8).toUpperCase()}</div></div> : <p className="rounded-xl bg-slate-100 p-3 text-xs text-slate-500">No valid club ticket. Buy one at the Night Club desk in the Oasis Tower reception.</p>}
    <p className="text-xs">👑 Lounge VIP: <b>{ov.lounge_vip ? "active" : "not active"}</b></p>
    {!!ov.bookings.length && <><h3 className="text-xs font-black">Bookings</h3>{ov.bookings.map(b => <div key={b.id} className="flex justify-between rounded-lg bg-slate-100 px-2 py-1.5 text-[11px]"><span>{NC_OCCASIONS.find(o => o[0] === b.occasion)?.[1] ?? b.occasion} · {b.event_date} · {b.guests}</span><b>{b.status}</b></div>)}</>}
  </div>;
}
