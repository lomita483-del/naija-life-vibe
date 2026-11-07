import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { X } from "lucide-react";
import { auctionBuy, auctionList, auctionRent, type AuctionListing } from "@/lib/auction";

const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");

export function AuctionPanel({ onClose, onChanged }: { onClose: () => void; onChanged?: () => void }) {
  const [rows, setRows] = useState<AuctionListing[]>([]);
  const [busy, setBusy] = useState("");
  const refresh = useCallback(async () => { try { setRows(await auctionList()); } catch (e) { toast.error((e as Error).message); } }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  const act = async (code: string, kind: "buy" | "rent") => {
    setBusy(code + kind);
    try { const r = await (kind === "buy" ? auctionBuy(code) : auctionRent(code)); toast.success(r.message); onChanged?.(); await refresh(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(""); }
  };
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3 sm:items-center" onClick={onClose}>
      <div className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-2xl border border-amber-300/25 bg-[#14110a] p-4 text-white shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between"><h2 className="text-sm font-black text-amber-200">🔨 Auction House · Homes for rent or sale</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full bg-white/10"><X size={16} /></button></div>
        <div className="mt-3 space-y-2">
          {rows.length === 0 && <p className="text-xs text-white/60">Loading listings…</p>}
          {rows.map(h => <div key={h.code} className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="flex items-start justify-between gap-2"><div><div className="text-sm font-black">{h.name}</div>
              <div className="text-[11px] text-white/60">{h.kind} · {h.bedrooms} bed · {h.area}</div></div>
              {h.mine && <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-black text-emerald-200">{h.mine === "owned" ? "You own this" : "Renting"}</span>}
              {!h.mine && h.owner_taken && <span className="rounded-full bg-red-400/20 px-2 py-0.5 text-[10px] font-black text-red-200">Sold</span>}</div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button disabled={!!busy || h.owner_taken} onClick={() => act(h.code, "buy")} className="rounded-lg bg-amber-300 px-2 py-2 text-[11px] font-black text-[#1d1a0e] disabled:opacity-40">Buy · {naira(h.buy_price)}</button>
              <button disabled={!!busy || h.owner_taken} onClick={() => act(h.code, "rent")} className="rounded-lg bg-sky-400/25 px-2 py-2 text-[11px] font-black text-sky-100 disabled:opacity-40">Rent 30d · {naira(h.rent_price)}</button>
            </div></div>)}
        </div>
      </div>
    </div>, document.body);
}
