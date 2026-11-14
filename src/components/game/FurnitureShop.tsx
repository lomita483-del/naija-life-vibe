import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Search, X } from "lucide-react";
import { furnitureBuy, useCatalog, type Furn } from "@/lib/furniture";
import { furnThumb } from "@/lib/furnThumb";
const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
const PRICES: { id: string; label: string; test: (p: number) => boolean }[] = [
  { id: "any", label: "Any price", test: () => true },
  { id: "low", label: "Under ₦50k", test: p => p < 50000 },
  { id: "mid", label: "₦50k – ₦250k", test: p => p >= 50000 && p < 250000 },
  { id: "high", label: "₦250k+", test: p => p >= 250000 },
];
const cells = (n: number) => String(Math.max(1, Math.round(n)));

export function Thumb({ item }: { item: Furn }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => { let alive = true; void furnThumb(item.model_url).then(s => { if (alive) setSrc(s); }); return () => { alive = false; }; }, [item.model_url]);
  return <div className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-lg bg-gradient-to-b from-white/10 to-white/[.03]">
    {src ? <img src={src} alt={item.name} className="h-full w-full object-contain" draggable={false} /> : <span className={item.model_url ? "animate-pulse text-2xl opacity-40" : "text-3xl"}>{item.icon}</span>}
    <span className="absolute left-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-black text-white">{cells(item.size_w)}×{cells(item.size_d)}</span>
  </div>;
}

/** Furniture & decor catalogue: picture, size, price, category sidebar, search and price filter. */
export function FurnitureShop({ onClose, onBought, balance, onAdd, cartTotal = 0 }: { onClose: () => void; onBought: () => void; balance?: number; onAdd?: (item: Furn) => void; cartTotal?: number }) {
  const list = useCatalog();
  const cats = useMemo(() => ["All", ...Array.from(new Set(list.map(i => i.category)))], [list]);
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  const [price, setPrice] = useState("any");
  const [busy, setBusy] = useState<string | null>(null);
  const [bal, setBal] = useState<number | undefined>(balance);
  const shown = useMemo(() => {
    const t = PRICES.find(p => p.id === price)!.test, s = q.trim().toLowerCase();
    return list.filter(i => (cat === "All" || i.category === cat) && t(i.price) && (!s || (i.name + " " + i.category).toLowerCase().includes(s)));
  }, [list, cat, q, price]);
  const buy = async (i: Furn) => {
    if (onAdd) { onAdd(i); toast.success(i.name + " added to your cart. You pay when you press Done."); return; }
    setBusy(i.id);
    try { const r = await furnitureBuy(i.id); toast.success(r.message); setBal(b => b === undefined ? b : Math.max(0, b - i.price)); window.dispatchEvent(new CustomEvent("lagos-refresh-player")); onBought(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(null); }
  };
  return createPortal(<div className="fixed inset-0 z-[270] flex items-end justify-center bg-black/70 sm:items-center" onClick={onClose}>
    <div className="flex h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-[#11161d] text-white shadow-2xl sm:rounded-3xl" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between px-4 pt-3">
        <h2 className="text-lg font-black">Catalogue</h2>
        <div className="flex items-center gap-2">{bal !== undefined && <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-black text-emerald-300">{naira(Math.max(0, bal - cartTotal))}</span>}<button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full bg-white/10"><X size={16} /></button></div>
      </div>
      <div className="flex gap-2 px-4 pt-2">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-white/10 px-3 py-2"><Search size={14} className="shrink-0 opacity-60" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search chairs, beds, fans…" className="w-full min-w-0 bg-transparent text-xs outline-none placeholder:text-white/40" /></label>
        <select value={price} onChange={e => setPrice(e.target.value)} className="rounded-xl bg-white/10 px-2 text-[11px] font-bold">{PRICES.map(p => <option key={p.id} value={p.id} className="text-black">{p.label}</option>)}</select>
      </div>
      <div className="mt-2 flex min-h-0 flex-1 border-t border-white/10">
        <nav className="w-24 shrink-0 overflow-y-auto overscroll-contain border-r border-white/10 py-1">{cats.map(c => <button key={c} onClick={() => setCat(c)} className={"block w-full px-3 py-2.5 text-left text-[11px] font-black capitalize " + (cat === c ? "bg-amber-300 text-black" : "text-white/70")}>{c}</button>)}</nav>
        <div className="min-w-0 flex-1 overflow-y-auto overscroll-contain p-2" style={{ touchAction: "pan-y" }}>
          <div className="grid grid-cols-2 gap-2">{shown.map(i => <div key={i.id} className="rounded-xl bg-white/5 p-2">
            <Thumb item={i} />
            <div className="mt-1.5 line-clamp-2 min-h-[2rem] text-[11px] font-black leading-4">{i.name}</div>
            <div className="text-[9px] capitalize text-white/45">{i.category} · {i.size_w.toFixed(1)}×{i.size_d.toFixed(1)} m</div>
            <button disabled={busy === i.id} onClick={() => void buy(i)} className="mt-1.5 w-full rounded-lg bg-amber-300 py-1.5 text-[11px] font-black text-black disabled:opacity-50">{busy === i.id ? "…" : (onAdd ? "Add to cart · " : "") + naira(i.price)}</button>
          </div>)}</div>
          {!shown.length && <p className="p-6 text-center text-xs text-white/50">{list.length ? "Nothing matches that search." : "Loading catalogue…"}</p>}
        </div>
      </div>
    </div>
  </div>, document.body);
}
