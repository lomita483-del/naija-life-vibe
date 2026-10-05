
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShieldCheck, Users, MapPinned, Package } from "lucide-react";
import { GameShell } from "@/components/GameShell";
import { isAdmin } from "@/lib/game";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin")({ component: Admin });

function Admin() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [counts, setCounts] = useState({ players: 0, locations: 0, items: 0 });

  useEffect(() => {
    async function load() {
      try {
        if (!(await isAdmin())) { await navigate({ to: "/game", replace: true }); return; }
        const [players, locations, items] = await Promise.all([
          supabase.from("players").select("id", { count: "exact", head: true }),
          supabase.from("locations").select("id", { count: "exact", head: true }),
          supabase.from("items").select("id", { count: "exact", head: true }),
        ]);
        if (players.error) throw players.error;
        if (locations.error) throw locations.error;
        if (items.error) throw items.error;
        setCounts({ players: players.count ?? 0, locations: locations.count ?? 0, items: items.count ?? 0 });
        setReady(true);
      } catch { await navigate({ to: "/game", replace: true }); }
    }
    void load();
  }, [navigate]);

  return (
    <GameShell>
      <p className="text-[11px] font-semibold uppercase tracking-[.25em] text-amber-300">Admin foundation</p>
      <div className="mt-2 flex items-center gap-3"><ShieldCheck className="text-amber-300" size={25} /><h1 className="text-3xl font-black">VIVA CITY Console</h1></div>
      <p className="mt-2 max-w-2xl text-sm text-white/45">The secure administration foundation is ready for future player, economy, location and moderation tools.</p>
      {!ready ? <div className="mt-8 text-sm text-white/40">Checking administrator access...</div> :
       <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[[ "Players", counts.players, Users ], [ "Locations", counts.locations, MapPinned ], [ "Items", counts.items, Package ]].map(([label, value, Icon]) => <div key={String(label)} className="rounded-3xl border border-white/10 bg-white/[.035] p-6"><Icon className="text-amber-300" size={21} /><p className="mt-5 text-xs uppercase tracking-widest text-white/35">{label}</p><p className="mt-1 text-3xl font-black">{value}</p></div>)}
       </div>}
    </GameShell>
  );
}
