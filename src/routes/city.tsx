
import { createFileRoute } from "@tanstack/react-router";
import { MapPinned } from "lucide-react";
import { GameShell } from "@/components/GameShell";

export const Route = createFileRoute("/city")({ component: City });

function City() {
  return (
    <GameShell>
      <div className="mb-2 flex items-center gap-3">
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-300/10 text-amber-300"><MapPinned size={20} /></div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[.25em] text-amber-300">VIVA CITY</p>
          <h1 className="text-2xl font-black">Explore the city</h1>
        </div>
      </div>
      <p className="max-w-2xl text-sm text-white/45">Choose a district, inspect what is there, and travel when you are ready.</p>
    </GameShell>
  );
}
