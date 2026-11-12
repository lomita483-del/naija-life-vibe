import { SpendHistory } from "./SpendHistory";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { bankOv, bankSend, bankVault, type BankOv } from "@/lib/garage";
const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
const label = (k: string) => k.replace(/_/g, " ").replace(/^./, c => c.toUpperCase());

export function MobileBank({ onChanged }: { onChanged?: () => void }) {
  const [o, setO] = useState<BankOv | null>(null);
  const [user, setUser] = useState(""), [amt, setAmt] = useState(""), [vamt, setVamt] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => { void bankOv().then(setO).catch(e => toast.error((e as Error).message)); }, []);
  useEffect(load, [load]);
  const run = async (fn: () => Promise<unknown>, ok: string) => { setBusy(true); try { await fn(); toast.success(ok); setAmt(""); setVamt(""); load(); onChanged?.(); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); } };
  const input = "w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm outline-none";
  if (!o) return <div className="p-6 text-center text-xs text-black/50">Loading your account…</div>;
  return <div className="space-y-3 p-3 pb-8">
    <div className="rounded-3xl bg-gradient-to-br from-indigo-700 to-emerald-700 p-5 text-white shadow-lg">
      <div className="text-[10px] font-bold uppercase tracking-widest text-white/70">Current account</div>
      <div className="mt-1 text-3xl font-black">{naira(o.balance)}</div>
      <div className="mt-4 flex justify-between text-[11px] text-white/80"><span>Acct {o.account}</span><span>Vault {naira(o.vault)}</span></div>
    </div>
    <div className="rounded-2xl bg-white p-3 shadow-sm">
      <h3 className="text-xs font-black uppercase tracking-wider text-black/45">Transfer by username</h3>
      <input className={input + " mt-2"} placeholder="Username" value={user} onChange={e => setUser(e.target.value.trim())} />
      <input className={input + " mt-2"} inputMode="numeric" placeholder="Amount (₦)" value={amt} onChange={e => setAmt(e.target.value.replace(/\D/g, ""))} />
      <button disabled={busy || !user || !Number(amt)} onClick={() => void run(() => bankSend(user, Number(amt)), "Transfer sent")} className="mt-2 w-full rounded-xl bg-indigo-600 py-3 text-sm font-black text-white disabled:opacity-40">Send {Number(amt) ? naira(Number(amt)) : ""}</button>
    </div>
    <div className="rounded-2xl bg-white p-3 shadow-sm">
      <h3 className="text-xs font-black uppercase tracking-wider text-black/45">Vault (safe savings)</h3>
      <input className={input + " mt-2"} inputMode="numeric" placeholder="Amount (₦)" value={vamt} onChange={e => setVamt(e.target.value.replace(/\D/g, ""))} />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button disabled={busy || !Number(vamt)} onClick={() => void run(() => bankVault(Number(vamt)), "Saved to vault")} className="rounded-xl bg-emerald-600 py-2.5 text-xs font-black text-white disabled:opacity-40">Deposit</button>
        <button disabled={busy || !Number(vamt)} onClick={() => void run(() => bankVault(-Number(vamt)), "Withdrawn to account")} className="rounded-xl bg-black/10 py-2.5 text-xs font-black disabled:opacity-40">Withdraw</button>
      </div>
    </div>
    <div>
      <SpendHistory />
      <h3 className="mb-1 px-1 text-xs font-black uppercase tracking-wider text-black/45">Transactions</h3>
      {o.history.length === 0 && <p className="px-1 text-xs text-black/40">No transactions yet.</p>}
      {o.history.map((h, i) => <div key={i} className="mb-1.5 flex items-center justify-between rounded-xl bg-white p-2.5 text-xs shadow-sm"><div><b className="block">{label(h.kind)}</b><span className="text-[10px] text-black/40">{new Date(h.created_at).toLocaleString()}</span></div><b className={h.amount >= 0 ? "text-emerald-600" : "text-red-600"}>{h.amount >= 0 ? "+" : "−"}{naira(Math.abs(h.amount))}</b></div>)}
    </div>
  </div>;
}
