import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { adminWalletGet, adminWalletWithdraw, type Wallet } from "@/lib/furniture";
const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
const lbl = (k: string) => k.replace(/_/g, " ").replace(/^./, c => c.toUpperCase());

/** Admin wallet: grows with what players spend on auction, rent, furniture, cars, club service. */
export function AdminWallet() {
  const [w, setW] = useState<Wallet | null>(null);
  const [amt, setAmt] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => { void adminWalletGet().then(setW).catch(e => toast.error((e as Error).message)); }, []);
  useEffect(() => { load(); const t = window.setInterval(load, 8000); return () => window.clearInterval(t); }, [load]);
  if (!w) return <div className="rounded-2xl bg-white p-3 text-xs text-black/50">Loading wallet…</div>;
  return <div className="space-y-2 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 p-4 text-white shadow">
    <div className="text-[10px] font-bold uppercase tracking-widest text-white/80">💰 Admin wallet</div>
    <div className="text-3xl font-black">{naira(w.balance)}</div>
    <div className="flex gap-2"><input value={amt} onChange={e => setAmt(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="Withdraw ₦" className="min-w-0 flex-1 rounded-lg bg-white/90 px-3 py-2 text-xs text-black outline-none" />
      <button disabled={busy || !Number(amt)} onClick={async () => { setBusy(true); try { await adminWalletWithdraw(Number(amt)); toast.success("Moved to your balance"); setAmt(""); window.dispatchEvent(new CustomEvent("lagos-refresh-player")); load(); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); } }} className="rounded-lg bg-black/70 px-3 py-2 text-xs font-black disabled:opacity-40">Withdraw</button></div>
    {w.by_kind.length > 0 && <div className="rounded-xl bg-black/20 p-2 text-[11px]">{w.by_kind.map(k => <div key={k.kind} className="flex justify-between"><span>{lbl(k.kind)} ×{k.n}</span><b>{naira(k.total)}</b></div>)}</div>}
    <div className="max-h-40 overflow-y-auto text-[10px]">{w.recent.map((r, i) => <div key={i} className="flex justify-between border-t border-white/15 py-1"><span>{lbl(r.kind)}{r.who ? " · " + r.who : ""}</span><b>{r.amount >= 0 ? "+" : "−"}{naira(Math.abs(r.amount))}</b></div>)}</div>
  </div>;
}
