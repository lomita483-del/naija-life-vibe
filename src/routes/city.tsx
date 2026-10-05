import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, MapPinned } from "lucide-react";
import { GameShell } from "@/components/GameShell";
import { useEffect, useState } from "react";
import { getLocations, getMyPlayer, travelTo, type Location } from "@/lib/game";

export const Route = createFileRoute("/city")({ component: City });

function City() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Location | null>(null);
  const [loading, setLoading] = useState(true);
  const [traveling, setTraveling] = useState(false);
  const [error, setError] = useState("");\n  const [npcs, setNpcs] = useState<CityNpc[]>([]);\n  const [dialogue, setDialogue] = useState("");

  async function load() {
    setError("");
    try {
      const [places, player] = await Promise.all([getLocations(), getMyPlayer()]);
      setLocations(places);
      setCurrentId(player?.location_id ?? null);
      setSelected((current) => current ?? places.find((place) => place.id === player?.location_id) ?? places[0] ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load OASIS CITY.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);\n\n  useEffect(() => { if (selected) void getCityNpcs(selected.id).then(setNpcs).catch(() => setNpcs([])); }, [selected]);

  async function travel() {
    if (!selected || selected.id === currentId || traveling) return;
    setTraveling(true);
    setError("");
    try {
      const result = await travelTo(selected.id);
      const updated = Array.isArray(result) ? result[0] : result;
      if (updated?.location_id) {
        setCurrentId(updated.location_id);
      } else {
        await load();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Travel failed.");
    } finally {
      setTraveling(false);
    }
  }

  return (
    <GameShell>
      <section className="mb-7">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl border border-amber-300/20 bg-amber-300/10 text-amber-300"><MapPinned size={21} /></div>
          <div><p className="text-[10px] font-bold uppercase tracking-[.25em] text-amber-300">OASIS CITY</p><h1 className="text-3xl font-black">The city is yours to explore.</h1></div>
        </div>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/45">Choose a district, review what is there, then travel there. Your location is saved to your character.</p>
      </section>

      {error && <div className="mb-5 rounded-2xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-200">{error}</div>}

      {loading ? (
        <div className="rounded-3xl border border-white/10 bg-white/[.03] p-10 text-center text-sm text-white/40">Loading OASIS CITY...</div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {locations.map((place) => {
              const here = place.id === currentId;
              const picked = place.id === selected?.id;
              return (
                <button
                  type="button"
                  key={place.id}
                  onClick={() => setSelected(place)}
                  className={`group rounded-3xl border p-5 text-left transition ${picked ? "border-amber-300/45 bg-amber-300/[.06]" : here ? "border-emerald-300/25 bg-emerald-300/[.04]" : "border-white/10 bg-white/[.025] hover:border-amber-300/25"}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div><p className={`text-[10px] uppercase tracking-widest ${here ? "text-emerald-300" : "text-amber-300/65"}`}>{here ? "Current location" : "District"}</p><h2 className="mt-1 text-lg font-black">{place.name}</h2></div>
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/[.05] text-white/40"><MapPinned size={16}/></span>
                  </div>
                  <p className="mt-3 min-h-10 text-xs leading-5 text-white/40">{place.description}</p>
                  <div className="mt-5 flex items-center justify-between border-t border-white/5 pt-4 text-[11px]"><span className={here ? "text-emerald-300" : picked ? "text-amber-300" : "text-white/30"}>{here ? "You are here" : picked ? "Selected destination" : "Tap to inspect"}</span><ArrowRight size={14} className="text-white/20 group-hover:text-amber-300"/></div>
                </button>
              );
            })}
          </div>

          {selected && (
            <section className="mt-5 rounded-3xl border border-amber-300/15 bg-[#0d100e] p-5 sm:p-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[.22em] text-amber-300">Selected destination</p>
                  <h2 className="mt-1 text-2xl font-black">{selected.name}</h2>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">{selected.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void travel()}
                  disabled={traveling || selected.id === currentId}
                  className="inline-flex min-w-44 items-center justify-center gap-2 rounded-2xl bg-amber-300 px-5 py-3 font-black text-black disabled:opacity-40"
                >
                  {selected.id === currentId ? "You are here" : traveling ? "Travelling..." : "Travel here"}
                  {selected.id !== currentId && <ArrowRight size={17} />}
                </button>
              </div>
            </section>
          )}
        </>
      )}
    </GameShell>
  );
}
