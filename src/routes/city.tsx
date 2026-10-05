import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, MapPinned } from "lucide-react";
import { GameShell } from "@/components/GameShell";
import { useEffect, useState } from "react";
import { getLocations, getMyPlayer, type Location } from "@/lib/game";

export const Route = createFileRoute("/city")({ component: City });

function City() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);

  useEffect(() => {
    void Promise.all([getLocations(), getMyPlayer()]).then(([places, player]) => {
      setLocations(places);
      setCurrentId(player?.location_id ?? null);
    });
  }, []);

  return (
    <GameShell>
      <section className="mb-7">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl border border-amber-300/20 bg-amber-300/10 text-amber-300"><MapPinned size={21} /></div>
          <div><p className="text-[10px] font-bold uppercase tracking-[.25em] text-amber-300">VIVA CITY</p><h1 className="text-3xl font-black">The city is yours to explore.</h1></div>
        </div>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/45">Nine districts form the foundation of your new life. Select a destination on the map below, then travel there.</p>
      </section>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {locations.map((place) => {
          const here = place.id === currentId;
          return <article key={place.id} className={`group rounded-3xl border p-5 transition ${here ? "border-emerald-300/25 bg-emerald-300/[.04]" : "border-white/10 bg-white/[.025] hover:border-amber-300/25"}`}>
            <div className="flex items-start justify-between gap-4"><div><p className="text-[10px] uppercase tracking-widest text-amber-300/65">{here ? "Current location" : "District"}</p><h2 className="mt-1 text-lg font-black">{place.name}</h2></div><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/[.05] text-white/40"><MapPinned size={16}/></span></div>
            <p className="mt-3 min-h-10 text-xs leading-5 text-white/40">{place.description}</p>
            <div className="mt-5 flex items-center justify-between border-t border-white/5 pt-4 text-[11px]"><span className={here ? "text-emerald-300" : "text-white/30"}>{here ? "You are here" : "Available to travel"}</span><ArrowRight size={14} className="text-white/20 group-hover:text-amber-300"/></div>
          </article>;
        })}
      </div>
    </GameShell>
  );
}