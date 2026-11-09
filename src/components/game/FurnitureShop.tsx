import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { X } from "lucide-react";
import { furnitureBuy, useCatalog } from "@/lib/furniture";
const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");

/** Furniture & decor shop used from the Arrange panel. */
export function FurnitureShop({ onClose, onBought }: { onClose: () => void; onBought: () => void }) {
  const list = useCatalog();
  const cats = useMemo(() => ["All", ...Array.from(new Set(list.map(i => i.category)))], [list]);
  const [cat, setCat] = useState("All");
  const [busy, setBusy] = useState<string | null>(null);
  const buy = async (id: string) => { setBusy(id); try { const r = await furnitureBuy(id); toast.success(r.message); window.dispatchEvent(new CustomEvent("lagos-refresh-player")); onBought(); } catch (e) { toast.error((e as Error).message); } finally { setBusy(null); } };
  return createPortal(<div className="fixed inset-0 z-[270] flex items-end justify-center bg-black/60 p-3 sm:items-center" onClick={onClose}>
    <div className="max-h-[86vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl bg-[#13190f] p-4 text-white shadow-2xl" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between"><h2 className="text-sm font-black text-amber-200">🛒 Furniture & Decor</h2><button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full bg-white/10"><X size={16} /></button></div>
      <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">{cats.map(c => <button key={c} onClick={() => setCat(c)} className={"shrink-0 rounded-full px-3 py-1.5 text-[11px] font-black " + (cat === c ? "bg-amber-300 text-black" : "bg-white/10 text-white/70")}>{c}</button>)}</div>
      <div className="mt-2 grid grid-cols-2 gap-2">{list.filter(i => cat === "All" || i.category === cat).map(i => <div key={i.id} className="rounded-xl bg-white/5 p-2.5">
        <div className="text-2xl">{i.icon}</div><div className="mt-1 text-xs font-black">{i.name}</div><div className="text-[10px] text-white/45">{i.category}</div>
        <button disabled={busy === i.id} onClick={() => void buy(i.id)} className="mt-2 w-full rounded-lg bg-amber-300 py-1.5 text-[11px] font-black text-black disabled:opacity-50">{busy === i.id ? "…" : naira(i.price)}</button>
      </div>)}</div>
      <p className="mt-3 text-[10px] text-white/45">Bought items appear in your room. Pick them in Arrange to move and rotate.</p>
    </div>
  </div>, document.body);
}
