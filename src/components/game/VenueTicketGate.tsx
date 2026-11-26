import { useEffect, useState } from "react";
import { toast } from "sonner";
import { rp, naira, refreshPlayer } from "@/lib/civic";

type Status = { required: boolean; name?: string; price?: number; valid_minutes?: number; active?: boolean };

/** Entry ticket for venues that sell one (cinema, nightlife, club, auditorium). The database decides which places need a ticket and how long it lasts. */
export function VenueTicketGate({ slug, title, onExit }: { slug: string; title: string; onExit: () => void }) {
  const [st, setSt] = useState<Status | null>(null), [busy, setBusy] = useState(false);
  const load = () => { void rp<Status>("venue_ticket_status", { _slug: slug }).then(setSt).catch(() => setSt({ required: false })); };
  useEffect(() => { load(); const t = window.setInterval(load, 20000); return () => window.clearInterval(t); }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!st || !st.required || st.active) return null;
  const buy = async () => {
    setBusy(true);
    try { await rp("venue_ticket_buy", { _slug: slug }); toast.success("Ticket bought."); refreshPlayer(); load(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  return <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/85 p-4">
    <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#111713] p-4 text-center shadow-2xl">
      <div className="text-3xl">🎟️</div>
      <h2 className="mt-1 text-base font-black">{title}</h2>
      <p className="mt-1 text-xs text-white/70">{st.name}: {naira(st.price ?? 0)}, valid for {Math.round((st.valid_minutes ?? 0) / 60 * 10) / 10} hours.</p>
      <button disabled={busy} onClick={() => void buy()} className="mt-3 w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-black text-black disabled:opacity-50">Buy ticket {naira(st.price ?? 0)}</button>
      <button onClick={onExit} className="mt-2 w-full rounded-xl bg-white/10 py-2 text-xs font-bold">Not now</button>
    </div></div>;
}
