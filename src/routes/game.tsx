import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Compass, MapPin, Shield, Sparkles, Smartphone, Siren, Music2, LockKeyhole } from "lucide-react";

import { GameShell } from "@/components/GameShell";
import { getCurrentUser, getMyPlayer, getLocations, getMyLifeIdentity, attemptCrime, getMyLifeStatus, formatNaira, type Location, type Player, type LifeIdentity } from "@/lib/game";

export const Route = createFileRoute("/game")({ component: Game });

function Game() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [player, setPlayer] = useState<Player | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [identity, setIdentity] = useState<LifeIdentity | null>(null);
  const [crimeMessage, setCrimeMessage] = useState<string | null>(null);\n  const [lifeStatus, setLifeStatus] = useState<any>(null);

  useEffect(() => {
    async function check() {
      const user = await getCurrentUser();
      if (!user) { await navigate({ to: "/login" }); return; }
      const [p, places, life, status] = await Promise.all([getMyPlayer(), getLocations(), getMyLifeIdentity(), getMyLifeStatus()]);
      if (!p) { await navigate({ to: "/create-character" }); return; }
      setPlayer(p);
      setLocations(places);
      setIdentity(life);
      setReady(true);
    }
    void check().catch(() => navigate({ to: "/login" }));
  }, [navigate]);

  if (!ready || !player) {
    return <div className="min-h-screen bg-[#070807] text-white grid place-items-center"><div className="text-sm text-white/40">Entering OASIS CITY...</div></div>;
  }

  const current = locations.find((l) => l.id === player.location_id);
  const featured = locations.filter((l) => l.id !== player.location_id).slice(0, 3);

  return (
    <GameShell>
      <section className="relative overflow-hidden rounded-[2rem] border border-amber-300/15 bg-[#0d100e] p-6 sm:p-9">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-300/10 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.25em] text-amber-300">
            <Sparkles size={14} /> Your city. Your story.
          </div>
          <h1 className="mt-3 max-w-3xl text-3xl font-black tracking-tight sm:text-5xl">
            Welcome back, {player.display_name}.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-white/50">
            OASIS CITY is waking up. Explore districts, discover new places and build your life one decision at a time.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={() => navigate({ to: "/city" })} className="inline-flex items-center gap-2 rounded-xl bg-amber-300 px-5 py-3 text-sm font-black text-black transition hover:bg-amber-200">
              Explore city <ArrowRight size={16} />
            </button>
            <button onClick={() => navigate({ to: "/nightlife" })} className="inline-flex items-center gap-2 rounded-xl border border-amber-300/20 bg-amber-300/[.05] px-5 py-3 text-sm font-bold text-amber-200 hover:bg-amber-300/[.1]"><Music2 size={16}/> Nightlife</button>\n            <button onClick={() => navigate({ to: "/profile" })} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-5 py-3 text-sm font-bold text-white/80 hover:bg-white/[.08]">
              View profile
            </button>
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-[1.25fr_.75fr]">
        <div className="rounded-[2rem] border border-white/10 bg-white/[.025] p-6">
          <div className="flex items-center justify-between gap-3">
            <div><p className="text-[10px] font-bold uppercase tracking-[.22em] text-amber-300">Current district</p><h2 className="mt-1 text-xl font-black">{current?.name ?? "OASIS CITY"}</h2></div>
            <MapPin className="text-amber-300/70" size={20} />
          </div>
          <p className="mt-3 text-sm leading-6 text-white/45">{current?.description ?? "Your current location in OASIS CITY."}</p>
          <div className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-4">
            <div className="flex items-center gap-3"><Compass className="text-amber-300" size={20}/><div><p className="text-xs font-bold">Ready to move?</p><p className="text-[11px] text-white/40">Choose another district from the city map.</p></div></div>
          </div>
        </div>
        <div className="rounded-[2rem] border border-white/10 bg-white/[.025] p-6">
          <div className="flex items-center gap-2"><Shield size={17} className="text-amber-300"/><h2 className="font-bold">Life status</h2></div>
          <div className="mt-5 space-y-4">
            {[["Health", player.health], ["Energy", player.energy], ["Hunger", player.hunger]].map(([label, value]) => (
              <div key={String(label)}><div className="mb-1 flex justify-between text-[11px]"><span className="text-white/45">{label}</span><span className="font-bold">{value}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-amber-300" style={{width: `${Number(value)}%`}} /></div></div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-6">
        <div className="mb-3 flex items-end justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[.22em] text-amber-300">Around you</p><h2 className="mt-1 text-xl font-black">Places worth exploring</h2></div><button onClick={() => navigate({to:"/city"})} className="text-xs font-bold text-white/45 hover:text-amber-300">View all</button></div>
        <div className="grid gap-3 md:grid-cols-3">
          {featured.map((place) => <button key={place.id} onClick={() => navigate({to:"/city"})} className="group rounded-2xl border border-white/10 bg-white/[.025] p-5 text-left transition hover:-translate-y-0.5 hover:border-amber-300/25 hover:bg-white/[.04]"><div className="flex items-center justify-between"><span className="text-sm font-bold">{place.name}</span><ArrowRight size={15} className="text-white/25 transition group-hover:translate-x-1 group-hover:text-amber-300"/></div><p className="mt-2 line-clamp-2 text-xs leading-5 text-white/35">{place.description}</p></button>)}
        </div>
      </section>
    </GameShell>
  );
}
