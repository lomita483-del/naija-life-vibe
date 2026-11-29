
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PackageOpen } from "lucide-react";
import { GameShell } from "@/components/GameShell";
import { getMyInventory } from "@/lib/game";

export const Route = createFileRoute("/inventory")({ component: Inventory, head: () => ({ meta: [
  { title: "Inventory — Michael City RP" },
  { name: "description", content: "See the items and belongings collected by your Michael City character." },
  { property: "og:title", content: "Inventory — Michael City RP" },
  { property: "og:description", content: "See the items and belongings collected by your Michael City character." },
  { property: "og:type", content: "website" },
  { name: "twitter:card", content: "summary" },
] }) });

function Inventory() {
  const [items, setItems] = useState<Awaited<ReturnType<typeof getMyInventory>>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    void getMyInventory().then(setItems).catch((e) => setError(e instanceof Error ? e.message : "Unable to load inventory.")).finally(() => setLoading(false));
  }, []);

  return (
    <GameShell>
      <p className="text-[11px] font-semibold uppercase tracking-[.25em] text-amber-300">Inventory</p>
      <h1 className="mt-2 text-3xl font-black">Your belongings</h1>
      <p className="mt-2 text-sm text-white/45">Items you collect will stay with your character.</p>
      {loading ? <div className="mt-8 rounded-3xl border border-white/10 bg-white/[.03] p-8 text-sm text-white/40">Loading inventory...</div> :
       error ? <div className="mt-8 rounded-3xl border border-red-400/20 bg-red-400/5 p-5 text-sm text-red-200">{error}</div> :
       items.length === 0 ? <div className="mt-8 rounded-3xl border border-dashed border-white/10 bg-white/[.02] p-12 text-center"><PackageOpen className="mx-auto text-white/30" size={34} /><h2 className="mt-4 font-bold">Your inventory is empty.</h2><p className="mt-2 text-sm text-white/35">Items you acquire later will appear here.</p></div> :
       <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((row: any) => <article key={row.id} className="rounded-3xl border border-white/10 bg-white/[.035] p-5"><div className="flex items-start justify-between gap-4"><div><h2 className="font-bold">{row.items?.name ?? "Unknown item"}</h2><p className="mt-1 text-xs uppercase tracking-widest text-amber-300/70">{row.items?.category ?? "Item"}</p></div><span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">×{row.quantity}</span></div><p className="mt-4 text-sm leading-6 text-white/45">{row.items?.description ?? "No description."}</p></article>)}</div>}
    </GameShell>
  );
}
