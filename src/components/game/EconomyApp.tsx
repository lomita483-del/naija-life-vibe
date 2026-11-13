import { useEffect, useState } from "react";
import { toast } from "sonner";
import { economyGet, economyGrant, economySet, type EconomyPolicy } from "@/lib/phoneApps";
const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");

/** City economy: current tax rates and treasury for everyone; the president, finance minister and admins can change them. */
export function EconomyApp() {
  const [p, setP] = useState<EconomyPolicy | null>(null);
  const [inc, setInc] = useState(5), [biz, setBiz] = useState(10), [sales, setSales] = useState(7.5);
  const [user, setUser] = useState(""), [amt, setAmt] = useState(""), [why, setWhy] = useState("");
  const [busy, setBusy] = useState(false);
  const apply = (d: EconomyPolicy) => { setP(d); setInc(Number(d.income_tax)); setBiz(Number(d.business_tax)); setSales(Number(d.sales_tax)); };
  useEffect(() => { void economyGet().then(apply).catch(e => toast.error((e as Error).message)); }, []);
  const run = async (f: () => Promise<EconomyPolicy>, ok: string) => { setBusy(true); try { apply(await f()); toast.success(ok); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); } };
  if (!p) return <p className="p-6 text-center text-xs text-slate-500">Loading economy…</p>;
  const slider = (label: string, v: number, set: (n: number) => void, max: number) => <label className="block"><div className="flex justify-between text-[11px] font-black text-slate-700"><span>{label}</span><span>{v}%</span></div><input type="range" min={0} max={max} step={0.5} value={v} disabled={!p.can_edit} onChange={e => set(Number(e.target.value))} className="w-full accent-emerald-600" /></label>;
  const col = p.collected ?? {};
  return <div className="space-y-3 p-3">
    <div className="rounded-2xl bg-gradient-to-br from-emerald-700 to-slate-800 p-4 text-white">
      <div className="text-[10px] font-bold uppercase tracking-wide text-white/60">Government treasury</div>
      <div className="text-2xl font-black">{naira(p.treasury)}</div>
      <div className="mt-1 text-[10px] text-white/60">Taxes collected in the last 7 days: {naira(p.collected_7d)}</div>
    </div>
    <div className="space-y-3 rounded-2xl bg-white p-3 shadow-sm">
      <b className="text-xs text-slate-800">Tax rates {p.set_by ? <span className="font-normal text-slate-400">· set by {p.set_by}</span> : null}</b>
      {slider("Income tax (job pay)", inc, setInc, 30)}
      {slider("Business tax (company revenue)", biz, setBiz, 40)}
      {slider("Sales tax (stores, markets, furniture)", sales, setSales, 25)}
      {p.can_edit
        ? <button disabled={busy} onClick={() => void run(() => economySet(inc, biz, sales), "Tax rates updated.")} className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-black text-white disabled:opacity-50">Publish new rates</button>
        : <p className="text-[10px] text-slate-500">Only the president, the finance minister or an admin can change tax rates.</p>}
    </div>
    <div className="grid grid-cols-3 gap-2 text-center">{(["income", "business", "sales"] as const).map(k => <div key={k} className="rounded-xl bg-white p-2 shadow-sm"><div className="text-[9px] font-bold capitalize text-slate-500">{k} tax</div><div className="text-[11px] font-black text-slate-800">{naira(Number(col[k] ?? 0))}</div></div>)}</div>
    {p.can_edit && <div className="space-y-2 rounded-2xl bg-white p-3 shadow-sm">
      <b className="text-xs text-slate-800">Treasury grant</b>
      <input value={user} onChange={e => setUser(e.target.value)} placeholder="Player username" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
      <input value={amt} onChange={e => setAmt(e.target.value.replace(/[^0-9]/g, ""))} inputMode="numeric" placeholder="Amount (₦)" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
      <input value={why} onChange={e => setWhy(e.target.value)} placeholder="Reason (public)" maxLength={120} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
      <button disabled={busy || !user || !amt} onClick={() => void run(() => economyGrant(user.trim(), Number(amt), why), "Grant sent.")} className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-black text-white disabled:opacity-40">Send grant</button>
      <p className="text-[10px] text-slate-400">A single grant is limited to 10% of the treasury (minimum ₦100,000) and is announced publicly.</p>
    </div>}
  </div>;
}
